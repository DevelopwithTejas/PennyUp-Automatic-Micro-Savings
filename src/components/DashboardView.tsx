import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Database, ShieldCheck } from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import { formatINR, formatShortDate } from '../utils/finance';

export function DashboardView() {
  const { user, transactions, goals, metrics, setRoute, theme, loadSampleDataForCloudUser } =
    usePennyUp();
  const [seeding, setSeeding] = useState(false);

  const chartColors = useMemo(
    () => ({
      grid: theme === 'dark' ? '#1e293b' : '#e2e8f0',
      axis: theme === 'dark' ? '#94a3b8' : '#64748b',
      tooltipBg: theme === 'dark' ? '#0f172a' : '#ffffff',
      tooltipBorder: theme === 'dark' ? '#334155' : '#e2e8f0',
      spendBar: theme === 'dark' ? '#334155' : '#0f172a',
      saveBar: '#10b981',
    }),
    [theme]
  );

  // Build cumulative savings growth curve from chronological transactions
  const savingsGrowthData = useMemo(() => {
    const sorted = [...transactions].sort((a, b) => (a.date > b.date ? 1 : -1));
    let running = 0;
    const byDate = new Map<string, number>();
    for (const tx of sorted) {
      running += tx.savedInr;
      byDate.set(tx.date, running);
    }
    return Array.from(byDate.entries())
      .slice(-12)
      .map(([date, cumulative]) => ({
        label: new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
        }),
        cumulative,
      }));
  }, [transactions]);

  // Build monthly spending vs auto-savings comparison
  const monthlyComparisonData = useMemo(() => {
    const map = new Map<string, { monthKey: string; label: string; spent: number; saved: number }>();
    for (const tx of transactions) {
      const key = tx.date.slice(0, 7);
      const existing = map.get(key) || {
        monthKey: key,
        label: new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit',
        }),
        spent: 0,
        saved: 0,
      };
      existing.spent += tx.amountInr;
      existing.saved += tx.savedInr;
      map.set(key, existing);
    }
    return Array.from(map.values())
      .sort((a, b) => (a.monthKey > b.monthKey ? 1 : -1))
      .slice(-6);
  }, [transactions]);

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);
  const recentSavingsActivity = useMemo(
    () => transactions.filter((t) => t.savedInr > 0).slice(0, 5),
    [transactions]
  );

  if (!user) return null;

  const handleLoadSample = async () => {
    setSeeding(true);
    try {
      await loadSampleDataForCloudUser();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Transparent Simulation Notice & Cloud Onboarding Empty Prompt */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            Simulated savings ledger · Active rule:{' '}
            <strong className="text-slate-900 dark:text-white font-mono">
              {user.roundUp.isPaused
                ? 'Paused'
                : user.roundUp.enabled
                ? `Nearest ₹${user.roundUp.multiple}`
                : 'Disabled'}
            </strong>{' '}
            · No live bank funds are debited.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setRoute('roundup')}
          className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          Adjust Rules
        </button>
      </div>

      {transactions.length === 0 && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Your cloud ledger is ready
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Log your first spend above, or load realistic Indian merchant transactions (Swiggy,
                Starbucks, Uber, Amazon) to explore charts and AI insights immediately.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleLoadSample()}
            className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {seeding ? 'Loading Sample...' : 'Load Sample Indian Data'}
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Auto-Saved (Simulated)
          </p>
          <p className="text-2xl lg:text-3xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-2">
            {formatINR(metrics.totalSavedInr)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            Across {transactions.length} logged spends
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saved This Month
          </p>
          <p className="text-2xl lg:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {formatINR(metrics.monthlySavedInr)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono tabular-nums">
            Cap: {formatINR(user.roundUp.monthlyLimitInr)} / month
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Monthly Spending Overview
          </p>
          <p className="text-2xl lg:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {formatINR(metrics.monthlySpentInr)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono tabular-nums">
            Total tracked: {formatINR(metrics.totalSpentInr)}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Savings Goal Progress
          </p>
          <p className="text-2xl lg:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-2">
            {metrics.goalProgressPercent}%
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono tabular-nums">
            {formatINR(metrics.totalGoalSavedInr)} of {formatINR(metrics.totalGoalTargetInr)}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Cumulative Savings Growth
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Running total of automatic round-up savings in Rupees
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('analytics')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              <span>Full Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            {savingsGrowthData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={savingsGrowthData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pennyUpSaveFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke={chartColors.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke={chartColors.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [formatINR(Number(val)), 'Cumulative Saved']}
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="url(#pennyUpSaveFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                Log transactions to visualize your cumulative round-up growth.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="mb-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Monthly Spending Overview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tracked spends alongside round-up savings
            </p>
          </div>

          <div className="h-64 w-full">
            {monthlyComparisonData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyComparisonData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke={chartColors.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke={chartColors.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(val: unknown, name: unknown) => [
                      formatINR(Number(val)),
                      name === 'spent' ? 'Spent' : 'Auto-Saved',
                    ]}
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="spent" fill={chartColors.spendBar} radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="saved" fill={chartColors.saveBar} radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No monthly spending data yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Split: Recent Transactions + Savings Activity & Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Transactions
            </h2>
            <button
              type="button"
              onClick={() => setRoute('transactions')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              View All ({transactions.length})
            </button>
          </div>

          {recentTransactions.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {tx.merchant}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {tx.category} · {formatShortDate(tx.date)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {formatINR(tx.amountInr)}
                    </p>
                    <p className="text-xs font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                      +{formatINR(tx.savedInr)} saved
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              No transactions logged yet. Click &ldquo;Log Spend&rdquo; to simulate a purchase.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Active Goals Summary */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Active Savings Goals
              </h2>
              <button
                type="button"
                onClick={() => setRoute('goals')}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Manage Goals
              </button>
            </div>

            {goals.length > 0 ? (
              <div className="space-y-4">
                {goals.slice(0, 3).map((goal) => {
                  const pct = Math.min(
                    100,
                    Math.round((goal.currentSavedInr / Math.max(1, goal.targetAmountInr)) * 100)
                  );
                  return (
                    <div key={goal.id}>
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="font-semibold text-slate-900 dark:text-white truncate pr-2">
                          {goal.name}
                        </span>
                        <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                        <span>{formatINR(goal.currentSavedInr)} saved</span>
                        <span>Target {formatINR(goal.targetAmountInr)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                No savings goals yet. Create your first target in Savings Goals.
              </p>
            )}
          </div>

          {/* Recent Savings Activity */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Recent Savings Activity
            </h2>
            {recentSavingsActivity.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentSavingsActivity.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-3">
                      <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        Round-up from {tx.merchant}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        {formatINR(tx.amountInr)} → {formatINR(tx.roundedToInr)} · {formatShortDate(tx.date)}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                      +{formatINR(tx.savedInr)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Round-up credits appear here automatically whenever you log non-multiple spends.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
