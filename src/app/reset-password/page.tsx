'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, KeyRound, XCircle } from 'lucide-react';
import { apiRequest } from '@/lib/api';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [checkedUrl, setCheckedUrl] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get('token') ?? '');
    setCheckedUrl(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-ink-100 bg-white p-8 shadow-sm space-y-6">
        {!checkedUrl ? (
          <p className="text-center text-sm text-ink-500">Loading...</p>
        ) : done ? (
          <div className="text-center space-y-4 py-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-3xl text-ink-900">Password updated</h1>
            <p className="text-sm text-ink-500">
              Your password has been reset successfully. You can now sign in with your new
              password.
            </p>
            <Link href="/login" className="btn-primary w-full py-3 block text-center">
              Sign In
            </Link>
          </div>
        ) : !token ? (
          <div className="text-center space-y-4 py-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <XCircle className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-3xl text-ink-900">Invalid reset link</h1>
            <p className="text-sm text-ink-500">
              This password reset link is missing a token or looks incomplete.
            </p>
            <Link href="/forgot-password" className="btn-primary w-full py-3 block text-center">
              Request New Link
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <KeyRound className="h-5 w-5" />
              </div>
              <h1 className="font-serif text-3xl text-ink-900">Set new password</h1>
              <p className="text-sm text-ink-500">Choose a strong password for your account.</p>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? 'Updating password...' : 'Update Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
