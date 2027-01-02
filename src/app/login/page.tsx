'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@store.local', password: 'Admin@123' },
  { label: 'Customer', email: 'customer@store.local', password: 'Customer@123' },
  { label: 'Klangwerk', email: 'seller1@store.local', password: 'Seller@123' },
  { label: 'Atelier Nord', email: 'seller2@store.local', password: 'Seller@123' },
];

const fieldClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f1c2e] focus:outline-none focus:ring-2 focus:ring-[#0f1c2e]/10 transition';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') ?? '/';
  const { login, settings } = useStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showDemos, setShowDemos] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigateAfterLogin = (role: string) => {
    if (role === 'ADMIN' && redirectTo === '/') {
      router.push('/admin');
    } else if (role === 'SELLER' && redirectTo === '/') {
      router.push('/seller');
    } else {
      router.push(redirectTo);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigateAfterLogin(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f7f7f8] px-4 py-12 sm:py-16 flex flex-col items-center">
      <div className="w-full max-w-[420px] space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-7 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in</h1>
            <p className="text-sm text-slate-500">
              Continue to {settings.storeName || 'Veloce Marketplace'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="you@example.com"
                className={fieldClass}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-orange-600 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  className={`${fieldClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 transition"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f1c2e] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <GoogleSignInButton
            label="continue_with"
            onSuccess={(user) => navigateAfterLogin(user.role)}
          />

          {/* Collapsible demo fill so live users see a clean login card */}
          <div className="border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowDemos((v) => !v)}
              aria-expanded={showDemos}
              className="flex w-full items-center justify-between text-xs font-medium text-slate-500 hover:text-slate-800 transition"
            >
              <span>Demo accounts</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  showDemos ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showDemos && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    onClick={() => {
                      setEmail(acct.email);
                      setPassword(acct.password);
                      setError('');
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-white transition truncate"
                  >
                    {acct.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="text-center space-y-1.5 text-sm text-slate-500">
          <p>
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-medium text-slate-900 hover:underline">
              Create account
            </Link>
          </p>
          <p className="text-xs">
            Want to sell here?{' '}
            <Link href="/seller/register" className="font-medium text-orange-600 hover:underline">
              Open a seller store
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={<div className="p-12 text-center text-sm text-slate-500">Loading...</div>}
    >
      <LoginForm />
    </Suspense>
  );
}
