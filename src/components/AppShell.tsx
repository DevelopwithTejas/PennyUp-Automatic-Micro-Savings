import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bot,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  ReceiptText,
  Settings,
  SlidersHorizontal,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import {
  TRANSACTION_CATEGORIES,
  type AppRoute,
  type PaymentMethod,
  type TransactionCategory,
} from '../types';
import {
  calculateRoundUp,
  formatINR,
  getSavedTotalsForDateAndMonth,
  getTodayISO,
  SAMPLE_MERCHANT_PRESETS,
} from '../utils/finance';
import { PennyUpLogoMark, ResilientImage } from './BrandMark';

const NAV_ITEMS: Array<{
  id: AppRoute;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  showInMobileBar?: boolean;
}> = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard, showInMobileBar: true },
  { id: 'transactions', label: 'Transactions', mobileLabel: 'Spends', icon: ReceiptText, showInMobileBar: true },
  { id: 'roundup', label: 'Round-Up Rules', mobileLabel: 'Rules', icon: SlidersHorizontal },
  { id: 'goals', label: 'Savings Goals', mobileLabel: 'Goals', icon: Target, showInMobileBar: true },
  { id: 'assistant', label: 'AI Assistant', mobileLabel: 'AI', icon: Bot, showInMobileBar: true },
  { id: 'analytics', label: 'Analytics', mobileLabel: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Profile & Settings', mobileLabel: 'Settings', icon: Settings, showInMobileBar: true },
];

const ROUTE_TITLES: Record<AppRoute, { title: string; subtitle: string }> = {
  landing: { title: 'PennyUp', subtitle: '' },
  auth: { title: 'Sign In', subtitle: '' },
  dashboard: { title: 'Dashboard', subtitle: 'Overview of simulated micro-savings and monthly spend' },
  transactions: { title: 'Transactions', subtitle: 'Log everyday spends and inspect automatic round-ups' },
  roundup: { title: 'Smart Round-Up Settings', subtitle: 'Configure rounding multiples, limits, and pause rules' },
  goals: { title: 'Savings Goals', subtitle: 'Allocate round-up savings toward personal milestones' },
  assistant: { title: 'AI Financial Assistant', subtitle: 'Gemini-powered Rupee spending insights and guidance' },
  analytics: { title: 'Analytics & Reports', subtitle: 'Monthly trends, category breakdowns, and CSV export' },
  settings: { title: 'Profile & Settings', subtitle: 'Account details, notifications, privacy, and support' },
};

export function AddTransactionModal({
  open,
  onClose,
  initialPreset,
}: {
  open: boolean;
  onClose: () => void;
  initialPreset?: {
    merchant: string;
    amountInr: number;
    category: TransactionCategory;
    note?: string;
  } | null;
}) {
  const { user, transactions, addTransaction } = usePennyUp();
  const [merchant, setMerchant] = useState(initialPreset?.merchant || '');
  const [amount, setAmount] = useState(initialPreset ? String(initialPreset.amountInr) : '');
  const [category, setCategory] = useState<TransactionCategory>(
    initialPreset?.category || 'Food & Dining'
  );
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI (Simulated)');
  const [note, setNote] = useState(initialPreset?.note || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (open) {
      if (initialPreset) {
        setMerchant(initialPreset.merchant);
        setAmount(String(initialPreset.amountInr));
        setCategory(initialPreset.category);
        setNote(initialPreset.note || '');
      } else {
        setMerchant('');
        setAmount('');
        setCategory('Food & Dining');
        setNote('');
      }
      setDate(getTodayISO());
      setError('');
    }
  }, [open, initialPreset]);

  const preview = useMemo(() => {
    if (!user) return null;
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) return null;
    const { savedOnDateInr, savedInMonthInr } = getSavedTotalsForDateAndMonth(transactions, date);
    return calculateRoundUp(numeric, user.roundUp, savedOnDateInr, savedInMonthInr);
  }, [amount, date, transactions, user]);

  if (!open || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numeric = Number(amount);
    if (merchant.trim().length < 2) {
      setError('Enter a merchant or store name.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric < 1 || numeric > 10000000) {
      setError('Enter a valid amount between ₹1 and ₹1,00,00,000.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Choose a valid transaction date.');
      return;
    }
    setSaving(true);
    try {
      await addTransaction({
        merchant: merchant.trim(),
        amountInr: numeric,
        category,
        date,
        paymentMethod,
        note: note.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Log simulated transaction"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Add Simulated Transaction
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Calculates automatic round-up using your nearest ₹{user.roundUp.multiple} rule.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Merchant Presets */}
        <div className="mb-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Quick Indian presets
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_MERCHANT_PRESETS.slice(0, 6).map((preset) => (
              <button
                key={preset.merchant}
                type="button"
                onClick={() => {
                  setMerchant(preset.merchant);
                  setAmount(String(preset.amountInr));
                  setCategory(preset.category);
                  setNote(preset.note);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                {preset.merchant} · ₹{preset.amountInr}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Merchant / Store
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="Swiggy, Starbucks, Uber..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Amount Spent (₹)
              </label>
              <input
                type="number"
                required
                min={1}
                max={10000000}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="470"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {TRANSACTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Payment Source
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="UPI (Simulated)">UPI (Simulated)</option>
                <option value="Debit Card (Simulated)">Debit Card (Simulated)</option>
                <option value="Credit Card (Simulated)">Credit Card (Simulated)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Note (Optional)
              </label>
              <input
                type="text"
                maxLength={200}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Lunch, coffee, groceries..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Live Round-Up Math Preview */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Automatic Round-Up Preview (Nearest ₹{user.roundUp.multiple})
            </p>
            {preview ? (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Spend amount</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {formatINR(Number(amount))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Rounded total</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {formatINR(preview.roundedTotalInr)}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-800">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Simulated auto-savings
                  </span>
                  <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                    +{formatINR(preview.appliedSavingsInr)}
                  </span>
                </div>
                {preview.reason && (
                  <p className="text-xs text-amber-700 dark:text-amber-400 pt-1">
                    {preview.reason}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter an amount above to preview your round-up savings calculation.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Logging...' : 'Log Spend & Round Up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { route, setRoute, user, theme, toggleTheme, logout } = usePennyUp();
  const [txModalOpen, setTxModalOpen] = useState(false);

  const pageMeta = ROUTE_TITLES[route] || ROUTE_TITLES.dashboard;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-20">
        <div className="h-16 px-6 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white cursor-pointer"
          >
            <PennyUpLogoMark className="w-7 h-7" />
            <span>PennyUp</span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Appearance</span>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>

          {user && (
            <div className="flex items-center gap-3 px-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <ResilientImage
                src={user.avatarUrl}
                alt={user.displayName}
                fallbackLabel={user.displayName.slice(0, 2)}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {user.displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user.authProvider === 'firebase-google' ? 'Cloud Sync' : 'Local Demo'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Contextual Workspace Header */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setRoute('dashboard')}
              className="lg:hidden inline-flex items-center gap-2 shrink-0 cursor-pointer"
              aria-label="PennyUp Home"
            >
              <PennyUpLogoMark className="w-7 h-7" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base lg:text-lg font-bold text-slate-900 dark:text-white truncate">
                {pageMeta.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setTxModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Spend</span>
            </button>
          </div>
        </header>

        {/* Secondary Mobile Quick Pills for Round-Up & Analytics */}
        <div className="lg:hidden flex items-center gap-2 px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <button
            type="button"
            onClick={() => setRoute('roundup')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              route === 'roundup'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Round-Up Rules
          </button>
          <button
            type="button"
            onClick={() => setRoute('analytics')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              route === 'analytics'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Analytics &amp; CSV
          </button>
        </div>

        <main className="flex-1 px-4 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 z-30 grid grid-cols-5"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.filter((item) => item.showInMobileBar).map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      <AddTransactionModal open={txModalOpen} onClose={() => setTxModalOpen(false)} />
    </div>
  );
}
