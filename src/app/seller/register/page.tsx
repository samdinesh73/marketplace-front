'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { SellerMultistepForm } from '@/components/ui/multistep-form';

export default function SellerRegisterPage() {
  const { settings } = useStore();

  return (
    <div className="min-h-screen bg-[#f7f7f8] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {settings.storeName}
          </Link>
          <p className="text-xs text-slate-500">
            Already a seller?{' '}
            <Link
              href="/login?redirect=/seller"
              className="font-semibold text-slate-900 hover:text-orange-600 transition"
            >
              Sign in
            </Link>
          </p>
        </div>

        <SellerMultistepForm />
      </div>
    </div>
  );
}
