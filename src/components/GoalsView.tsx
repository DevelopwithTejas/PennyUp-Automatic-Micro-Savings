import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import { GOAL_CATEGORIES, type GoalCategory, type SavingsGoal } from '../types';
import { formatINR, formatShortDate } from '../utils/finance';

const GOAL_TEMPLATES: Array<{
  name: string;
  category: GoalCategory;
  targetAmountInr: number;
  months: number;
}> = [
  { name: 'Buy a Laptop', category: 'Laptop', targetAmountInr: 75000, months: 10 },
  { name: 'Buy a Smartphone', category: 'Smartphone', targetAmountInr: 45000, months: 6 },
  { name: 'Emergency Fund', category: 'Emergency Fund', targetAmountInr: 120000, months: 12 },
  { name: 'Higher Education', category: 'Higher Education', targetAmountInr: 200000, months: 18 },
  { name: 'Goa / Ladakh Vacation', category: 'Vacation', targetAmountInr: 35000, months: 5 },
  { name: 'Personal Savings Cushion', category: 'Personal Savings', targetAmountInr: 50000, months: 8 },
];

function monthsAheadISO(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function GoalsView() {
  const { goals, metrics, createGoal, allocateToGoal, deleteGoal } = usePennyUp();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Laptop');
  const [targetAmount, setTargetAmount] = useState('65000');
  const [initialSaved, setInitialSaved] = useState('0');
  const [targetDate, setTargetDate] = useState(monthsAheadISO(8));
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [customAlloc, setCustomAlloc] = useState<Record<string, string>>({});

  const openTemplate = (tpl: (typeof GOAL_TEMPLATES)[number]) => {
    setName(tpl.name);
    setCategory(tpl.category);
    setTargetAmount(String(tpl.targetAmountInr));
    setInitialSaved('0');
    setTargetDate(monthsAheadISO(tpl.months));
    setFormError('');
    setModalOpen(true);
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const targetNum = Number(targetAmount);
    const initNum = Number(initialSaved) || 0;
    if (name.trim().length < 2) {
      setFormError('Enter a goal name.');
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum < 100) {
      setFormError('Target amount must be at least ₹100.');
      return;
    }
    if (initNum < 0 || initNum > targetNum) {
      setFormError('Initial saved amount must be between ₹0 and your target amount.');
      return;
    }
    setSubmitting(true);
    try {
      await createGoal({
        name: name.trim(),
        category,
        targetAmountInr: targetNum,
        initialSavedInr: initNum,
        targetDate,
      });
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomBoost = async (goal: SavingsGoal) => {
    const raw = Number(customAlloc[goal.id]);
    if (!Number.isFinite(raw) || raw < 1) return;
    await allocateToGoal(goal.id, raw);
    setCustomAlloc((prev) => ({ ...prev, [goal.id]: '' }));
  };

  return (
    <div className="space-y-6">
      {/* Top Summary & Create Bar */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 flex-1">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Saved Across Goals</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
              {formatINR(metrics.totalGoalSavedInr)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Combined Targets</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {formatINR(metrics.totalGoalTargetInr)}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Overall Completion</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {metrics.goalProgressPercent}%
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setName('');
            setCategory('Personal Savings');
            setTargetAmount('50000');
            setInitialSaved('0');
            setTargetDate(monthsAheadISO(6));
            setFormError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Savings Goal</span>
        </button>
      </div>

      {/* Quick Goal Templates */}
      <div>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
          Start quickly from popular Indian savings goals
        </p>
        <div className="flex flex-wrap gap-2">
          {GOAL_TEMPLATES.map((tpl) => (
            <button
              key={tpl.name}
              type="button"
              onClick={() => openTemplate(tpl)}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {tpl.name} · <span className="font-mono tabular-nums">{formatINR(tpl.targetAmountInr)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {goals.map((goal) => {
            const remaining = Math.max(0, goal.targetAmountInr - goal.currentSavedInr);
            const pct = Math.min(
              100,
              Math.round((goal.currentSavedInr / Math.max(1, goal.targetAmountInr)) * 100)
            );
            const completed = goal.status === 'completed' || remaining === 0;

            return (
              <div
                key={goal.id}
                className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {goal.category} · Target {formatShortDate(goal.targetDate)}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1 truncate">
                        {goal.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteGoal(goal.id)}
                      aria-label={`Delete ${goal.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {formatINR(goal.currentSavedInr)}
                      </span>
                      <span className="text-xs font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        {pct}%
                      </span>
                    </div>

                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono tabular-nums">
                      <span>Target: {formatINR(goal.targetAmountInr)}</span>
                      <span>Remaining: {formatINR(remaining)}</span>
                    </div>
                  </div>
                </div>

                {completed ? (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Goal reached (Simulated balance complete)</span>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void allocateToGoal(goal.id, 500)}
                        className="flex-1 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold font-mono tabular-nums text-slate-900 dark:text-white transition-colors cursor-pointer"
                      >
                        +₹500 Boost
                      </button>
                      <button
                        type="button"
                        onClick={() => void allocateToGoal(goal.id, 1500)}
                        className="flex-1 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold font-mono tabular-nums text-slate-900 dark:text-white transition-colors cursor-pointer"
                      >
                        +₹1,500 Boost
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={remaining}
                        value={customAlloc[goal.id] || ''}
                        onChange={(e) =>
                          setCustomAlloc((prev) => ({ ...prev, [goal.id]: e.target.value }))
                        }
                        placeholder="Custom ₹"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCustomBoost(goal)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
          <p className="text-base font-bold text-slate-900 dark:text-white">No savings goals yet</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Pick a preset above or create a custom Rupee target to start tracking progress.
          </p>
        </div>
      )}

      {/* Create Goal Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create savings goal"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Create Savings Goal
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-4">
              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Goal Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., MacBook Air M4"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GoalCategory)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                >
                  {GOAL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    max={100000000}
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Initial Saved (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={initialSaved}
                    onChange={(e) => setInitialSaved(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Target Date
                </label>
                <input
                  type="date"
                  required
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Creating...' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
