import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck, Moon, Sun } from 'lucide-react';
import { usePennyUp } from '../context/PennyUpContext';
import type { RoundUpMultiple } from '../types';
import { PennyUpLogoMark } from './BrandMark';

export function AuthPage() {
  const {
    authMode,
    setAuthMode,
    setRoute,
    user,
    loginWithGoogle,
    loginDemoUser,
    loginWithLocalEmail,
    signupWithLocalEmail,
    completeOnboarding,
    notify,
    theme,
    toggleTheme,
  } = usePennyUp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [city, setCity] = useState(user?.city || 'Bengaluru');
  const [phone, setPhone] = useState(user?.phone || '');
  const [monthlyIncome, setMonthlyIncome] = useState(String(user?.monthlyIncomeInr || 75000));
  const [roundUpMultiple, setRoundUpMultiple] = useState<RoundUpMultiple>(
    user?.roundUp.multiple || 50
  );
  const [formError, setFormError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setFormError('Password must be at least 4 characters.');
      return;
    }
    loginWithLocalEmail(email, password);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (displayName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Create a password with at least 6 characters.');
      return;
    }
    signupWithLocalEmail({ displayName, email, password });
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter the email associated with your PennyUp account.');
      return;
    }
    setResetSent(true);
    notify(
      'success',
      'Recovery instructions ready',
      `Simulated password reset link prepared for ${email.trim()}.`
    );
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (displayName.trim().length < 2) {
      setFormError('Please enter your display name.');
      return;
    }
    const parsedIncome = Number(monthlyIncome);
    if (!Number.isFinite(parsedIncome) || parsedIncome < 0) {
      setFormError('Monthly income must be a valid Rupee amount.');
      return;
    }
    setBusy(true);
    try {
      await completeOnboarding({
        displayName,
        city,
        phone,
        monthlyIncomeInr: parsedIncome,
        roundUpMultiple,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleClick = async () => {
    setBusy(true);
    setFormError('');
    try {
      await loginWithGoogle();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <div className="max-w-6xl w-full mx-auto px-6 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to PennyUp</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color mode"
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8">
          <div className="flex items-center gap-2.5 mb-6">
            <PennyUpLogoMark className="w-8 h-8" />
            <div>
              <p className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                PennyUp
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Small spends. Bigger savings.
              </p>
            </div>
          </div>

          {authMode === 'onboarding' ? (
            <form onSubmit={handleOnboardingSubmit} className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  Set up your savings profile
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Personalise your Indian Rupee rounding rule and location.
                </p>
              </div>

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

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
                  placeholder="e.g., Priya Nair"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Monthly Take-Home Income (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000000}
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Default Round-Up Rule
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([10, 50, 100] as RoundUpMultiple[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setRoundUpMultiple(m)}
                      className={`py-2.5 rounded-xl text-sm font-semibold font-mono tabular-nums border transition-colors cursor-pointer ${
                        roundUpMultiple === m
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      ₹{m}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Saving Profile...' : 'Enter Dashboard'}
              </button>
            </form>
          ) : (
            <>
              {/* Segmented Auth Mode Switcher */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setFormError('');
                    setResetSent(false);
                  }}
                  className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setFormError('');
                    setResetSent(false);
                  }}
                  className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    authMode === 'signup'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authMode === 'forgot' ? (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <div>
                    <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                      Reset password
                    </h1>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      Enter your email address to receive account recovery steps.
                    </p>
                  </div>

                  {formError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
                      {formError}
                    </p>
                  )}

                  {resetSent ? (
                    <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Recovery email simulated</p>
                        <p className="text-xs mt-1">
                          For Google accounts, reset through your Google Account settings. For local
                          demo accounts, you can sign in anytime with Instant Demo.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Email address
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors cursor-pointer"
                      >
                        Send Reset Link
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="w-full text-center text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </form>
              ) : (
                <>
                  {/* Primary Cloud & Instant Demo Buttons */}
                  <div className="space-y-2.5 mb-6">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGoogleClick}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {busy ? 'Connecting to Firebase...' : 'Continue with Google (Cloud Sync)'}
                    </button>
                    <button
                      type="button"
                      onClick={loginDemoUser}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-950 transition-colors cursor-pointer"
                    >
                      Launch Instant Demo (Aarav Sharma)
                    </button>
                  </div>

                  <div className="relative my-5">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-white dark:bg-slate-900 px-3 text-slate-500 dark:text-slate-400">
                        Or use local email workspace
                      </span>
                    </div>
                  </div>

                  <form
                    onSubmit={authMode === 'login' ? handleLoginSubmit : handleSignupSubmit}
                    className="space-y-4"
                  >
                    {formError && (
                      <p className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
                        {formError}
                      </p>
                    )}

                    {authMode === 'signup' && (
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
                          placeholder="e.g., Rohan Deshmukh"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aarav.sharma@pennyup.demo"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Password
                        </label>
                        {authMode === 'login' && (
                          <button
                            type="button"
                            onClick={() => setAuthMode('forgot')}
                            className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {authMode === 'login' ? 'Sign In with Email' : 'Create Local Account'}
                    </button>
                  </form>
                </>
              )}

              <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  Simulated savings prototype. Never enter UPI PINs, bank passwords, or card CVVs.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
