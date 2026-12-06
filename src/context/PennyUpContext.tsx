import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FIELD_LIMITS,
  type AppRoute,
  type AuthMode,
  type GoalCategory,
  type NotificationPreferences,
  type PaymentMethod,
  type PrivacyPreferences,
  type RoundUpMultiple,
  type RoundUpSettings,
  type SavingsGoal,
  type ToastNotification,
  type Transaction,
  type TransactionCategory,
  type UserProfile,
} from '../types';
import {
  ASSET_PATHS,
  calculateRoundUp,
  createDemoProfile,
  createInitialDemoGoals,
  createInitialDemoTransactions,
  createSafeId,
  formatINR,
  getCurrentMonthKey,
  getSavedTotalsForDateAndMonth,
} from '../utils/finance';

const STORAGE_KEYS = {
  THEME: 'pennyup_theme_v1',
  SESSION_MODE: 'pennyup_session_mode_v1',
  DEMO_PROFILE: 'pennyup_demo_profile_v1',
  DEMO_TRANSACTIONS: 'pennyup_demo_transactions_v1',
  DEMO_GOALS: 'pennyup_demo_goals_v1',
  LOCAL_ACCOUNTS: 'pennyup_local_accounts_v1',
} as const;

interface StoredLocalAccount {
  email: string;
  passwordHash: string;
  profile: UserProfile;
}

interface PennyUpContextValue {
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  authMode: AuthMode;
  setAuthMode: (mode: AuthMode) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  authReady: boolean;
  isLoadingData: boolean;
  user: UserProfile | null;
  transactions: Transaction[];
  goals: SavingsGoal[];
  toasts: ToastNotification[];
  notify: (type: ToastNotification['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  loginWithGoogle: () => Promise<void>;
  loginDemoUser: () => void;
  loginWithLocalEmail: (email: string, password: string) => boolean;
  signupWithLocalEmail: (input: {
    displayName: string;
    email: string;
    password: string;
  }) => boolean;
  completeOnboarding: (input: {
    displayName: string;
    city: string;
    phone: string;
    monthlyIncomeInr: number;
    roundUpMultiple: RoundUpMultiple;
  }) => Promise<void>;
  logout: () => Promise<void>;
  addTransaction: (input: {
    merchant: string;
    amountInr: number;
    category: TransactionCategory;
    date: string;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => Promise<Transaction | null>;
  deleteTransaction: (txId: string) => Promise<void>;
  updateRoundUpSettings: (next: RoundUpSettings) => Promise<void>;
  createGoal: (input: {
    name: string;
    category: GoalCategory;
    targetAmountInr: number;
    initialSavedInr: number;
    targetDate: string;
  }) => Promise<void>;
  allocateToGoal: (goalId: string, amountInr: number) => Promise<void>;
  updateGoalDetails: (
    goalId: string,
    input: { name: string; category: GoalCategory; targetAmountInr: number; targetDate: string }
  ) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  updateProfileDetails: (input: {
    displayName: string;
    phone: string;
    city: string;
    monthlyIncomeInr: number;
  }) => Promise<void>;
  updateNotificationPrefs: (next: NotificationPreferences) => Promise<void>;
  updatePrivacyPrefs: (next: PrivacyPreferences) => Promise<void>;
  loadSampleDataForCloudUser: () => Promise<void>;
  resetDemoWorkspace: () => void;
  metrics: {
    totalSpentInr: number;
    totalSavedInr: number;
    monthlySpentInr: number;
    monthlySavedInr: number;
    todaySavedInr: number;
    totalGoalTargetInr: number;
    totalGoalSavedInr: number;
    goalProgressPercent: number;
    unallocatedRoundUpInr: number;
  };
}

const PennyUpContext = createContext<PennyUpContextValue | null>(null);

function simpleHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return `h_${Math.abs(hash).toString(36)}`;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function mapDocToProfile(uid: string, data: Record<string, unknown>): UserProfile {
  return {
    uid,
    displayName: String(data.displayName || 'PennyUp Saver'),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    city: String(data.city || 'Bengaluru'),
    monthlyIncomeInr: Number(data.monthlyIncomeInr || 65000),
    avatarUrl: String(data.avatarUrl || ASSET_PATHS.demoAvatar),
    onboardingComplete: Boolean(data.onboardingComplete),
    authProvider: 'firebase-google',
    roundUp: {
      multiple: ([10, 50, 100].includes(Number(data.roundUpMultiple))
        ? Number(data.roundUpMultiple)
        : 50) as RoundUpMultiple,
      enabled: data.autoSaveEnabled !== false,
      isPaused: Boolean(data.isPaused),
      dailyLimitInr: Number(data.dailyLimitInr || 250),
      monthlyLimitInr: Number(data.monthlyLimitInr || 4000),
    },
    notifications: {
      dailyDigest: data.notifDailyDigest !== false,
      goalMilestones: data.notifGoalMilestones !== false,
      limitAlerts: data.notifLimitAlerts !== false,
      weeklyAiBrief: data.notifWeeklyAiBrief !== false,
    },
    privacy: {
      aiAnalysisConsent: data.privacyAiConsent !== false,
      anonymizedAnalytics: Boolean(data.privacyAnonymizedAnalytics),
      requireConsentBeforeTransfers: data.privacyRequireTransferConsent !== false,
    },
  };
}

export function PennyUpProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [authReady, setAuthReady] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastNotification['type'], title: string, description?: string) => {
      const id = createSafeId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const loadFirebaseWorkspace = useCallback(async (fbUser: User) => {
    setIsLoadingData(true);
    const userDocPath = `users/${fbUser.uid}`;
    try {
      const userRef = doc(db, 'users', fbUser.uid);
      const snap = await getDoc(userRef);
      let profile: UserProfile;

      if (!snap.exists()) {
        const displayName = sanitizeText(
          fbUser.displayName || fbUser.email?.split('@')[0] || 'PennyUp User',
          FIELD_LIMITS.DISPLAY_NAME_MAX
        );
        const email = sanitizeText(fbUser.email || '', FIELD_LIMITS.EMAIL_MAX);
        const avatarUrl = sanitizeText(fbUser.photoURL || ASSET_PATHS.demoAvatar, 300);

        await setDoc(userRef, {
          uid: fbUser.uid,
          displayName,
          email,
          phone: '',
          city: 'Bengaluru',
          monthlyIncomeInr: 75000,
          avatarUrl,
          onboardingComplete: false,
          roundUpMultiple: 50,
          autoSaveEnabled: true,
          isPaused: false,
          dailyLimitInr: 250,
          monthlyLimitInr: 4000,
          notifDailyDigest: true,
          notifGoalMilestones: true,
          notifLimitAlerts: true,
          notifWeeklyAiBrief: true,
          privacyAiConsent: true,
          privacyAnonymizedAnalytics: false,
          privacyRequireTransferConsent: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        profile = {
          uid: fbUser.uid,
          displayName,
          email,
          phone: '',
          city: 'Bengaluru',
          monthlyIncomeInr: 75000,
          avatarUrl,
          onboardingComplete: false,
          authProvider: 'firebase-google',
          roundUp: {
            multiple: 50,
            enabled: true,
            isPaused: false,
            dailyLimitInr: 250,
            monthlyLimitInr: 4000,
          },
          notifications: {
            dailyDigest: true,
            goalMilestones: true,
            limitAlerts: true,
            weeklyAiBrief: true,
          },
          privacy: {
            aiAnalysisConsent: true,
            anonymizedAnalytics: false,
            requireConsentBeforeTransfers: true,
          },
        };
      } else {
        profile = mapDocToProfile(fbUser.uid, snap.data() as Record<string, unknown>);
      }

      const txPath = `users/${fbUser.uid}/transactions`;
      const txQuery = query(
        collection(db, txPath),
        where('userId', '==', fbUser.uid),
        limit(100)
      );
      const txSnap = await getDocs(txQuery).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, txPath)
      );
      const loadedTx: Transaction[] = txSnap.docs
        .map((d) => {
          const raw = d.data();
          return {
            id: String(raw.id || d.id),
            userId: String(raw.userId || fbUser.uid),
            merchant: String(raw.merchant || 'Merchant'),
            amountInr: Number(raw.amountInr || 0),
            roundedToInr: Number(raw.roundedToInr || 0),
            savedInr: Number(raw.savedInr || 0),
            roundUpMultipleUsed: Number(raw.roundUpMultipleUsed || 50) as RoundUpMultiple,
            category: (raw.category || 'Shopping') as TransactionCategory,
            date: String(raw.date || ''),
            paymentMethod: (raw.paymentMethod || 'UPI (Simulated)') as PaymentMethod,
            note: String(raw.note || ''),
            isSimulated: raw.isSimulated !== false,
          };
        })
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

      const goalsPath = `users/${fbUser.uid}/goals`;
      const goalsQuery = query(
        collection(db, goalsPath),
        where('userId', '==', fbUser.uid),
        limit(50)
      );
      const goalsSnap = await getDocs(goalsQuery).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, goalsPath)
      );
      const loadedGoals: SavingsGoal[] = goalsSnap.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id || d.id),
          userId: String(raw.userId || fbUser.uid),
          name: String(raw.name || 'Savings Goal'),
          category: (raw.category || 'Personal Savings') as GoalCategory,
          targetAmountInr: Number(raw.targetAmountInr || 10000),
          currentSavedInr: Number(raw.currentSavedInr || 0),
          targetDate: String(raw.targetDate || ''),
          status: raw.status === 'completed' ? 'completed' : 'active',
        };
      });

      setUser(profile);
      setTransactions(loadedTx);
      setGoals(loadedGoals);

      if (!profile.onboardingComplete) {
        setAuthMode('onboarding');
        setRoute('auth');
      } else {
        setRoute((prev) => (prev === 'landing' || prev === 'auth' ? 'dashboard' : prev));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userDocPath);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  // Hydrate Firebase Auth or Demo Session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        localStorage.setItem(STORAGE_KEYS.SESSION_MODE, 'firebase');
        void loadFirebaseWorkspace(fbUser)
          .catch((err) => {
            console.error('Failed to load cloud workspace:', err);
            notify(
              'error',
              'Cloud sync unavailable',
              'Falling back to local demo workspace is available anytime from Sign In.'
            );
          })
          .finally(() => setAuthReady(true));
      } else {
        const savedMode = localStorage.getItem(STORAGE_KEYS.SESSION_MODE);
        if (savedMode === 'demo') {
          const demoProfile = readJsonStorage<UserProfile>(
            STORAGE_KEYS.DEMO_PROFILE,
            createDemoProfile()
          );
          const demoTx = readJsonStorage<Transaction[]>(
            STORAGE_KEYS.DEMO_TRANSACTIONS,
            createInitialDemoTransactions(demoProfile.uid)
          );
          const demoGoals = readJsonStorage<SavingsGoal[]>(
            STORAGE_KEYS.DEMO_GOALS,
            createInitialDemoGoals(demoProfile.uid)
          );
          setUser(demoProfile);
          setTransactions(demoTx);
          setGoals(demoGoals);
          setRoute((prev) => (prev === 'landing' || prev === 'auth' ? 'dashboard' : prev));
        }
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadFirebaseWorkspace, notify]);

  // Persist demo state to localStorage
  useEffect(() => {
    if (user && user.authProvider === 'demo-local') {
      localStorage.setItem(STORAGE_KEYS.DEMO_PROFILE, JSON.stringify(user));
      localStorage.setItem(STORAGE_KEYS.DEMO_TRANSACTIONS, JSON.stringify(transactions));
      localStorage.setItem(STORAGE_KEYS.DEMO_GOALS, JSON.stringify(goals));
    }
  }, [user, transactions, goals]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('success', 'Signed in with Google', 'Your PennyUp workspace is synced to Cloud Firestore.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in cancelled.';
      notify('error', 'Google sign-in failed', msg);
    }
  }, [notify]);

  const loginDemoUser = useCallback(() => {
    const savedProfile = readJsonStorage<UserProfile | null>(STORAGE_KEYS.DEMO_PROFILE, null);
    const profile = savedProfile && savedProfile.uid ? savedProfile : createDemoProfile();
    const savedTx = readJsonStorage<Transaction[] | null>(STORAGE_KEYS.DEMO_TRANSACTIONS, null);
    const savedGoals = readJsonStorage<SavingsGoal[] | null>(STORAGE_KEYS.DEMO_GOALS, null);

    localStorage.setItem(STORAGE_KEYS.SESSION_MODE, 'demo');
    setUser(profile);
    setTransactions(
      savedTx && savedTx.length > 0 ? savedTx : createInitialDemoTransactions(profile.uid)
    );
    setGoals(
      savedGoals && savedGoals.length > 0 ? savedGoals : createInitialDemoGoals(profile.uid)
    );
    setRoute('dashboard');
    notify(
      'success',
      'Demo workspace ready',
      'Signed in as Aarav Sharma with persistent local simulated data.'
    );
  }, [notify]);

  const loginWithLocalEmail = useCallback(
    (email: string, password: string): boolean => {
      const normalized = email.trim().toLowerCase();
      if (normalized === 'aarav.sharma@pennyup.demo' && password.length >= 4) {
        loginDemoUser();
        return true;
      }
      const accounts = readJsonStorage<StoredLocalAccount[]>(STORAGE_KEYS.LOCAL_ACCOUNTS, []);
      const found = accounts.find(
        (acc) => acc.email.toLowerCase() === normalized && acc.passwordHash === simpleHash(password)
      );
      if (!found) {
        notify('error', 'Invalid credentials', 'Check your email/password or try Instant Demo.');
        return false;
      }
      localStorage.setItem(STORAGE_KEYS.SESSION_MODE, 'demo');
      setUser(found.profile);
      const savedTx = readJsonStorage<Transaction[]>(
        `${STORAGE_KEYS.DEMO_TRANSACTIONS}_${found.profile.uid}`,
        createInitialDemoTransactions(found.profile.uid)
      );
      const savedGoals = readJsonStorage<SavingsGoal[]>(
        `${STORAGE_KEYS.DEMO_GOALS}_${found.profile.uid}`,
        createInitialDemoGoals(found.profile.uid)
      );
      setTransactions(savedTx);
      setGoals(savedGoals);
      setRoute('dashboard');
      notify('success', `Welcome back, ${found.profile.displayName}`);
      return true;
    },
    [loginDemoUser, notify]
  );

  const signupWithLocalEmail = useCallback(
    (input: { displayName: string; email: string; password: string }): boolean => {
      const email = sanitizeText(input.email.toLowerCase(), FIELD_LIMITS.EMAIL_MAX);
      const displayName = sanitizeText(input.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX);
      const accounts = readJsonStorage<StoredLocalAccount[]>(STORAGE_KEYS.LOCAL_ACCOUNTS, []);
      if (accounts.some((acc) => acc.email.toLowerCase() === email)) {
        notify('error', 'Account already exists', 'Please sign in with this email instead.');
        return false;
      }
      const uid = createSafeId('local');
      const profile = createDemoProfile({
        uid,
        displayName,
        email,
        phone: '',
        city: 'Mumbai',
        onboardingComplete: false,
        authProvider: 'demo-local',
      });
      const updatedAccounts = [
        ...accounts,
        { email, passwordHash: simpleHash(input.password), profile },
      ];
      localStorage.setItem(STORAGE_KEYS.LOCAL_ACCOUNTS, JSON.stringify(updatedAccounts));
      localStorage.setItem(STORAGE_KEYS.SESSION_MODE, 'demo');
      setUser(profile);
      setTransactions(createInitialDemoTransactions(uid));
      setGoals(createInitialDemoGoals(uid));
      setAuthMode('onboarding');
      setRoute('auth');
      notify('success', 'Account created', 'Complete your savings profile to start.');
      return true;
    },
    [notify]
  );

  const completeOnboarding = useCallback(
    async (input: {
      displayName: string;
      city: string;
      phone: string;
      monthlyIncomeInr: number;
      roundUpMultiple: RoundUpMultiple;
    }) => {
      if (!user) return;
      const cleanName = sanitizeText(input.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX) || user.displayName;
      const cleanCity = sanitizeText(input.city, FIELD_LIMITS.CITY_MAX) || 'Bengaluru';
      const cleanPhone = sanitizeText(input.phone, FIELD_LIMITS.PHONE_MAX);
      const cleanIncome = Math.max(0, Math.min(100000000, Math.round(input.monthlyIncomeInr)));

      if (user.authProvider === 'firebase-google') {
        const userRef = doc(db, 'users', user.uid);
        try {
          await updateDoc(userRef, {
            displayName: cleanName,
            city: cleanCity,
            phone: cleanPhone,
            monthlyIncomeInr: cleanIncome,
            onboardingComplete: true,
            updatedAt: serverTimestamp(),
          });
          await updateDoc(userRef, {
            roundUpMultiple: input.roundUpMultiple,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
      }

      setUser((prev) =>
        prev
          ? {
              ...prev,
              displayName: cleanName,
              city: cleanCity,
              phone: cleanPhone,
              monthlyIncomeInr: cleanIncome,
              onboardingComplete: true,
              roundUp: { ...prev.roundUp, multiple: input.roundUpMultiple },
            }
          : prev
      );
      setRoute('dashboard');
      notify('success', 'Profile configured', `Round-ups set to nearest ₹${input.roundUpMultiple}.`);
    },
    [user, notify]
  );

  const logout = useCallback(async () => {
    if (user?.authProvider === 'firebase-google') {
      await signOut(auth);
    }
    localStorage.removeItem(STORAGE_KEYS.SESSION_MODE);
    setUser(null);
    setTransactions([]);
    setGoals([]);
    setRoute('landing');
    notify('info', 'Signed out', 'You have been logged out of PennyUp.');
  }, [user, notify]);

  const addTransaction = useCallback(
    async (input: {
      merchant: string;
      amountInr: number;
      category: TransactionCategory;
      date: string;
      paymentMethod: PaymentMethod;
      note?: string;
    }): Promise<Transaction | null> => {
      if (!user) return null;

      const cleanMerchant = sanitizeText(input.merchant, FIELD_LIMITS.MERCHANT_MAX);
      const cleanAmount = Math.max(1, Math.min(10000000, Math.round(input.amountInr)));
      const cleanNote = sanitizeText(input.note || '', FIELD_LIMITS.NOTE_MAX);

      const { savedOnDateInr, savedInMonthInr } = getSavedTotalsForDateAndMonth(
        transactions,
        input.date
      );
      const calc = calculateRoundUp(cleanAmount, user.roundUp, savedOnDateInr, savedInMonthInr);

      const id = createSafeId('tx');
      const newTx: Transaction = {
        id,
        userId: user.uid,
        merchant: cleanMerchant,
        amountInr: cleanAmount,
        roundedToInr: calc.roundedTotalInr,
        savedInr: calc.appliedSavingsInr,
        roundUpMultipleUsed: user.roundUp.multiple,
        category: input.category,
        date: input.date,
        paymentMethod: input.paymentMethod,
        note: cleanNote,
        isSimulated: true,
        limitNote: calc.reason,
      };

      if (user.authProvider === 'firebase-google') {
        const txPath = `users/${user.uid}/transactions/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'transactions', id), {
            id: newTx.id,
            userId: newTx.userId,
            merchant: newTx.merchant,
            amountInr: newTx.amountInr,
            roundedToInr: newTx.roundedToInr,
            savedInr: newTx.savedInr,
            roundUpMultipleUsed: newTx.roundUpMultipleUsed,
            category: newTx.category,
            date: newTx.date,
            paymentMethod: newTx.paymentMethod,
            note: newTx.note || '',
            isSimulated: true,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, txPath);
        }
      }

      setTransactions((prev) =>
        [newTx, ...prev].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      );

      if (newTx.savedInr > 0) {
        notify(
          'success',
          `Simulated +${formatINR(newTx.savedInr)} saved`,
          `${newTx.merchant} (${formatINR(newTx.amountInr)}) rounded to ${formatINR(newTx.roundedToInr)}.${
            calc.wasCapped && calc.reason ? ` ${calc.reason}.` : ''
          }`
        );
      } else {
        notify(
          'info',
          'Transaction logged (₹0 round-up)',
          calc.reason || 'Recorded in your simulated ledger.'
        );
      }
      return newTx;
    },
    [user, transactions, notify]
  );

  const deleteTransaction = useCallback(
    async (txId: string) => {
      if (!user) return;
      if (user.authProvider === 'firebase-google') {
        const txPath = `users/${user.uid}/transactions/${txId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'transactions', txId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, txPath);
        }
      }
      setTransactions((prev) => prev.filter((t) => t.id !== txId));
      notify('info', 'Transaction removed', 'Ledger totals have been recalculated.');
    },
    [user, notify]
  );

  const updateRoundUpSettings = useCallback(
    async (next: RoundUpSettings) => {
      if (!user) return;
      const sanitized: RoundUpSettings = {
        multiple: next.multiple,
        enabled: Boolean(next.enabled),
        isPaused: Boolean(next.isPaused),
        dailyLimitInr: Math.max(10, Math.min(50000, Math.round(next.dailyLimitInr))),
        monthlyLimitInr: Math.max(100, Math.min(500000, Math.round(next.monthlyLimitInr))),
      };

      if (user.authProvider === 'firebase-google') {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            roundUpMultiple: sanitized.multiple,
            autoSaveEnabled: sanitized.enabled,
            isPaused: sanitized.isPaused,
            dailyLimitInr: sanitized.dailyLimitInr,
            monthlyLimitInr: sanitized.monthlyLimitInr,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }

      setUser((prev) => (prev ? { ...prev, roundUp: sanitized } : prev));
      notify(
        'success',
        'Round-up rules updated',
        sanitized.isPaused
          ? 'Automatic micro-savings are temporarily paused.'
          : sanitized.enabled
          ? `Rounding to nearest ₹${sanitized.multiple} (cap ${formatINR(sanitized.dailyLimitInr)}/day).`
          : 'Automatic round-ups turned off.'
      );
    },
    [user, notify]
  );

  const createGoal = useCallback(
    async (input: {
      name: string;
      category: GoalCategory;
      targetAmountInr: number;
      initialSavedInr: number;
      targetDate: string;
    }) => {
      if (!user) return;
      const id = createSafeId('goal');
      const targetAmountInr = Math.max(100, Math.min(100000000, Math.round(input.targetAmountInr)));
      const currentSavedInr = Math.max(0, Math.min(targetAmountInr, Math.round(input.initialSavedInr)));
      const newGoal: SavingsGoal = {
        id,
        userId: user.uid,
        name: sanitizeText(input.name, FIELD_LIMITS.GOAL_NAME_MAX),
        category: input.category,
        targetAmountInr,
        currentSavedInr,
        targetDate: input.targetDate,
        status: 'active',
      };

      if (user.authProvider === 'firebase-google') {
        const goalPath = `users/${user.uid}/goals/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'goals', id), {
            ...newGoal,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, goalPath);
        }
      }

      setGoals((prev) => [newGoal, ...prev]);
      notify('success', 'Savings goal created', `${newGoal.name} · Target ${formatINR(newGoal.targetAmountInr)}`);
    },
    [user, notify]
  );

  const allocateToGoal = useCallback(
    async (goalId: string, amountInr: number) => {
      if (!user) return;
      const goal = goals.find((g) => g.id === goalId);
      if (!goal || goal.status === 'completed') return;
      const cleanAdd = Math.max(1, Math.round(amountInr));
      const nextSaved = Math.min(goal.targetAmountInr, goal.currentSavedInr + cleanAdd);
      const nextStatus: SavingsGoal['status'] =
        nextSaved >= goal.targetAmountInr ? 'completed' : 'active';

      if (user.authProvider === 'firebase-google') {
        const goalPath = `users/${user.uid}/goals/${goalId}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'goals', goalId), {
            currentSavedInr: nextSaved,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, goalPath);
        }
      }

      setGoals((prev) =>
        prev.map((g) =>
          g.id === goalId ? { ...g, currentSavedInr: nextSaved, status: nextStatus } : g
        )
      );
      notify(
        'success',
        nextStatus === 'completed' ? `Goal achieved: ${goal.name}` : `Allocated ${formatINR(cleanAdd)}`,
        `Simulated goal balance is now ${formatINR(nextSaved)} of ${formatINR(goal.targetAmountInr)}.`
      );
    },
    [user, goals, notify]
  );

  const updateGoalDetails = useCallback(
    async (
      goalId: string,
      input: { name: string; category: GoalCategory; targetAmountInr: number; targetDate: string }
    ) => {
      if (!user) return;
      const goal = goals.find((g) => g.id === goalId);
      if (!goal || goal.status === 'completed') return;
      const cleanName = sanitizeText(input.name, FIELD_LIMITS.GOAL_NAME_MAX);
      const cleanTarget = Math.max(100, Math.min(100000000, Math.round(input.targetAmountInr)));

      if (user.authProvider === 'firebase-google') {
        const goalPath = `users/${user.uid}/goals/${goalId}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'goals', goalId), {
            name: cleanName,
            category: input.category,
            targetAmountInr: cleanTarget,
            targetDate: input.targetDate,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, goalPath);
        }
      }

      setGoals((prev) =>
        prev.map((g) =>
          g.id === goalId
            ? {
                ...g,
                name: cleanName,
                category: input.category,
                targetAmountInr: cleanTarget,
                targetDate: input.targetDate,
              }
            : g
        )
      );
      notify('success', 'Goal updated', cleanName);
    },
    [user, goals, notify]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (!user) return;
      if (user.authProvider === 'firebase-google') {
        const goalPath = `users/${user.uid}/goals/${goalId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'goals', goalId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, goalPath);
        }
      }
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
      notify('info', 'Savings goal removed');
    },
    [user, notify]
  );

  const updateProfileDetails = useCallback(
    async (input: { displayName: string; phone: string; city: string; monthlyIncomeInr: number }) => {
      if (!user) return;
      const cleanName = sanitizeText(input.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX) || user.displayName;
      const cleanPhone = sanitizeText(input.phone, FIELD_LIMITS.PHONE_MAX);
      const cleanCity = sanitizeText(input.city, FIELD_LIMITS.CITY_MAX);
      const cleanIncome = Math.max(0, Math.min(100000000, Math.round(input.monthlyIncomeInr)));

      if (user.authProvider === 'firebase-google') {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            displayName: cleanName,
            phone: cleanPhone,
            city: cleanCity,
            monthlyIncomeInr: cleanIncome,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }

      setUser((prev) =>
        prev
          ? {
              ...prev,
              displayName: cleanName,
              phone: cleanPhone,
              city: cleanCity,
              monthlyIncomeInr: cleanIncome,
            }
          : prev
      );
      notify('success', 'Profile saved');
    },
    [user, notify]
  );

  const updateNotificationPrefs = useCallback(
    async (next: NotificationPreferences) => {
      if (!user) return;
      if (user.authProvider === 'firebase-google') {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            notifDailyDigest: next.dailyDigest,
            notifGoalMilestones: next.goalMilestones,
            notifLimitAlerts: next.limitAlerts,
            notifWeeklyAiBrief: next.weeklyAiBrief,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      setUser((prev) => (prev ? { ...prev, notifications: next } : prev));
      notify('success', 'Notification preferences saved');
    },
    [user, notify]
  );

  const updatePrivacyPrefs = useCallback(
    async (next: PrivacyPreferences) => {
      if (!user) return;
      if (user.authProvider === 'firebase-google') {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            privacyAiConsent: next.aiAnalysisConsent,
            privacyAnonymizedAnalytics: next.anonymizedAnalytics,
            privacyRequireTransferConsent: next.requireConsentBeforeTransfers,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      setUser((prev) => (prev ? { ...prev, privacy: next } : prev));
      notify('success', 'Privacy preferences updated');
    },
    [user, notify]
  );

  // Explicit user-triggered sample seed for newly authenticated Cloud Firestore accounts (bounded <= 10 docs)
  const loadSampleDataForCloudUser = useCallback(async () => {
    if (!user) return;
    if (user.authProvider !== 'firebase-google') {
      const freshTx = createInitialDemoTransactions(user.uid);
      const freshGoals = createInitialDemoGoals(user.uid);
      setTransactions(freshTx);
      setGoals(freshGoals);
      notify('success', 'Sample Indian transactions loaded');
      return;
    }

    const sampleTx = createInitialDemoTransactions(user.uid).slice(0, 7);
    const sampleGoals = createInitialDemoGoals(user.uid).slice(0, 3);
    try {
      const batch = writeBatch(db);
      for (const tx of sampleTx) {
        const id = createSafeId('seedtx');
        tx.id = id;
        batch.set(doc(db, 'users', user.uid, 'transactions', id), {
          id,
          userId: user.uid,
          merchant: tx.merchant,
          amountInr: tx.amountInr,
          roundedToInr: tx.roundedToInr,
          savedInr: tx.savedInr,
          roundUpMultipleUsed: tx.roundUpMultipleUsed,
          category: tx.category,
          date: tx.date,
          paymentMethod: tx.paymentMethod,
          note: tx.note || '',
          isSimulated: true,
          createdAt: serverTimestamp(),
        });
      }
      for (const g of sampleGoals) {
        const id = createSafeId('seedgoal');
        g.id = id;
        batch.set(doc(db, 'users', user.uid, 'goals', id), {
          id,
          userId: user.uid,
          name: g.name,
          category: g.category,
          targetAmountInr: g.targetAmountInr,
          currentSavedInr: g.currentSavedInr,
          targetDate: g.targetDate,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setTransactions((prev) => [...sampleTx, ...prev]);
      setGoals((prev) => [...sampleGoals, ...prev]);
      notify('success', 'Sample data added', '7 Indian merchant transactions and 3 goals synced.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  }, [user, notify]);

  const resetDemoWorkspace = useCallback(() => {
    const profile = createDemoProfile();
    const tx = createInitialDemoTransactions(profile.uid);
    const g = createInitialDemoGoals(profile.uid);
    setUser(profile);
    setTransactions(tx);
    setGoals(g);
    notify('info', 'Demo workspace reset', 'Restored default Indian sample transactions and goals.');
  }, [notify]);

  const metrics = useMemo(() => {
    const currentMonth = getCurrentMonthKey();
    const today = new Date().toISOString().slice(0, 10);
    let totalSpentInr = 0;
    let totalSavedInr = 0;
    let monthlySpentInr = 0;
    let monthlySavedInr = 0;
    let todaySavedInr = 0;

    for (const tx of transactions) {
      totalSpentInr += tx.amountInr;
      totalSavedInr += tx.savedInr;
      if (tx.date.slice(0, 7) === currentMonth) {
        monthlySpentInr += tx.amountInr;
        monthlySavedInr += tx.savedInr;
      }
      if (tx.date === today) {
        todaySavedInr += tx.savedInr;
      }
    }

    const totalGoalTargetInr = goals.reduce((acc, g) => acc + g.targetAmountInr, 0);
    const totalGoalSavedInr = goals.reduce((acc, g) => acc + g.currentSavedInr, 0);
    const goalProgressPercent =
      totalGoalTargetInr > 0
        ? Math.min(100, Math.round((totalGoalSavedInr / totalGoalTargetInr) * 100))
        : 0;

    return {
      totalSpentInr,
      totalSavedInr,
      monthlySpentInr,
      monthlySavedInr,
      todaySavedInr,
      totalGoalTargetInr,
      totalGoalSavedInr,
      goalProgressPercent,
      unallocatedRoundUpInr: totalSavedInr,
    };
  }, [transactions, goals]);

  const value: PennyUpContextValue = {
    route,
    setRoute,
    authMode,
    setAuthMode,
    theme,
    toggleTheme,
    authReady,
    isLoadingData,
    user,
    transactions,
    goals,
    toasts,
    notify,
    dismissToast,
    loginWithGoogle,
    loginDemoUser,
    loginWithLocalEmail,
    signupWithLocalEmail,
    completeOnboarding,
    logout,
    addTransaction,
    deleteTransaction,
    updateRoundUpSettings,
    createGoal,
    allocateToGoal,
    updateGoalDetails,
    deleteGoal,
    updateProfileDetails,
    updateNotificationPrefs,
    updatePrivacyPrefs,
    loadSampleDataForCloudUser,
    resetDemoWorkspace,
    metrics,
  };

  return <PennyUpContext.Provider value={value}>{children}</PennyUpContext.Provider>;
}

export function usePennyUp(): PennyUpContextValue {
  const ctx = useContext(PennyUpContext);
  if (!ctx) {
    throw new Error('usePennyUp must be used inside PennyUpProvider');
  }
  return ctx;
}
