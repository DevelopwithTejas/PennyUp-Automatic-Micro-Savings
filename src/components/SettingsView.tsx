import React, { useEffect, useState } from 'react';
import { Download, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import { formatINR } from '../utils/finance';
import { ResilientImage } from './BrandMark';

type SettingsTab = 'profile' | 'notifications' | 'privacy' | 'support';

export function SettingsView() {
  const {
    user,
    transactions,
    goals,
    setRoute,
    updateProfileDetails,
    updateNotificationPrefs,
    updatePrivacyPrefs,
    resetDemoWorkspace,
    logout,
    notify,
    theme,
    toggleTheme,
  } = usePennyUp();

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || '');
  const [monthlyIncome, setMonthlyIncome] = useState(String(user?.monthlyIncomeInr || 0));
  const [savingProfile, setSavingProfile] = useState(false);

  const [supportTopic, setSupportTopic] = useState('Round-Up Calculation Question');
  const [supportMessage, setSupportMessage] = useState('');

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setPhone(user.phone);
      setCity(user.city);
      setMonthlyIncome(String(user.monthlyIncomeInr));
    }
  }, [user]);

  if (!user) return null;

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      notify('error', 'Name is too short', 'Please enter at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfileDetails({
        displayName,
        phone,
        city,
        monthlyIncomeInr: Number(monthlyIncome) || 0,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      disclaimer: 'Simulated PennyUp ledger export. No real bank funds represented.',
      profile: user,
      transactions,
      goals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pennyup-account-export.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('success', 'Data exported', 'Downloaded JSON snapshot of your PennyUp workspace.');
  };

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (supportMessage.trim().length < 8) {
      notify('error', 'Please add more detail', 'Describe your question in at least 8 characters.');
      return;
    }
    setSupportMessage('');
    notify(
      'success',
      'Support request logged',
      `Topic: ${supportTopic}. Our India support team responds within 1 business day.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Settings Section Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'profile', label: 'Profile & Account' },
            { id: 'notifications', label: 'Notifications' },
            { id: 'privacy', label: 'Privacy & Safety' },
            { id: 'support', label: 'Help & Support' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleProfileSave}
            className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5"
          >
            <div className="flex items-center gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <ResilientImage
                src={user.avatarUrl}
                alt={user.displayName}
                fallbackLabel={user.displayName.slice(0, 2)}
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
              />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {user.displayName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {user.email} · {user.authProvider === 'firebase-google' ? 'Firebase Cloud Sync' : 'Local Demo Mode'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Phone
                </label>
                <input
                  type="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Monthly Income (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000000}
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-5 space-y-5">
            {/* Savings Preferences Summary */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Savings Preferences
              </h3>
              <div className="text-xs space-y-2 text-slate-600 dark:text-slate-400">
                <div className="flex justify-between">
                  <span>Active round-up rule</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    Nearest ₹{user.roundUp.multiple}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Daily / Monthly caps</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {formatINR(user.roundUp.dailyLimitInr)} / {formatINR(user.roundUp.monthlyLimitInr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Color mode</span>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Switch to {theme === 'dark' ? 'Light' : 'Dark'}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRoute('roundup')}
                className="w-full mt-2 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                Open Smart Round-Up Settings
              </button>
            </div>

            {/* Account Actions */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Account Controls
              </h3>
              <button
                type="button"
                onClick={handleExportJson}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download My Data (JSON)</span>
              </button>
              {user.authProvider === 'demo-local' && (
                <button
                  type="button"
                  onClick={resetDemoWorkspace}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Demo Sample Data</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of PennyUp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="max-w-2xl p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {(
            [
              {
                key: 'dailyDigest',
                title: 'Daily Round-Up Summary',
                desc: 'Evening digest of simulated spare change accumulated from your spends.',
              },
              {
                key: 'goalMilestones',
                title: 'Savings Goal Milestones',
                desc: 'Celebrate 25%, 50%, 75%, and 100% progress on your active targets.',
              },
              {
                key: 'limitAlerts',
                title: 'Daily & Monthly Cap Alerts',
                desc: 'Notify when round-ups pause because your configured Rupee cap is reached.',
              },
              {
                key: 'weeklyAiBrief',
                title: 'Weekly AI Spending Brief',
                desc: 'Highlight category spikes and saving opportunities each Sunday.',
              },
            ] as const
          ).map((item) => {
            const enabled = user.notifications[item.key];
            return (
              <div key={item.key} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    void updateNotificationPrefs({
                      ...user.notifications,
                      [item.key]: !enabled,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                    enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
                      enabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'privacy' && (
        <div className="max-w-3xl space-y-5">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {(
              [
                {
                  key: 'aiAnalysisConsent',
                  title: 'Gemini AI Spending Analysis Consent',
                  desc: 'Allow PennyUp AI to analyse summarized transaction categories for personalised tips.',
                },
                {
                  key: 'requireConsentBeforeTransfers',
                  title: 'Explicit Consent Before Future Transfers',
                  desc: 'Mandatory approval gate before any future RBI-regulated Account Aggregator or NPCI debit.',
                },
                {
                  key: 'anonymizedAnalytics',
                  title: 'Share Anonymised Product Diagnostics',
                  desc: 'Help improve Indian merchant category detection without sharing personal details.',
                },
              ] as const
            ).map((item) => {
              const enabled = user.privacy[item.key];
              return (
                <div key={item.key} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() =>
                      void updatePrivacyPrefs({
                        ...user.privacy,
                        [item.key]: !enabled,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                      enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
                        enabled ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="p-6 rounded-2xl bg-slate-900 dark:bg-slate-900 border border-slate-800 text-white flex items-start gap-3.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <p className="text-sm font-semibold text-white">
                Financial Safety &amp; India Compliance Architecture
              </p>
              <p>
                PennyUp is currently a simulated micro-savings platform. No real bank account or UPI
                handle is linked, and PennyUp never collects UPI PINs, OTPs, debit card CVVs, or
                netbanking credentials.
              </p>
              <p>
                Future live integrations will strictly use regulated RBI Account Aggregator
                frameworks and NPCI-compliant UPI AutoPay mandates with revocable, explicit user
                consent.
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'support' && (
        <div className="max-w-2xl p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Help &amp; Support
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Questions about round-up rules, CSV reports, or upcoming RBI Account Aggregator
              onboarding? Send us a message.
            </p>
          </div>

          <form onSubmit={handleSupportSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Topic
              </label>
              <select
                value={supportTopic}
                onChange={(e) => setSupportTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                <option>Round-Up Calculation Question</option>
                <option>Savings Goals &amp; Allocations</option>
                <option>AI Financial Assistant Feedback</option>
                <option>Data Privacy &amp; Security</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                required
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              Submit Support Request
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
