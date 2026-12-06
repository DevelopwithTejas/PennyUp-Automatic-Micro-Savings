export type RoundUpMultiple = 10 | 50 | 100;

export type TransactionCategory =
  | 'Food & Dining'
  | 'Shopping'
  | 'Transport'
  | 'Groceries'
  | 'Coffee & Cafes'
  | 'Bills & Utilities'
  | 'Entertainment'
  | 'Health & Wellness';

export type GoalCategory =
  | 'Laptop'
  | 'Smartphone'
  | 'Emergency Fund'
  | 'Higher Education'
  | 'Vacation'
  | 'Personal Savings';

export type PaymentMethod = 'UPI (Simulated)' | 'Debit Card (Simulated)' | 'Credit Card (Simulated)';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'transactions'
  | 'roundup'
  | 'goals'
  | 'assistant'
  | 'analytics'
  | 'settings';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'onboarding';

export interface NotificationPreferences {
  dailyDigest: boolean;
  goalMilestones: boolean;
  limitAlerts: boolean;
  weeklyAiBrief: boolean;
}

export interface PrivacyPreferences {
  aiAnalysisConsent: boolean;
  anonymizedAnalytics: boolean;
  requireConsentBeforeTransfers: boolean;
}

export interface RoundUpSettings {
  multiple: RoundUpMultiple;
  enabled: boolean;
  isPaused: boolean;
  dailyLimitInr: number;
  monthlyLimitInr: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  city: string;
  monthlyIncomeInr: number;
  avatarUrl: string;
  onboardingComplete: boolean;
  authProvider: 'firebase-google' | 'demo-local';
  roundUp: RoundUpSettings;
  notifications: NotificationPreferences;
  privacy: PrivacyPreferences;
}

export interface Transaction {
  id: string;
  userId: string;
  merchant: string;
  amountInr: number;
  roundedToInr: number;
  savedInr: number;
  roundUpMultipleUsed: RoundUpMultiple;
  category: TransactionCategory;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  note?: string;
  isSimulated: boolean;
  limitNote?: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  category: GoalCategory;
  targetAmountInr: number;
  currentSavedInr: number;
  targetDate: string; // YYYY-MM-DD
  status: 'active' | 'completed';
}

export interface AiOpportunity {
  title: string;
  category: string;
  detail: string;
  potentialMonthlySavingsInr: number;
}

export interface AiFinancialSummary {
  headlineInsight: string;
  monthlySummary: string;
  topCategoryObservation: string;
  recommendedMonthlyTargetInr: number;
  opportunities: AiOpportunity[];
  safetyNote: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export const FIELD_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  EMAIL_MAX: 120,
  PHONE_MAX: 20,
  CITY_MAX: 60,
  MERCHANT_MAX: 80,
  NOTE_MAX: 200,
  GOAL_NAME_MAX: 80,
  ID_PATTERN: /^[a-zA-Z0-9_-]{1,128}$/,
} as const;

export const TRANSACTION_CATEGORIES: TransactionCategory[] = [
  'Food & Dining',
  'Coffee & Cafes',
  'Shopping',
  'Transport',
  'Groceries',
  'Bills & Utilities',
  'Entertainment',
  'Health & Wellness',
];

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Laptop',
  'Smartphone',
  'Emergency Fund',
  'Higher Education',
  'Vacation',
  'Personal Savings',
];
