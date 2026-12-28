'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { SellerMultistepForm } from '@/components/ui/multistep-form';

export default function SellerRegisterPage() {
  const { settings } = useStore();

  return (
    <div className="min-h-screen bg-[#f6f6f2] px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-2xl space-y-2">
        <div className="flex items-center justify-between gap-4 px-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {settings.storeName}
          </Link>
          <Link
            href="/login?redirect=/seller"
            className="text-xs font-semibold text-orange-600 hover:underline"
          >
            Already a seller? Sign in
          </Link>
        </div>

        <SellerMultistepForm />
      </div>
    </div>
  );
}
