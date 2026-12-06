import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import { exportTransactionsToCSV, formatINR, formatShortDate } from '../utils/finance';

const CATEGORY_COLORS = [
  '#059669',
  '#0f172a',
  '#0284c7',
  '#d97706',
  '#4f46e5',
  '#64748b',
  '#14b8a6',
  '#e11d48',
];

export function AnalyticsView() {
  const { transactions, theme, notify } = usePennyUp();
  const [period, setPeriod] = useState<'all' | '90d' | 'month'>('all');

  const filteredTx = useMemo(() => {
    if (period === 'all') return transactions;
    const now = new Date();
    if (period === 'month') {
      const monthKey = now.toISOString().slice(0, 7);
      return transactions.filter((t) => t.date.slice(0, 7) === monthKey);
    }
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);
    const cutoffIso = cutoff.toISOString().slice(0, 10);
    return transactions.filter((t) => t.date >= cutoffIso);
  }, [transactions, period]);

  const monthlySeries = useMemo(() => {
    const map = new Map<string, { monthKey: string; label: string; spent: number; saved: number; count: number }>();
    for (const tx of filteredTx) {
      const key = tx.date.slice(0, 7);
      const entry = map.get(key) || {
        monthKey: key,
        label: new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit',
        }),
        spent: 0,
        saved: 0,
        count: 0,
      };
      entry.spent += tx.amountInr;
      entry.saved += tx.savedInr;
      entry.count += 1;
      map.set(key, entry);
    }
    return Array.from(map.values()).sort((a, b) => (a.monthKey > b.monthKey ? 1 : -1));
  }, [filteredTx]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; spent: number; saved: number; count: number }>();
    let total = 0;
    for (const tx of filteredTx) {
      total += tx.amountInr;
      const entry = map.get(tx.category) || { name: tx.category, spent: 0, saved: 0, count: 0 };
      entry.spent += tx.amountInr;
      entry.saved += tx.savedInr;
      entry.count += 1;
      map.set(tx.category, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => b.spent - a.spent)
      .map((item, idx) => ({
        ...item,
        share: total > 0 ? Math.round((item.spent / total) * 100) : 0,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      }));
  }, [filteredTx]);

  const comparison = useMemo(() => {
    const latest = monthlySeries[monthlySeries.length - 1];
    const previous = monthlySeries[monthlySeries.length - 2];
    const totalSpent = filteredTx.reduce((s, t) => s + t.amountInr, 0);
    const totalSaved = filteredTx.reduce((s, t) => s + t.savedInr, 0);
    const effectiveRate = totalSpent > 0 ? ((totalSaved / totalSpent) * 100).toFixed(1) : '0.0';
    const spendDelta = latest && previous ? latest.spent - previous.spent : 0;
    const saveDelta = latest && previous ? latest.saved - previous.saved : 0;
    return { latest, previous, totalSpent, totalSaved, effectiveRate, spendDelta, saveDelta };
  }, [monthlySeries, filteredTx]);

  const chartColors = {
    grid: theme === 'dark' ? '#1e293b' : '#e2e8f0',
    axis: theme === 'dark' ? '#94a3b8' : '#64748b',
    tooltipBg: theme === 'dark' ? '#0f172a' : '#ffffff',
    tooltipBorder: theme === 'dark' ? '#334155' : '#e2e8f0',
    spendBar: theme === 'dark' ? '#38bdf8' : '#0f172a',
  };

  const handleDownload = () => {
    exportTransactionsToCSV(filteredTx);
    notify('success', 'CSV report exported', `${filteredTx.length} rows saved in INR format.`);
  };

  return (
    <div className="space-y-6">
      {/* Period Selector & CSV Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          {(
            [
              { id: 'all', label: 'All Time' },
              { id: '90d', label: 'Last 90 Days' },
              { id: 'month', label: 'This Month' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                period === tab.id
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={filteredTx.length === 0}
          onClick={handleDownload}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download CSV Report</span>
        </button>
      </div>

      {/* Monthly Comparisons Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">Period Spending</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1.5">
            {formatINR(comparison.totalSpent)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            {comparison.previous
              ? `${comparison.spendDelta >= 0 ? '+' : ''}${formatINR(comparison.spendDelta)} vs prior month`
              : `${filteredTx.length} transactions`}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">Period Auto-Savings (Simulated)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1.5">
            {formatINR(comparison.totalSaved)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-mono tabular-nums">
            {comparison.previous
              ? `${comparison.saveDelta >= 0 ? '+' : ''}${formatINR(comparison.saveDelta)} vs prior month`
              : 'Automatic round-up credits'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">Effective Round-Up Rate</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1.5">
            {comparison.effectiveRate}%
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Ratio of micro-savings to tracked spend
          </p>
        </div>
      </div>

      {/* Monthly Spending & Monthly Savings Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Monthly Spending Chart
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Total tracked spends per month (₹)
          </p>
          <div className="h-64 w-full">
            {monthlySeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="label" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    formatter={(val: unknown) => [formatINR(Number(val)), 'Spent']}
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="spent" fill={chartColors.spendBar} radius={[6, 6, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No spending data for this period.
              </div>
            )}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Monthly Savings Chart
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Automatic round-up savings collected each month (₹)
          </p>
          <div className="h-64 w-full">
            {monthlySeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="label" stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={chartColors.axis} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    formatter={(val: unknown) => [formatINR(Number(val)), 'Auto-Saved']}
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="saved"
                    stroke="#059669"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#059669' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No savings data for this period.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Breakdown Donut + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Category-Wise Expense Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Share of total Rupee spends by category
          </p>
          <div className="h-64 w-full">
            {categoryBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="spent"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={2}
                  >
                    {categoryBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: unknown) => [formatINR(Number(val)), 'Spent']}
                    contentStyle={{
                      backgroundColor: chartColors.tooltipBg,
                      borderColor: chartColors.tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No categories to display.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Category Summary
          </h2>
          {categoryBreakdown.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="pb-3 font-semibold">Category</th>
                    <th className="pb-3 font-semibold text-right">Spends</th>
                    <th className="pb-3 font-semibold text-right">Share</th>
                    <th className="pb-3 font-semibold text-right">Total Spent</th>
                    <th className="pb-3 font-semibold text-right">Auto-Saved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categoryBreakdown.map((row) => (
                    <tr key={row.name}>
                      <td className="py-3 font-medium text-slate-900 dark:text-white">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-sm mr-2.5 align-middle"
                          style={{ backgroundColor: row.color }}
                        />
                        {row.name}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {row.count}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {row.share}%
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatINR(row.spent)}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        +{formatINR(row.saved)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">No transactions in this range.</p>
          )}
        </div>
      </div>

      {/* Savings History Ledger */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          Savings History
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredTx
            .filter((t) => t.savedInr > 0)
            .slice(0, 12)
            .map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{tx.merchant}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatShortDate(tx.date)} · Nearest ₹{tx.roundUpMultipleUsed} rule · Simulated
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="font-bold text-emerald-700 dark:text-emerald-400">
                    +{formatINR(tx.savedInr)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    from {formatINR(tx.amountInr)}
                  </p>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
