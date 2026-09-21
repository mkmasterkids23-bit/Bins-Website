import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, ShieldCheck, UserCheck, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LoginPageProps {
  onSuccess: (role: 'admin' | 'employee') => void;
  onGoToIntake: () => void;
}

interface DemoAccount {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'employee';
  territory: string;
  password: string;
  badgeColor: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'quick-login-admin',
    name: 'Admin',
    email: 'admin@company.com',
    role: 'admin',
    territory: 'Full System Access',
    password: 'Admin@123',
    badgeColor: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  {
    id: 'quick-login-sarah',
    name: 'Sarah (Emp 1)',
    email: 'sarah@company.com',
    role: 'employee',
    territory: 'West Territory',
    password: 'Employee@123',
    badgeColor: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  {
    id: 'quick-login-emp2',
    name: 'Employee 2',
    email: 'emp2@company.com',
    role: 'employee',
    territory: 'East Territory',
    password: 'Employee@123',
    badgeColor: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  {
    id: 'quick-login-emp3',
    name: 'Employee 3',
    email: 'emp3@company.com',
    role: 'employee',
    territory: 'North & South Territory',
    password: 'Employee@123',
    badgeColor: 'border-purple-200 bg-purple-50 text-purple-800',
  },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onGoToIntake }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@company.com');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeQuickId, setActiveQuickId] = useState<string | null>(null);

  const performLogin = async (targetEmail: string, targetPass: string, quickId?: string) => {
    setError(null);
    if (!targetEmail || !targetPass) {
      setError('Please enter both company email and password');
      return;
    }

    setLoading(true);
    if (quickId) setActiveQuickId(quickId);

    try {
      const result = await login(targetEmail, targetPass);
      if (result.success) {
        const stored = localStorage.getItem('crm_user');
        const user = stored ? JSON.parse(stored) : null;
        onSuccess(user?.role || 'employee');
      } else {
        setError(result.error || 'Invalid email or password');
      }
    } catch (err) {
      setError('An error occurred during login. Please try again.');
    } finally {
      setLoading(false);
      setActiveQuickId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleQuickLogin = async (acc: DemoAccount) => {
    setEmail(acc.email);
    setPassword(acc.password);
    await performLogin(acc.email, acc.password, acc.id);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm shadow-xs">
              LT
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                LeadTrack CRM
              </span>
              <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                v2.0
              </span>
            </div>
          </div>

          <button
            onClick={onGoToIntake}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
            id="login-view-intake-link"
          >
            <span>← View Public Lead Intake Form</span>
          </button>
        </div>
      </header>

      {/* Main Login Box */}
      <div className="mx-auto my-8 w-full max-w-xl px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to CRM</h1>
            <p className="mt-1 text-xs text-slate-500">
              Select any pre-configured demo account below for instant 1-click sign in, or enter credentials manually.
            </p>
          </div>

          {/* Quick Demo Accounts Selection */}
          <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-950 uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                <span>1-Click Test Accounts (Admin & Employees)</span>
              </span>
              <span className="text-[11px] text-indigo-600 font-medium">Click to log in immediately</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const isLoggingThis = loading && activeQuickId === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    id={acc.id}
                    disabled={loading}
                    onClick={() => handleQuickLogin(acc)}
                    className={`group relative flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all hover:shadow-sm focus:outline-hidden disabled:opacity-60 ${
                      acc.role === 'admin'
                        ? 'border-amber-200 bg-white hover:border-amber-400 hover:bg-amber-50/40'
                        : 'border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/40'
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        acc.role === 'admin' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {acc.role === 'admin' ? (
                        <ShieldCheck className="h-4 w-4" />
                      ) : (
                        <UserCheck className="h-4 w-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-600">
                          {acc.name}
                        </p>
                        <span className={`rounded border px-1.5 py-0.2 text-[9px] font-semibold ${acc.badgeColor}`}>
                          {acc.role === 'admin' ? 'Admin' : 'Rep'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-600 truncate">{acc.email}</p>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                        <span className="truncate">{acc.territory}</span>
                        <span className="font-mono text-slate-400">Pass: {acc.password}</span>
                      </div>
                    </div>

                    {isLoggingThis && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/80 backdrop-blur-xs">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div
              id="login-error-message"
              className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 animate-in fade-in duration-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Manual Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4" id="login-form">
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Or Sign In Manually
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Company Email or Username
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  id="login-email-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@company.com, emp2@company.com, emp3..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <span className="text-[10px] text-slate-400">
                  Default: Admin@123 / Employee@123
                </span>
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  id="login-password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              id="login-submit-btn"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 px-4 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
            >
              {loading && !activeQuickId ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-400">
        LeadTrack Internal Sales Pipeline System &copy; 2026 &bull; Production Workspace
      </footer>
    </div>
  );
};
