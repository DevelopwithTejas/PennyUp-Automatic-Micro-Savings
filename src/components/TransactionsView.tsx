import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import { TRANSACTION_CATEGORIES, type TransactionCategory } from '../types';
import {
  exportTransactionsToCSV,
  formatINR,
  formatShortDate,
  SAMPLE_MERCHANT_PRESETS,
} from '../utils/finance';
import { AddTransactionModal } from './AppShell';

export function TransactionsView() {
  const { transactions, deleteTransaction, notify } = usePennyUp();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | TransactionCategory>('All');
  const [sortBy, setSortBy] = useState<'date-desc' | 'amount-desc' | 'saved-desc'>('date-desc');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<{
    merchant: string;
    amountInr: number;
    category: TransactionCategory;
    note?: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (categoryFilter !== 'All' && tx.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          tx.merchant.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          (tx.note || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'amount-desc') return b.amountInr - a.amountInr;
        if (sortBy === 'saved-desc') return b.savedInr - a.savedInr;
        return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      });
  }, [transactions, searchTerm, categoryFilter, sortBy]);

  const filteredTotals = useMemo(() => {
    return filtered.reduce(
      (acc, tx) => ({
        spent: acc.spent + tx.amountInr,
        saved: acc.saved + tx.savedInr,
      }),
      { spent: 0, saved: 0 }
    );
  }, [filtered]);

  const handleOpenPreset = (preset: (typeof SAMPLE_MERCHANT_PRESETS)[number]) => {
    setSelectedPreset(preset);
    setModalOpen(true);
  };

  const handleExport = () => {
    exportTransactionsToCSV(filtered);
    notify('success', 'CSV report downloaded', `${filtered.length} transactions exported.`);
  };

  return (
    <div className="space-y-6">
      {/* Quick-Add Indian Merchant Presets */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Simulate a Quick Spend
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pick a popular Indian merchant to test automatic round-up math instantly.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedPreset(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Custom Spend</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_MERCHANT_PRESETS.map((preset) => (
            <button
              key={preset.merchant}
              type="button"
              onClick={() => handleOpenPreset(preset)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <span>{preset.merchant}</span>
              <span className="text-slate-400 mx-1.5">·</span>
              <span className="font-mono tabular-nums font-semibold">{formatINR(preset.amountInr)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Swiggy, Amazon, Starbucks, groceries..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort transactions"
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="date-desc">Newest First</option>
            <option value="amount-desc">Highest Spend</option>
            <option value="saved-desc">Highest Round-Up</option>
          </select>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', ...TRANSACTION_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Filtered Summary Strip */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-900 dark:text-white font-mono">{filtered.length}</strong>{' '}
            transactions
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Total spent:{' '}
            <strong className="text-slate-900 dark:text-white font-mono tabular-nums">
              {formatINR(filteredTotals.spent)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Auto-saved (Simulated):{' '}
            <strong className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
              +{formatINR(filteredTotals.saved)}
            </strong>
          </span>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/60">
                  <th className="py-3.5 px-5">Merchant &amp; Details</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4 text-right">Rounded To</th>
                  <th className="py-3.5 px-4 text-right">Auto-Saved</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900 dark:text-white">{tx.merchant}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {tx.category} · {tx.paymentMethod}
                        {tx.note ? ` · ${tx.note}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap font-mono tabular-nums">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatINR(tx.amountInr)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatINR(tx.roundedToInr)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      +{formatINR(tx.savedInr)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteTransaction(tx.id)}
                        aria-label={`Delete ${tx.merchant} transaction`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No matching transactions found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Try clearing your filters or log a new simulated spend.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setCategoryFilter('All');
              }}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      <AddTransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialPreset={selectedPreset}
      />
    </div>
  );
}
