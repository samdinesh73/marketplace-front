'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useStore } from '@/context/StoreContext';

export default function VerifyEmailPage() {
  const { refreshUser } = useStore();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') ?? '';

    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing from the link.');
      return;
    }

    let cancelled = false;
    apiRequest<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (cancelled) return;
        setStatus('success');
        setMessage(res.message || 'Your email has been verified!');
        await refreshUser().catch(() => {});
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(
          err instanceof Error ? err.message : 'Verification link is invalid or has expired.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [refreshUser]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-ink-100 bg-white p-8 shadow-sm text-center space-y-4">
        {status === 'loading' && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-brand-600" />
            <h1 className="font-serif text-3xl text-ink-900">Verifying email</h1>
            <p className="text-sm text-ink-500">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-3xl text-ink-900">Email verified!</h1>
            <p className="text-sm text-ink-500">{message}</p>
            <div className="pt-2 flex flex-col gap-2">
              <Link href="/account" className="btn-primary w-full py-3">
                Go to My Account
              </Link>
              <Link href="/" className="btn-secondary w-full py-2.5 text-xs">
                Continue Shopping
              </Link>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <XCircle className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-3xl text-ink-900">Verification failed</h1>
            <p className="text-sm text-ink-500">{message}</p>
            <div className="pt-2 flex flex-col gap-2">
              <Link href="/account" className="btn-primary w-full py-3">
                Request New Link in Account
              </Link>
              <Link href="/login" className="btn-secondary w-full py-2.5 text-xs">
                Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
