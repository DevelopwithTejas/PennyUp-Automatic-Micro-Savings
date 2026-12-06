import React from 'react';
import { Loader2 } from 'lucide-react';
import { PennyUpProvider, usePennyUp } from './context/PennyUpContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastStack } from './components/BrandMark';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { RoundUpSettingsView } from './components/RoundUpSettingsView';
import { GoalsView } from './components/GoalsView';
import { AiAssistantView } from './components/AiAssistantView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';

function PennyUpRouter() {
  const { route, authReady, isLoadingData, user } = usePennyUp();

  if (!authReady || isLoadingData) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
          <span>Loading PennyUp...</span>
        </div>
      </div>
    );
  }

  if (route === 'landing') {
    return <LandingPage />;
  }

  if (route === 'auth' || !user) {
    return <AuthPage />;
  }

  return (
    <AppShell>
      {route === 'dashboard' && <DashboardView />}
      {route === 'transactions' && <TransactionsView />}
      {route === 'roundup' && <RoundUpSettingsView />}
      {route === 'goals' && <GoalsView />}
      {route === 'assistant' && <AiAssistantView />}
      {route === 'analytics' && <AnalyticsView />}
      {route === 'settings' && <SettingsView />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PennyUpProvider>
        <PennyUpRouter />
        <ToastStack />
      </PennyUpProvider>
    </ErrorBoundary>
  );
}
