import type {
  RoundUpMultiple,
  RoundUpSettings,
  SavingsGoal,
  Transaction,
  TransactionCategory,
  UserProfile,
} from '../types';

export const ASSET_PATHS = {
  heroCoffee: '/src/assets/images/hero_pennyup_fintech_1796533729237.jpg',
  lifestyleWorkspace: '/src/assets/images/lifestyle_indian_savings_1796533730305.jpg',
  demoAvatar: '/src/assets/images/avatar_demo_user_1796533729877.jpg',
} as const;

export function formatINR(amount: number, options?: { showDecimals?: boolean }): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: options?.showDecimals ? 2 : 0,
    maximumFractionDigits: options?.showDecimals ? 2 : 0,
  }).format(safe);
  return formatted;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7); // YYYY-MM
}

export function getCurrentMonthKey(): string {
  return getMonthKey(getTodayISO());
}

export interface RoundUpCalculationResult {
  rawNextMultiple: number;
  rawSavingsInr: number;
  appliedSavingsInr: number;
  roundedTotalInr: number;
  wasCapped: boolean;
  reason?: string;
}

/**
 * Deterministic Indian Rupee round-up calculator.
 * - Savings = Next rounding multiple - Transaction amount.
 * - If transaction is already an exact multiple, savings = 0.
 * - Never exceeds configured daily or monthly savings limits.
 */
export function calculateRoundUp(
  amountInr: number,
  settings: RoundUpSettings,
  savedOnDateInr: number,
  savedInMonthInr: number
): RoundUpCalculationResult {
  const cleanAmount = Math.max(0, Math.round(amountInr));
  const multiple = settings.multiple;

  if (cleanAmount <= 0) {
    return {
      rawNextMultiple: 0,
      rawSavingsInr: 0,
      appliedSavingsInr: 0,
      roundedTotalInr: 0,
      wasCapped: false,
    };
  }

  const remainder = cleanAmount % multiple;
  const rawSavingsInr = remainder === 0 ? 0 : multiple - remainder;
  const rawNextMultiple = cleanAmount + rawSavingsInr;

  if (!settings.enabled) {
    return {
      rawNextMultiple,
      rawSavingsInr,
      appliedSavingsInr: 0,
      roundedTotalInr: cleanAmount,
      wasCapped: false,
      reason: 'Automatic round-ups are turned off',
    };
  }

  if (settings.isPaused) {
    return {
      rawNextMultiple,
      rawSavingsInr,
      appliedSavingsInr: 0,
      roundedTotalInr: cleanAmount,
      wasCapped: false,
      reason: 'Round-up savings are temporarily paused',
    };
  }

  if (rawSavingsInr === 0) {
    return {
      rawNextMultiple: cleanAmount,
      rawSavingsInr: 0,
      appliedSavingsInr: 0,
      roundedTotalInr: cleanAmount,
      wasCapped: false,
      reason: `Already an exact multiple of ₹${multiple}`,
    };
  }

  const remainingDaily = Math.max(0, settings.dailyLimitInr - savedOnDateInr);
  const remainingMonthly = Math.max(0, settings.monthlyLimitInr - savedInMonthInr);
  const maxAllowed = Math.min(remainingDaily, remainingMonthly);
  const appliedSavingsInr = Math.min(rawSavingsInr, maxAllowed);
  const wasCapped = appliedSavingsInr < rawSavingsInr;

  let reason: string | undefined;
  if (wasCapped) {
    if (remainingMonthly <= remainingDaily) {
      reason =
        remainingMonthly === 0
          ? `Monthly savings cap (${formatINR(settings.monthlyLimitInr)}) reached`
          : `Capped at remaining monthly limit (${formatINR(remainingMonthly)})`;
    } else {
      reason =
        remainingDaily === 0
          ? `Daily savings cap (${formatINR(settings.dailyLimitInr)}) reached`
          : `Capped at remaining daily limit (${formatINR(remainingDaily)})`;
    }
  }

  return {
    rawNextMultiple,
    rawSavingsInr,
    appliedSavingsInr,
    roundedTotalInr: cleanAmount + appliedSavingsInr,
    wasCapped,
    reason,
  };
}

export function getSavedTotalsForDateAndMonth(
  transactions: Transaction[],
  dateIso: string
): { savedOnDateInr: number; savedInMonthInr: number } {
  const monthKey = getMonthKey(dateIso);
  let savedOnDateInr = 0;
  let savedInMonthInr = 0;
  for (const tx of transactions) {
    if (tx.date === dateIso) {
      savedOnDateInr += tx.savedInr;
    }
    if (getMonthKey(tx.date) === monthKey) {
      savedInMonthInr += tx.savedInr;
    }
  }
  return { savedOnDateInr, savedInMonthInr };
}

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export const SAMPLE_MERCHANT_PRESETS: Array<{
  merchant: string;
  amountInr: number;
  category: TransactionCategory;
  note: string;
}> = [
  { merchant: 'Starbucks India', amountInr: 180, category: 'Coffee & Cafes', note: 'Cold brew coffee' },
  { merchant: 'Swiggy', amountInr: 470, category: 'Food & Dining', note: 'Weekday dinner order' },
  { merchant: 'Zomato', amountInr: 365, category: 'Food & Dining', note: 'South Indian lunch combo' },
  { merchant: 'Uber India', amountInr: 235, category: 'Transport', note: 'Office commute auto/cab' },
  { merchant: 'Amazon India', amountInr: 1240, category: 'Shopping', note: 'USB-C hub and notebook' },
  { merchant: 'Flipkart', amountInr: 860, category: 'Shopping', note: 'Desk lamp & accessories' },
  { merchant: 'Zara India', amountInr: 2790, category: 'Shopping', note: 'Linen overshirt' },
  { merchant: 'FreshMart Kirana', amountInr: 315, category: 'Groceries', note: 'Vegetables, milk & fruit' },
];

function relativeISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function futureISO(monthsAhead: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + monthsAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDemoProfile(overrides?: Partial<UserProfile>): UserProfile {
  return {
    uid: 'demo_aarav_sharma',
    displayName: 'Aarav Sharma',
    email: 'aarav.sharma@pennyup.demo',
    phone: '+91 98201 44210',
    city: 'Bengaluru',
    monthlyIncomeInr: 85000,
    avatarUrl: ASSET_PATHS.demoAvatar,
    onboardingComplete: true,
    authProvider: 'demo-local',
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
    ...overrides,
  };
}

export function createInitialDemoTransactions(userId: string): Transaction[] {
  const seed: Array<{
    id: string;
    merchant: string;
    amountInr: number;
    multiple: RoundUpMultiple;
    category: TransactionCategory;
    daysAgo: number;
    paymentMethod: Transaction['paymentMethod'];
    note: string;
  }> = [
    { id: 'tx_01', merchant: 'Starbucks Indiranagar', amountInr: 180, multiple: 50, category: 'Coffee & Cafes', daysAgo: 0, paymentMethod: 'UPI (Simulated)', note: 'Morning filter roast' },
    { id: 'tx_02', merchant: 'Swiggy', amountInr: 470, multiple: 50, category: 'Food & Dining', daysAgo: 1, paymentMethod: 'UPI (Simulated)', note: 'Biryani & raita dinner' },
    { id: 'tx_03', merchant: 'Uber India', amountInr: 235, multiple: 50, category: 'Transport', daysAgo: 1, paymentMethod: 'UPI (Simulated)', note: 'Koramangala to MG Road' },
    { id: 'tx_04', merchant: 'Zomato', amountInr: 520, multiple: 50, category: 'Food & Dining', daysAgo: 2, paymentMethod: 'Credit Card (Simulated)', note: 'Weekend lunch with friends' },
    { id: 'tx_05', merchant: 'Blinkit Kirana', amountInr: 365, multiple: 50, category: 'Groceries', daysAgo: 3, paymentMethod: 'UPI (Simulated)', note: 'Weekly fruit & pantry top-up' },
    { id: 'tx_06', merchant: 'Amazon India', amountInr: 1460, multiple: 100, category: 'Shopping', daysAgo: 4, paymentMethod: 'Debit Card (Simulated)', note: 'Ergonomic laptop stand' },
    { id: 'tx_07', merchant: 'Third Wave Coffee', amountInr: 260, multiple: 50, category: 'Coffee & Cafes', daysAgo: 5, paymentMethod: 'UPI (Simulated)', note: 'Iced Americano & croissant' },
    { id: 'tx_08', merchant: 'Swiggy', amountInr: 640, multiple: 50, category: 'Food & Dining', daysAgo: 7, paymentMethod: 'UPI (Simulated)', note: 'Friday evening snacks' },
    { id: 'tx_09', merchant: 'PVR Cinemas', amountInr: 720, multiple: 50, category: 'Entertainment', daysAgo: 9, paymentMethod: 'Credit Card (Simulated)', note: 'Evening movie tickets' },
    { id: 'tx_10', merchant: 'Flipkart', amountInr: 1130, multiple: 50, category: 'Shopping', daysAgo: 11, paymentMethod: 'Debit Card (Simulated)', note: 'Wireless mouse & desk mat' },
    { id: 'tx_11', merchant: 'BESCOM Electricity', amountInr: 1855, multiple: 50, category: 'Bills & Utilities', daysAgo: 13, paymentMethod: 'UPI (Simulated)', note: 'Monthly apartment bill' },
    { id: 'tx_12', merchant: 'Zara India', amountInr: 2760, multiple: 100, category: 'Shopping', daysAgo: 16, paymentMethod: 'Credit Card (Simulated)', note: 'Cotton chinos' },
    { id: 'tx_13', merchant: 'Apollo Pharmacy', amountInr: 415, multiple: 50, category: 'Health & Wellness', daysAgo: 18, paymentMethod: 'UPI (Simulated)', note: 'Vitamins & sunscreen' },
    { id: 'tx_14', merchant: 'Zomato', amountInr: 890, multiple: 50, category: 'Food & Dining', daysAgo: 21, paymentMethod: 'UPI (Simulated)', note: 'Sunday family takeout' },
    { id: 'tx_15', merchant: 'Swiggy', amountInr: 560, multiple: 50, category: 'Food & Dining', daysAgo: 25, paymentMethod: 'UPI (Simulated)', note: 'Late work meal' },
    { id: 'tx_16', merchant: 'Uber India', amountInr: 615, multiple: 50, category: 'Transport', daysAgo: 34, paymentMethod: 'UPI (Simulated)', note: 'Airport cab ride' },
    { id: 'tx_17', merchant: 'Amazon India', amountInr: 2240, multiple: 100, category: 'Shopping', daysAgo: 39, paymentMethod: 'Credit Card (Simulated)', note: 'Bluetooth headphones' },
    { id: 'tx_18', merchant: 'Local Sabzi Mandi', amountInr: 430, multiple: 50, category: 'Groceries', daysAgo: 44, paymentMethod: 'UPI (Simulated)', note: 'Fresh produce' },
    { id: 'tx_19', merchant: 'Swiggy', amountInr: 785, multiple: 50, category: 'Food & Dining', daysAgo: 52, paymentMethod: 'UPI (Simulated)', note: 'Dinner order' },
    { id: 'tx_20', merchant: 'Starbucks', amountInr: 315, multiple: 50, category: 'Coffee & Cafes', daysAgo: 66, paymentMethod: 'UPI (Simulated)', note: 'Client catch-up coffee' },
    { id: 'tx_21', merchant: 'Flipkart', amountInr: 1835, multiple: 100, category: 'Shopping', daysAgo: 74, paymentMethod: 'Debit Card (Simulated)', note: 'Running shoes' },
    { id: 'tx_22', merchant: 'Zomato', amountInr: 625, multiple: 50, category: 'Food & Dining', daysAgo: 88, paymentMethod: 'UPI (Simulated)', note: 'Weekend lunch' },
  ];

  return seed.map((item) => {
    const rem = item.amountInr % item.multiple;
    const savedInr = rem === 0 ? 0 : item.multiple - rem;
    return {
      id: item.id,
      userId,
      merchant: item.merchant,
      amountInr: item.amountInr,
      roundedToInr: item.amountInr + savedInr,
      savedInr,
      roundUpMultipleUsed: item.multiple,
      category: item.category,
      date: relativeISO(item.daysAgo),
      paymentMethod: item.paymentMethod,
      note: item.note,
      isSimulated: true,
    };
  });
}

export function createInitialDemoGoals(userId: string): SavingsGoal[] {
  return [
    {
      id: 'goal_laptop',
      userId,
      name: 'MacBook Air for Side Projects',
      category: 'Laptop',
      targetAmountInr: 85000,
      currentSavedInr: 34200,
      targetDate: futureISO(9),
      status: 'active',
    },
    {
      id: 'goal_emergency',
      userId,
      name: '6-Month Emergency Buffer',
      category: 'Emergency Fund',
      targetAmountInr: 150000,
      currentSavedInr: 92500,
      targetDate: futureISO(14),
      status: 'active',
    },
    {
      id: 'goal_vacation',
      userId,
      name: 'Spiti Valley Road Trip',
      category: 'Vacation',
      targetAmountInr: 32000,
      currentSavedInr: 21450,
      targetDate: futureISO(4),
      status: 'active',
    },
  ];
}

export function exportTransactionsToCSV(transactions: Transaction[]): void {
  const headers = [
    'Date',
    'Merchant',
    'Category',
    'Payment Method',
    'Transaction Amount (INR)',
    'Rounded Amount (INR)',
    'Auto-Saved (INR)',
    'Round-Up Rule',
    'Ledger Type',
    'Note',
  ];

  const escapeCsv = (val: string | number | undefined): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) =>
    [
      tx.date,
      tx.merchant,
      tx.category,
      tx.paymentMethod,
      tx.amountInr,
      tx.roundedToInr,
      tx.savedInr,
      `Nearest ₹${tx.roundUpMultipleUsed}`,
      tx.isSimulated ? 'Simulated' : 'Verified',
      tx.note ?? '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  // Add UTF-8 BOM so Indian Rupee symbol displays properly in Excel
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `pennyup-savings-report-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
