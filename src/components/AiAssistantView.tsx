import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, Bot, Loader2, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import type { AiChatMessage, AiFinancialSummary } from '../types';
import { createSafeId, formatINR } from '../utils/finance';

const QUICK_PROMPTS = [
  'Where am I spending the most money right now?',
  'How can I save an extra ₹1,500 this month without feeling restricted?',
  'Analyse my Swiggy, Zomato, and cafe expenses',
  'Suggest an achievable monthly savings target for my goals',
];

export function AiAssistantView() {
  const { user, transactions, goals, metrics, updatePrivacyPrefs } = usePennyUp();
  const [summary, setSummary] = useState<AiFinancialSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const financialContext = useMemo(() => {
    if (!user) return null;
    const byCategory = new Map<string, { category: string; spentInr: number; savedInr: number; count: number }>();
    for (const tx of transactions) {
      const existing = byCategory.get(tx.category) || {
        category: tx.category,
        spentInr: 0,
        savedInr: 0,
        count: 0,
      };
      existing.spentInr += tx.amountInr;
      existing.savedInr += tx.savedInr;
      existing.count += 1;
      byCategory.set(tx.category, existing);
    }

    return {
      userName: user.displayName,
      city: user.city,
      monthlyIncomeInr: user.monthlyIncomeInr,
      roundUpMultiple: user.roundUp.multiple,
      autoSaveEnabled: user.roundUp.enabled,
      isPaused: user.roundUp.isPaused,
      dailyLimitInr: user.roundUp.dailyLimitInr,
      monthlyLimitInr: user.roundUp.monthlyLimitInr,
      totalSpentInr: metrics.totalSpentInr,
      totalSavedInr: metrics.totalSavedInr,
      monthlySpentInr: metrics.monthlySpentInr,
      monthlySavedInr: metrics.monthlySavedInr,
      transactionCount: transactions.length,
      categoryBreakdown: Array.from(byCategory.values()).sort((a, b) => b.spentInr - a.spentInr),
      recentTransactions: transactions.slice(0, 15).map((t) => ({
        merchant: t.merchant,
        amountInr: t.amountInr,
        savedInr: t.savedInr,
        category: t.category,
        date: t.date,
      })),
      goals: goals.map((g) => ({
        name: g.name,
        targetAmountInr: g.targetAmountInr,
        currentSavedInr: g.currentSavedInr,
        targetDate: g.targetDate,
      })),
    };
  }, [user, transactions, goals, metrics]);

  const topCategory = financialContext?.categoryBreakdown[0];

  if (!user) return null;

  const generateBrief = async () => {
    if (!financialContext) return;
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const res = await fetch('/api/ai/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ financialContext }),
      });
      const data = (await res.json()) as { summary?: AiFinancialSummary; error?: string };
      if (!res.ok || !data.summary) {
        throw new Error(data.error || 'Could not generate AI financial summary.');
      }
      setSummary(data.summary);
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : 'Unable to reach PennyUp AI right now.'
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const queryText = (textOverride ?? input).trim();
    if (!queryText || chatLoading || !financialContext) return;

    const userMsg: AiChatMessage = {
      id: createSafeId('msg'),
      role: 'user',
      content: queryText,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setChatError('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          financialContext,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Assistant failed to respond.');
      }
      const aiMsg: AiChatMessage = {
        id: createSafeId('msg'),
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
      window.setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not contact Gemini API.');
    } finally {
      setChatLoading(false);
    }
  };

  if (!user.privacy.aiAnalysisConsent) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-w-2xl">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
          AI Financial Analysis is Paused
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-5">
          You disabled AI spending analysis in Privacy Settings. Enable AI analysis consent to let
          PennyUp AI review your simulated transaction summaries with Google Gemini.
        </p>
        <button
          type="button"
          onClick={() =>
            void updatePrivacyPrefs({ ...user.privacy, aiAnalysisConsent: true })
          }
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
        >
          Enable AI Financial Insights
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Structured Monthly Brief */}
      <div className="lg:col-span-5 space-y-5">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Financial Brief
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Gemini analysis of your {transactions.length} simulated transactions
              </p>
            </div>
            <button
              type="button"
              disabled={summaryLoading}
              onClick={() => void generateBrief()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              {summaryLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{summary ? 'Refresh Brief' : 'Generate Brief'}</span>
            </button>
          </div>

          {summaryError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Unable to generate Gemini summary</p>
                <p className="mt-0.5">{summaryError}</p>
              </div>
            </div>
          )}

          {summary ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                  Key Takeaway
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                  {summary.headlineInsight}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Monthly Summary
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {summary.monthlySummary}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Top Spend Driver
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {summary.topCategoryObservation}
                </p>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Recommended Monthly Target
                </span>
                <span className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatINR(summary.recommendedMonthlyTargetInr)}
                </span>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Actionable Saving Opportunities
                </p>
                {summary.opportunities.map((opp) => (
                  <div
                    key={opp.title}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {opp.title}
                      </p>
                      <span className="text-xs font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                        +{formatINR(opp.potentialMonthlySavingsInr)}/mo
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {opp.category} · {opp.detail}
                    </p>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                {summary.safetyNote}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Current Ledger Snapshot
                </p>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Top spend category</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {topCategory ? `${topCategory.category} (${formatINR(topCategory.spentInr)})` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Monthly auto-saved</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatINR(metrics.monthlySavedInr)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Click &ldquo;Generate Brief&rdquo; to request a personalized Gemini breakdown with
                concrete Rupee saving targets based on your logged spends.
              </p>
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <p>
            PennyUp AI analyses only the simulated transactions stored in this workspace. It has no
            access to live bank accounts, UPI credentials, or payment rails.
          </p>
        </div>
      </div>

      {/* Right Column: Conversational Financial Coach */}
      <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col min-h-[540px] max-h-[720px]">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Ask PennyUp AI
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Grounded in your Rupee spends, round-ups, and active goals
              </p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setChatError('');
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Clear Chat
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-start max-w-lg mx-auto py-8">
              <p className="text-base font-bold text-slate-900 dark:text-white mb-2">
                Ask a question about your spending or savings pace
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-5 leading-relaxed">
                Get specific Rupee figures, discretionary trend alerts, and realistic ways to
                reach your savings goals earlier.
              </p>
              <div className="grid grid-cols-1 gap-2 w-full">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="text-left px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <p>{msg.content}</p>
                    <p
                      className={`text-[10px] mt-1.5 ${
                        msg.role === 'user'
                          ? 'text-slate-300 dark:text-emerald-100'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {msg.role === 'user' ? 'You' : 'PennyUp AI'} · {msg.timestamp}
                    </p>
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div className="flex justify-start">
                  <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                    <span>Analysing your Rupee transactions...</span>
                  </div>
                </div>
              )}

              {chatError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                  {chatError}
                </div>
              )}
              <div ref={chatEndRef} />
            </>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5"
        >
          <input
            type="text"
            maxLength={1500}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about food delivery spend, round-up targets, or goals..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={chatLoading || !input.trim()}
            aria-label="Send message"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
