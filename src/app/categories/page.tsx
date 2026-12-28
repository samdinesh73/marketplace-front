'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Dumbbell,
  Flame,
  Hammer,
  Headphones,
  Lamp,
  Laptop,
  LayoutGrid,
  MapPin,
  RefreshCw,
  Search,
  Shirt,
  Sparkles,
  Store,
  Tag,
  Utensils,
  Zap,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { Category } from '@/types';

interface CategoryVisual {
  bg: string;
  ring: string;
  iconColor: string;
  badgeBg: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  'todays-deals': {
    bg: 'bg-orange-50/80',
    ring: 'group-hover:border-orange-300',
    iconColor: 'text-orange-500',
    badgeBg: 'bg-white',
    icon: Zap,
  },
  'best-sellers': {
    bg: 'bg-amber-50/80',
    ring: 'group-hover:border-amber-300',
    iconColor: 'text-amber-500',
    badgeBg: 'bg-white',
    icon: Award,
  },
  'handmade-artisan': {
    bg: 'bg-yellow-50/80',
    ring: 'group-hover:border-yellow-300',
    iconColor: 'text-amber-600',
    badgeBg: 'bg-white',
    icon: Hammer,
  },
  electronics: {
    bg: 'bg-sky-50/80',
    ring: 'group-hover:border-sky-300',
    iconColor: 'text-sky-600',
    badgeBg: 'bg-white',
    icon: Laptop,
  },
  'fashion-apparel': {
    bg: 'bg-rose-50/80',
    ring: 'group-hover:border-rose-300',
    iconColor: 'text-rose-500',
    badgeBg: 'bg-white',
    icon: Shirt,
  },
  'home-living': {
    bg: 'bg-teal-50/80',
    ring: 'group-hover:border-teal-300',
    iconColor: 'text-teal-600',
    badgeBg: 'bg-white',
    icon: Lamp,
  },
  'health-beauty': {
    bg: 'bg-pink-50/80',
    ring: 'group-hover:border-pink-300',
    iconColor: 'text-pink-500',
    badgeBg: 'bg-white',
    icon: Sparkles,
  },
  'sports-outdoors': {
    bg: 'bg-emerald-50/80',
    ring: 'group-hover:border-emerald-300',
    iconColor: 'text-emerald-600',
    badgeBg: 'bg-white',
    icon: Dumbbell,
  },
  refurbished: {
    bg: 'bg-indigo-50/80',
    ring: 'group-hover:border-indigo-300',
    iconColor: 'text-indigo-500',
    badgeBg: 'bg-white',
    icon: RefreshCw,
  },
  'local-sellers': {
    bg: 'bg-cyan-50/80',
    ring: 'group-hover:border-cyan-300',
    iconColor: 'text-cyan-600',
    badgeBg: 'bg-white',
    icon: MapPin,
  },
  'new-arrivals': {
    bg: 'bg-violet-50/80',
    ring: 'group-hover:border-violet-300',
    iconColor: 'text-violet-600',
    badgeBg: 'bg-white',
    icon: Sparkles,
  },
  clearance: {
    bg: 'bg-red-50/80',
    ring: 'group-hover:border-red-300',
    iconColor: 'text-rose-600',
    badgeBg: 'bg-white',
    icon: Flame,
  },
  'audio-tech': {
    bg: 'bg-violet-50/80',
    ring: 'group-hover:border-violet-300',
    iconColor: 'text-violet-600',
    badgeBg: 'bg-white',
    icon: Headphones,
  },
  workspace: {
    bg: 'bg-slate-100/80',
    ring: 'group-hover:border-slate-300',
    iconColor: 'text-slate-700',
    badgeBg: 'bg-white',
    icon: Laptop,
  },
  'carry-leather': {
    bg: 'bg-amber-50/80',
    ring: 'group-hover:border-amber-300',
    iconColor: 'text-amber-700',
    badgeBg: 'bg-white',
    icon: Tag,
  },
  'kitchen-living': {
    bg: 'bg-orange-50/80',
    ring: 'group-hover:border-orange-300',
    iconColor: 'text-orange-500',
    badgeBg: 'bg-white',
    icon: Utensils,
  },
};

const FALLBACK_VISUALS: CategoryVisual[] = [
  { bg: 'bg-sky-50/80', ring: 'group-hover:border-sky-300', iconColor: 'text-sky-600', badgeBg: 'bg-white', icon: Tag },
  { bg: 'bg-amber-50/80', ring: 'group-hover:border-amber-300', iconColor: 'text-amber-600', badgeBg: 'bg-white', icon: Sparkles },
  { bg: 'bg-teal-50/80', ring: 'group-hover:border-teal-300', iconColor: 'text-teal-600', badgeBg: 'bg-white', icon: Store },
  { bg: 'bg-rose-50/80', ring: 'group-hover:border-rose-300', iconColor: 'text-rose-500', badgeBg: 'bg-white', icon: Flame },
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, search]);

  return (
    <div className="min-h-[80vh] bg-[#f8f9fb] pb-16">
      {/* Page Header */}
      <div className="bg-white border-b border-slate-100">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Shop by Category
                </h1>
                {!loading && (
                  <span className="rounded-full bg-orange-50 border border-orange-200/70 px-2.5 py-0.5 text-xs font-semibold text-orange-600">
                    {categories.length}
                  </span>
                )}
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none transition"
              />
            </div>
          </div>

          {/* Quick Shortcut Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1c2e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-500 transition whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              All Products
            </Link>
            <Link
              href="/shop?featured=true"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-600 transition whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Featured
            </Link>
            <Link
              href="/shop?category=todays-deals"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-600 transition whitespace-nowrap shrink-0"
            >
              <Zap className="h-3.5 w-3.5 text-orange-500" />
              Today&apos;s Deals
            </Link>
            <Link
              href="/shop?category=clearance"
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200/80 px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition whitespace-nowrap shrink-0"
            >
              <Flame className="h-3.5 w-3.5" />
              Clearance
            </Link>
          </div>
        </div>
      </div>

      {/* Category Visual Card Grid (No Descriptions) */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8 space-y-8">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="h-44 rounded-2xl border border-slate-100 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              No categories match &ldquo;{search}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setSearch('')}
              className="inline-flex rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              Show All Categories
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
            {filteredCategories.map((cat, idx) => {
              const visual =
                CATEGORY_VISUALS[cat.slug] ?? FALLBACK_VISUALS[idx % FALLBACK_VISUALS.length];
              const rawImg = cat.imageUrl?.trim() ?? '';
              const hasRealImage = rawImg.length > 0 && !rawImg.toLowerCase().endsWith('.svg');

              return (
                <Link
                  key={cat.id}
                  href={`/shop?category=${cat.slug}`}
                  className={`group relative flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 ${visual.ring}`}
                >
                  <div
                    className={`mb-3.5 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full ${visual.bg} overflow-hidden ring-4 ring-white shadow-sm group-hover:scale-105 transition-transform duration-200`}
                  >
                    <img
                      src={hasRealImage ? resolveImageUrl(rawImg) : '/images/placeholder.png'}
                      alt={cat.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/placeholder.png';
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <h2 className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors line-clamp-1">
                    {cat.name}
                  </h2>

                  <span className="mt-1.5 inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 group-hover:bg-orange-50 group-hover:text-orange-600 transition-colors">
                    {cat._count?.products ?? 0}{' '}
                    {(cat._count?.products ?? 0) === 1 ? 'item' : 'items'}
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Bottom Highlight Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/shop?category=clearance"
            className="group flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#fde8d7] to-[#fff5ec] border border-orange-200/70 p-5 hover:shadow-md transition"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white">
                <Flame className="h-5 w-5" />
              </span>
              <p className="text-sm sm:text-base font-bold text-slate-900">
                Clearance: Up to 60% Off
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-orange-600 shrink-0 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/stores"
            className="group flex items-center justify-between gap-4 rounded-2xl bg-[#0f1c2e] p-5 text-white hover:shadow-md transition"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-orange-400">
                <Store className="h-5 w-5" />
              </span>
              <p className="text-sm sm:text-base font-bold">Explore Verified Sellers</p>
            </div>
            <ArrowRight className="h-5 w-5 text-orange-400 shrink-0 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
}
