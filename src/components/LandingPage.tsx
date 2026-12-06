import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import type { RoundUpMultiple } from '../types';
import { ASSET_PATHS, formatINR } from '../utils/finance';
import { PennyUpLogoMark, ResilientImage } from './BrandMark';

const FAQ_ITEMS = [
  {
    q: 'How does automatic round-up saving work in Indian Rupees?',
    a: 'You choose a rounding rule—nearest ₹10, ₹50, or ₹100. When you spend ₹180 on coffee with a ₹50 rule, PennyUp calculates the next multiple (₹200) and sets aside the ₹20 difference. If a spend is already an exact multiple (like ₹500), ₹0 is rounded up.',
  },
  {
    q: 'Does PennyUp connect to my real bank account or UPI right now?',
    a: 'No. This release is an interactive simulated micro-savings workspace. We never ask for your UPI PIN, OTP, or banking passwords, and no real money leaves your bank. Our architecture is designed to support RBI-regulated Account Aggregator and NPCI-authorized payment flows with explicit user consent in future production stages.',
  },
  {
    q: 'Can I cap how much I save each day or month?',
    a: 'Yes. Inside Smart Round-Up Settings you can set strict daily and monthly Rupee caps, switch between ₹10, ₹50, and ₹100 multiples anytime, or pause round-ups with a single toggle. PennyUp never exceeds your configured limits.',
  },
  {
    q: 'How does the AI Financial Assistant analyse my habits?',
    a: 'Powered by Google Gemini, the assistant reviews your logged transactions, categories, and goal targets to highlight where you spend the most and suggest realistic savings adjustments—for example, trimming food delivery spend by 10% to reach a laptop goal faster.',
  },
  {
    q: 'Can I test the full platform without creating an account?',
    a: 'Yes. Select "Launch Instant Demo" to explore a pre-loaded Indian saver profile (Aarav Sharma) with Swiggy, Zomato, Starbucks, Amazon, and Uber transactions persisted locally, or sign in with Google to sync your own data to Cloud Firestore.',
  },
];

export function LandingPage() {
  const { setRoute, setAuthMode, loginDemoUser, theme, toggleTheme } = usePennyUp();
  const [calcMultiple, setCalcMultiple] = useState<RoundUpMultiple>(50);
  const [dailySpendsCount, setDailySpendsCount] = useState(3);
  const [avgTicketInr, setAvgTicketInr] = useState(340);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const calculatorProjection = useMemo(() => {
    // Expected average round-up per transaction is roughly half of the multiple,
    // plus a deterministic sample for the chosen ticket size.
    const sampleRemainder = avgTicketInr % calcMultiple;
    const sampleRoundUp = sampleRemainder === 0 ? Math.round(calcMultiple * 0.45) : calcMultiple - sampleRemainder;
    const avgPerTx = Math.max(4, Math.round((sampleRoundUp + calcMultiple * 0.45) / 2));
    const monthlyTx = dailySpendsCount * 30;
    const monthlySavings = avgPerTx * monthlyTx;
    const yearlySavings = monthlySavings * 12;
    const threeYearSavings = yearlySavings * 3;
    return {
      sampleRoundUp: sampleRemainder === 0 ? 0 : calcMultiple - sampleRemainder,
      sampleNextMultiple: sampleRemainder === 0 ? avgTicketInr : avgTicketInr + (calcMultiple - sampleRemainder),
      avgPerTx,
      monthlySavings,
      yearlySavings,
      threeYearSavings,
    };
  }, [calcMultiple, dailySpendsCount, avgTicketInr]);

  const handleStartSaving = () => {
    setAuthMode('signup');
    setRoute('auth');
  };

  const handleSignIn = () => {
    setAuthMode('login');
    setRoute('auth');
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <PennyUpLogoMark className="w-7 h-7" />
            <span>PennyUp</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#how-it-works"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#calculator"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Calculator
            </a>
            <a
              href="#features"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#faq"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <button
            type="button"
            onClick={handleStartSaving}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Saving
          </button>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-4">
                Built for India · Small spends. Bigger savings.
              </p>
              <h1
                className="font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
              >
                Save every time you order coffee, food, or a cab.
              </h1>
              <p className="text-base lg:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
                PennyUp rounds up your everyday Rupee expenses to the nearest ₹10, ₹50, or ₹100
                and directs the spare change toward your personal goals—with daily caps and
                Gemini-powered spending insights.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-8">
                <button
                  type="button"
                  onClick={handleStartSaving}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start Saving</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={loginDemoUser}
                  className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Launch Instant Demo
                </button>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="px-3 py-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign In
                </button>
              </div>

              <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Simulated savings prototype</span>
                <span aria-hidden="true">·</span>
                <span>No UPI PIN or bank credentials collected</span>
                <span aria-hidden="true">·</span>
                <span>Consent-first RBI AA ready architecture</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-full min-h-[340px]">
                <ResilientImage
                  src={ASSET_PATHS.heroCoffee}
                  alt="Indian specialty coffee and smartphone on minimalist stone table"
                  fallbackLabel="Everyday spends turned into automatic Rupee savings"
                  className="w-full h-full object-cover min-h-[340px]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-6 text-white">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-300 mb-1">
                        Starbucks Coffee · Rounded to nearest ₹50
                      </p>
                      <p className="text-lg font-semibold tabular-nums font-mono">
                        ₹180 spend → ₹200 rounded
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-emerald-300">Auto-Saved (Simulated)</p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
                        +₹20
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width Concrete Example Strip below Hero Split */}
          <div className="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Coffee at Starbucks</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                ₹180 → +₹20
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Nearest ₹50 round-up · ₹200 total
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Swiggy Dinner Order</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                ₹470 → +₹30
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Nearest ₹50 round-up · ₹500 total
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Uber Office Commute</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                ₹235 → +₹15
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Nearest ₹50 round-up · ₹250 total
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Exact Multiple Spend</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                ₹500 → ₹0
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Zero forced deduction on exact multiples
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6">
                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-3">
                  How PennyUp works
                </p>
                <h2
                  className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-8"
                  style={{ textWrap: 'balance' }}
                >
                  Consistent wealth habits without manual daily transfers.
                </h2>

                <div className="space-y-8">
                  <div className="pb-8 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                      01. Pick your Rupee rounding rule and safety caps
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Choose nearest ₹10 for gentle saving, ₹50 for steady weekly growth, or ₹100
                      for accelerated targets. Set daily and monthly caps so round-ups always stay
                      within your budget.
                    </p>
                  </div>

                  <div className="pb-8 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                      02. Log everyday spends and watch spare change accumulate
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Every Swiggy order, Starbucks coffee, or Flipkart checkout calculates the
                      exact difference to the next multiple and credits it to your simulated
                      savings ledger.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                      03. Allocate to goals with AI spending guidance
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Direct micro-savings toward a new laptop, emergency buffer, or holiday, while
                      PennyUp AI spots discretionary leaks and recommends realistic monthly targets.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[4/3]">
                  <ResilientImage
                    src={ASSET_PATHS.lifestyleWorkspace}
                    alt="Young Indian professional reviewing personal savings goals on laptop"
                    fallbackLabel="Plan goals with calm clarity"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Savings Calculator */}
        <section id="calculator" className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-2">
              Interactive micro-savings calculator
            </p>
            <h2
              className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-3"
              style={{ textWrap: 'balance' }}
            >
              See how much your spare Rupees grow in a year.
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Adjust your rounding multiple and typical daily transaction frequency to preview
              realistic monthly and annual savings.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 lg:p-10">
            <div className="lg:col-span-7 space-y-7">
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  Round-up multiple
                </label>
                <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  {([10, 50, 100] as RoundUpMultiple[]).map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setCalcMultiple(mult)}
                      className={`px-5 py-2 rounded-lg text-sm font-semibold font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        calcMultiple === mult
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-emerald-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Nearest ₹{mult}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="daily-spends-range"
                    className="text-sm font-semibold text-slate-900 dark:text-white"
                  >
                    Everyday transactions per day
                  </label>
                  <span className="text-sm font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {dailySpendsCount} / day ({dailySpendsCount * 30}/mo)
                  </span>
                </div>
                <input
                  id="daily-spends-range"
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={dailySpendsCount}
                  onChange={(e) => setDailySpendsCount(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                  <span>1/day</span>
                  <span>4/day</span>
                  <span>8/day</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="sample-spend-range"
                    className="text-sm font-semibold text-slate-900 dark:text-white"
                  >
                    Example spend preview
                  </label>
                  <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatINR(avgTicketInr)}
                  </span>
                </div>
                <input
                  id="sample-spend-range"
                  type="range"
                  min={45}
                  max={1995}
                  step={5}
                  value={avgTicketInr}
                  onChange={(e) => setAvgTicketInr(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 font-mono tabular-nums">
                  {formatINR(avgTicketInr)} spend → Rounded to{' '}
                  {formatINR(calculatorProjection.sampleNextMultiple)} →{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    +{formatINR(calculatorProjection.sampleRoundUp)} saved
                  </strong>
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 lg:border-l lg:border-slate-200 dark:lg:border-slate-800 lg:pl-8 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Estimated annual micro-savings
                </p>
                <p className="text-4xl lg:text-5xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 tracking-tight">
                  {formatINR(calculatorProjection.yearlySavings)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Avg {formatINR(calculatorProjection.avgPerTx)} saved per spend · Estimated projection
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-5 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Monthly pace</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {formatINR(calculatorProjection.monthlySavings)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">3-year discipline</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {formatINR(calculatorProjection.threeYearSavings)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartSaving}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Start With Nearest ₹{calcMultiple}
              </button>
            </div>
          </div>
        </section>

        {/* Benefits & Asymmetric Bento Features */}
        <section id="features" className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-2">
                Platform capabilities
              </p>
              <h2
                className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Designed around Indian spending habits and strict budget control.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 p-8 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  01 · Smart Round-Up Engine
                </p>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Configurable ₹10, ₹50, and ₹100 tiers with hard daily &amp; monthly caps
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Exact-multiple purchases like ₹500 trigger ₹0 round-up. Pause automatic savings
                  anytime before big festive months, and inspect a live math preview before saving
                  any rule change.
                </p>
              </div>

              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  02 · Goal Tracking
                </p>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Save toward real milestones
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Track laptops, smartphones, emergency buffers, education, or travel with clear
                  remaining Rupee targets and completion dates.
                </p>
              </div>

              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  03 · Analytics &amp; CSV Export
                </p>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Category breakdowns &amp; reports
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Compare monthly spending against auto-savings across food delivery, shopping,
                  commutes, and bills—then export clean Rupee CSV statements.
                </p>
              </div>

              <div className="md:col-span-2 p-8 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  04 · Gemini Financial Assistant
                </p>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                  Plain-English Rupee insights grounded in your transaction history
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Ask where your money goes, uncover recurring Swiggy or Zomato spikes, and
                  generate structured monthly briefs with realistic Rupee saving targets—never
                  claiming access to live bank accounts.
                </p>
              </div>
            </div>

            {/* Financial Safety & Regulatory Transparency Block */}
            <div className="mt-10 p-6 lg:p-8 rounded-2xl bg-slate-900 dark:bg-slate-950 border border-slate-800 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start gap-4 max-w-3xl">
                <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold mb-1.5">
                    Transparent Simulated Prototype · Consent-First Indian Fintech Architecture
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    PennyUp currently simulates automatic round-up savings without touching real
                    bank accounts or UPI handles. We never collect UPI PINs, OTPs, or banking
                    passwords. Future live fund transfers will require explicit user consent and
                    authorized RBI Account Aggregator &amp; NPCI payment partnerships.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={loginDemoUser}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Demo Workspace
              </button>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="max-w-4xl mx-auto px-6 py-20">
          <div className="mb-10">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-2">
              Frequently asked questions
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Clear answers before you begin.
            </h2>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base font-semibold text-slate-900 dark:text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed pr-8">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-white">
              <PennyUpLogoMark className="w-6 h-6" />
              <span>PennyUp</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Small spends. Bigger savings. · Simulated micro-savings prototype for India.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white">
              How It Works
            </a>
            <a href="#calculator" className="hover:text-slate-900 dark:hover:text-white">
              Calculator
            </a>
            <button
              type="button"
              onClick={handleSignIn}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
