import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, PauseCircle, PlayCircle, RotateCcw } from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import type { RoundUpMultiple, RoundUpSettings } from '../types';
import { calculateRoundUp, formatINR } from '../utils/finance';

const PREVIEW_EXAMPLES = [
  { label: 'Starbucks Coffee', amountInr: 180 },
  { label: 'Swiggy Dinner', amountInr: 470 },
  { label: 'Exact Multiple Spend', amountInr: 500 },
  { label: 'Uber Commute', amountInr: 235 },
  { label: 'Amazon Order', amountInr: 1245 },
];

export function RoundUpSettingsView() {
  const { user, metrics, updateRoundUpSettings } = usePennyUp();
  const [draft, setDraft] = useState<RoundUpSettings>(
    user?.roundUp || {
      multiple: 50,
      enabled: true,
      isPaused: false,
      dailyLimitInr: 250,
      monthlyLimitInr: 4000,
    }
  );
  const [customTestAmount, setCustomTestAmount] = useState('328');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setDraft(user.roundUp);
    }
  }, [user]);

  const isDirty = useMemo(() => {
    if (!user) return false;
    return (
      draft.multiple !== user.roundUp.multiple ||
      draft.enabled !== user.roundUp.enabled ||
      draft.isPaused !== user.roundUp.isPaused ||
      draft.dailyLimitInr !== user.roundUp.dailyLimitInr ||
      draft.monthlyLimitInr !== user.roundUp.monthlyLimitInr
    );
  }, [draft, user]);

  const dailyPct = Math.min(
    100,
    Math.round((metrics.todaySavedInr / Math.max(1, draft.dailyLimitInr)) * 100)
  );
  const monthlyPct = Math.min(
    100,
    Math.round((metrics.monthlySavedInr / Math.max(1, draft.monthlyLimitInr)) * 100)
  );

  const customCalc = useMemo(() => {
    const val = Number(customTestAmount);
    if (!Number.isFinite(val) || val <= 0) return null;
    return calculateRoundUp(val, draft, metrics.todaySavedInr, metrics.monthlySavedInr);
  }, [customTestAmount, draft, metrics.todaySavedInr, metrics.monthlySavedInr]);

  if (!user) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.monthlyLimitInr < draft.dailyLimitInr) {
      setDraft((prev) => ({ ...prev, monthlyLimitInr: prev.dailyLimitInr * 10 }));
    }
    setSaving(true);
    try {
      await updateRoundUpSettings({
        ...draft,
        monthlyLimitInr: Math.max(draft.dailyLimitInr, draft.monthlyLimitInr),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleConfirm} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Rule Configuration */}
      <div className="lg:col-span-7 space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Rounding Multiple
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Every non-multiple spend rounds up to the next selected Rupee tier. Exact multiples
              always save ₹0.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {([10, 50, 100] as RoundUpMultiple[]).map((mult) => {
              const selected = draft.multiple === mult;
              return (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, multiple: mult }))}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white hover:border-emerald-500'
                  }`}
                >
                  <p className="text-lg font-bold font-mono tabular-nums">₹{mult}</p>
                  <p
                    className={`text-xs mt-1 ${
                      selected ? 'text-slate-200 dark:text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {mult === 10 ? 'Gentle daily habit' : mult === 50 ? 'Balanced growth' : 'Faster goal pace'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Enable & Pause Controls */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Automatic Round-Up Savings
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Automatically compute spare change whenever a transaction is logged.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.enabled}
                onClick={() => setDraft((prev) => ({ ...prev, enabled: !prev.enabled }))}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                  draft.enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
                    draft.enabled ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Pause Savings Temporarily
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Keep your rule saved while halting round-ups during high-expense weeks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, isPaused: !prev.isPaused }))}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  draft.isPaused
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {draft.isPaused ? (
                  <>
                    <PlayCircle className="w-4 h-4" />
                    <span>Paused · Resume</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-4 h-4" />
                    <span>Pause Now</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Budget Limits */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Daily &amp; Monthly Savings Caps
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              PennyUp strictly clamps round-ups so automatic savings never exceed your limits.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="daily-limit-input"
                className="text-sm font-semibold text-slate-900 dark:text-white"
              >
                Daily Savings Limit (₹)
              </label>
              <input
                id="daily-limit-input"
                type="number"
                min={10}
                max={50000}
                step={10}
                value={draft.dailyLimitInr}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, dailyLimitInr: Math.max(10, Number(e.target.value) || 10) }))
                }
                className="w-28 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white"
              />
            </div>
            <input
              type="range"
              min={50}
              max={1500}
              step={25}
              value={Math.min(1500, draft.dailyLimitInr)}
              onChange={(e) => setDraft((prev) => ({ ...prev, dailyLimitInr: Number(e.target.value) }))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <span>Today used: {formatINR(metrics.todaySavedInr)}</span>
              <span>{dailyPct}% of cap</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${dailyPct}%` }} />
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label
                htmlFor="monthly-limit-input"
                className="text-sm font-semibold text-slate-900 dark:text-white"
              >
                Monthly Savings Limit (₹)
              </label>
              <input
                id="monthly-limit-input"
                type="number"
                min={100}
                max={500000}
                step={100}
                value={draft.monthlyLimitInr}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    monthlyLimitInr: Math.max(100, Number(e.target.value) || 100),
                  }))
                }
                className="w-28 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white"
              />
            </div>
            <input
              type="range"
              min={500}
              max={15000}
              step={250}
              value={Math.min(15000, draft.monthlyLimitInr)}
              onChange={(e) => setDraft((prev) => ({ ...prev, monthlyLimitInr: Number(e.target.value) }))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <span>This month used: {formatINR(metrics.monthlySavedInr)}</span>
              <span>{monthlyPct}% of cap</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${monthlyPct}%` }} />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={!isDirty}
              onClick={() => setDraft(user.roundUp)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Discard Changes</span>
            </button>
            <button
              type="submit"
              disabled={saving || !isDirty}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Confirm & Save Settings'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Live Pre-Confirmation Savings Preview */}
      <div className="lg:col-span-5">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 sticky top-24">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Live Savings Preview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Formula: Next ₹{draft.multiple} multiple − Transaction amount (capped by daily &amp;
              monthly limits).
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800">
            {PREVIEW_EXAMPLES.map((ex) => {
              const res = calculateRoundUp(
                ex.amountInr,
                draft,
                metrics.todaySavedInr,
                metrics.monthlySavedInr
              );
              return (
                <div key={ex.label} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{ex.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {formatINR(ex.amountInr)} → {formatINR(res.roundedTotalInr)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                      +{formatINR(res.appliedSavingsInr)}
                    </p>
                    {res.reason && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{res.reason}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Custom Spend Tester */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <label
              htmlFor="test-spend-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Test any Rupee amount
            </label>
            <input
              id="test-spend-input"
              type="number"
              min={1}
              max={1000000}
              value={customTestAmount}
              onChange={(e) => setCustomTestAmount(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
            {customCalc && (
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  Rounds to {formatINR(customCalc.roundedTotalInr)}
                </span>
                <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                  +{formatINR(customCalc.appliedSavingsInr)} saved
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
