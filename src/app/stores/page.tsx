'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, MapPin, Package, Star, Store } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { SellerSummary } from '@/types';
import { useStore } from '@/context/StoreContext';

export default function StoresDirectoryPage() {
  const { settings } = useStore();
  const [sellers, setSellers] = useState<SellerSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ sellers: SellerSummary[] }>('/sellers')
      .then((res) => setSellers(res.sellers))
      .catch(() => setSellers([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink-100 pb-6">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-600">
            Independent Sellers
          </p>
          <h1 className="font-serif text-4xl text-ink-900">Marketplace Stores</h1>
          <p className="text-sm text-ink-500 max-w-xl">
            Discover verified independent sellers curated on {settings.storeName}. Each store
            manages its own catalog, pricing, coupons, and fulfillment.
          </p>
        </div>
        <Link href="/seller/register" className="btn-primary">
          <Store className="h-4 w-4" /> Open Your Store
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 border border-ink-100 bg-brand-50 animate-pulse" />
          ))}
        </div>
      ) : sellers.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <Store className="h-10 w-10 mx-auto text-ink-300" />
          <p className="text-sm text-ink-500">No approved seller stores yet.</p>
          <Link href="/seller/register" className="btn-primary inline-flex">
            Become the First Seller
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {sellers.map((s) => (
            <Link
              key={s.id}
              href={`/stores/${s.storeSlug}`}
              className="group flex flex-col border border-ink-100 bg-white hover:border-brand-600/60 hover:shadow-lg transition-all duration-300 overflow-hidden"
            >
              <div className="relative h-32 bg-brand-50 overflow-hidden">
                <img
                  src={resolveImageUrl(s.bannerUrl || s.logoUrl || '/images/products/keyboard.svg')}
                  alt={s.storeName}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3 -mt-10 relative z-10">
                    <img
                      src={resolveImageUrl(s.logoUrl || '/images/products/headphones.svg')}
                      alt={s.storeName}
                      className="h-14 w-14 rounded-xl object-cover bg-white border-2 border-white shadow-sm"
                    />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-ink-900 group-hover:text-brand-600 transition flex items-center gap-1.5">
                      {s.storeName}
                      {s.isVerified && <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" />}
                    </h2>
                    {(s.city || s.country) && (
                      <p className="text-xs text-ink-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3" />
                        {[s.city, s.country].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-ink-600 line-clamp-2">
                    {s.description || 'Curated independent seller on our marketplace.'}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-ink-100 pt-3 text-xs text-ink-600">
                  <span className="inline-flex items-center gap-1">
                    <Package className="h-3.5 w-3.5 text-brand-600" />
                    {s.productCount ?? 0} product{(s.productCount ?? 0) === 1 ? '' : 's'}
                  </span>
                  {(s.reviewCount ?? 0) > 0 ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {s.avgRating?.toFixed(1)} ({s.reviewCount})
                    </span>
                  ) : (
                    <span className="text-ink-400">New Store</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
