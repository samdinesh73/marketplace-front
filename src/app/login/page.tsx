'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') ?? '/';
  const { login, notify } = useStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'ADMIN' && redirectTo === '/') {
        router.push('/admin');
      } else if (user.role === 'SELLER' && redirectTo === '/') {
        router.push('/seller');
      } else {
        router.push(redirectTo);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sign in failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-ink-100 bg-white p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-serif text-3xl text-ink-900">Welcome back</h1>
          <p className="text-sm text-ink-500">
            Sign in to your customer, seller, or marketplace admin account
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-ink-300">
          <div className="h-px flex-1 bg-ink-100" />
          <span>or</span>
          <div className="h-px flex-1 bg-ink-100" />
        </div>

        <GoogleSignInButton
          label="continue_with"
          onSuccess={(user) => {
            if (user.role === 'ADMIN' && redirectTo === '/') {
              router.push('/admin');
            } else if (user.role === 'SELLER' && redirectTo === '/') {
              router.push('/seller');
            } else {
              router.push(redirectTo);
            }
          }}
        />

        <div className="border-t border-ink-100 pt-4 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-300 text-center">
            Quick Demo Fill
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('admin@store.local');
                setPassword('Admin@123');
              }}
              className="btn-secondary py-2 text-xs"
            >
              Super Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('customer@store.local');
                setPassword('Customer@123');
              }}
              className="btn-secondary py-2 text-xs"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('seller1@store.local');
                setPassword('Seller@123');
              }}
              className="btn-secondary py-2 text-xs"
            >
              Seller: Klangwerk
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('seller2@store.local');
                setPassword('Seller@123');
              }}
              className="btn-secondary py-2 text-xs"
            >
              Seller: Atelier Nord
            </button>
          </div>
        </div>

        <div className="space-y-2 text-center text-sm text-ink-500">
          <p>
            New shopper?{' '}
            <Link href="/register" className="font-semibold text-ink-900 hover:underline">
              Create customer account
            </Link>
          </p>
          <p>
            Want to sell here?{' '}
            <Link href="/seller/register" className="font-semibold text-brand-600 hover:underline">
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
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-500">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
