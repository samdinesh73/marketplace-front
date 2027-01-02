'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Star,
  Tag,
} from 'lucide-react';
import { resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Product } from '@/types';
import { ProductCard } from '@/components/ProductCard';

export interface PublicCouponItem {
  id: number;
  code: string;
  description?: string | null;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount: number;
  expiresAt?: string | null;
  sellerStoreName?: string | null;
  sellerStoreSlug?: string | null;
}

export interface ReviewHighlightItem {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  reviewerName: string;
  reviewerCity?: string | null;
  product: {
    id: number;
    name: string;
    slug: string;
    imageUrl: string;
  };
}

export function PromoCodesStrip({
  coupons,
  currencySymbol,
}: {
  coupons: PublicCouponItem[];
  currencySymbol: string;
}) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (coupons.length === 0) return null;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 space-y-5">
      <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <Tag className="h-5 w-5 text-[#0f1c2e] stroke-[1.6]" />
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Active Offers</h2>
        </div>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
        >
          Apply at Checkout <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.slice(0, 3).map((coupon) => {
          const isCopied = copiedCode === coupon.code;
          const headline =
            coupon.discountType === 'PERCENTAGE'
              ? `${coupon.discountValue}% off`
              : `${formatMoney(coupon.discountValue, currencySymbol)} off`;
          const scopeLabel = coupon.sellerStoreName
            ? `Valid at ${coupon.sellerStoreName}`
            : 'Marketplace-wide';

          return (
            <div
              key={coupon.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 hover:border-slate-300 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-lg font-bold tabular-nums text-slate-900">{headline}</p>
                <p className="text-xs text-slate-500 line-clamp-1">
                  {coupon.description ||
                    (coupon.minOrderAmount > 0
                      ? `Orders over ${formatMoney(coupon.minOrderAmount, currencySymbol)}`
                      : scopeLabel)}
                </p>
                <p className="text-[11px] text-slate-400 truncate">{scopeLabel}</p>
              </div>

              <button
                type="button"
                onClick={() => copyCode(coupon.code)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs font-semibold tracking-wider transition-colors ${
                  isCopied
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-dashed border-slate-300 bg-slate-50 text-slate-900 hover:border-slate-900 hover:bg-slate-900 hover:text-white'
                }`}
                aria-label={`Copy coupon code ${coupon.code}`}
              >
                {isCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {coupon.code}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function ShopByBudgetRow({ currencySymbol }: { currencySymbol: string }) {
  const tiers = [
    {
      label: `Under ${currencySymbol}50`,
      sub: 'Everyday essentials',
      href: '/shop?maxPrice=50',
    },
    {
      label: `Under ${currencySymbol}100`,
      sub: 'Thoughtful gifts & accessories',
      href: '/shop?maxPrice=100',
    },
    {
      label: `Under ${currencySymbol}200`,
      sub: 'Desk, carry & home upgrades',
      href: '/shop?maxPrice=200',
    },
    {
      label: `${currencySymbol}200+`,
      sub: 'Flagship gear & statement pieces',
      href: '/shop?minPrice=200',
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 space-y-5">
      <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Shop by Budget</h2>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
        >
          Browse All <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl overflow-hidden bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {tiers.map((tier, idx) => (
          <Link
            key={tier.href}
            href={tier.href}
            className={`group flex flex-col justify-between p-5 sm:p-6 hover:bg-slate-50 transition-colors ${
              idx % 2 === 1 ? 'border-l lg:border-l-0 border-slate-200' : ''
            }`}
          >
            <div className="space-y-1">
              <p className="text-xl sm:text-2xl font-bold tabular-nums tracking-tight text-slate-900 group-hover:text-orange-600 transition-colors">
                {tier.label}
              </p>
              <p className="text-xs text-slate-500">{tier.sub}</p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 group-hover:text-orange-600 transition-colors">
              Explore <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function BestSellersRow({ products }: { products: Product[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateButtons = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateButtons();
    const onResize = () => updateButtons();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [products.length]);

  if (products.length === 0) return null;

  const scrollByDir = (dir: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir === 'left' ? -Math.round(el.clientWidth * 0.8) : Math.round(el.clientWidth * 0.8),
      behavior: 'smooth',
    });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Best Sellers</h2>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollByDir('left')}
              disabled={!canLeft}
              aria-label="Scroll best sellers left"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-35 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByDir('right')}
              disabled={!canRight}
              aria-label="Scroll best sellers right"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-35 disabled:cursor-not-allowed transition"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Link
            href="/shop?category=best-sellers"
            className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={updateButtons}
        className="flex overflow-x-auto scroll-smooth no-scrollbar gap-4 pb-2"
      >
        {products.map((product) => (
          <div key={product.id} className="w-56 sm:w-64 lg:w-[272px] shrink-0">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function CustomerReviewsStrip({ reviews }: { reviews: ReviewHighlightItem[] }) {
  if (reviews.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 pb-14 sm:px-6 lg:px-8 space-y-5">
      <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">What Shoppers Say</h2>
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
        >
          Shop Top Rated <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {reviews.map((review) => (
          <article
            key={review.id}
            className="flex flex-col justify-between gap-5 rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-3.5 w-3.5 ${
                      star <= review.rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <p className="text-sm leading-relaxed text-slate-700 line-clamp-3">
                &ldquo;{review.comment}&rdquo;
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {review.reviewerName}
                </p>
                {review.reviewerCity && (
                  <p className="text-[11px] text-slate-400 truncate">{review.reviewerCity}</p>
                )}
              </div>

              <Link
                href={`/products/${review.product.slug}`}
                className="flex items-center gap-2 shrink-0 group max-w-[55%]"
              >
                <span className="text-[11px] font-medium text-slate-500 group-hover:text-orange-600 truncate">
                  {review.product.name}
                </span>
                <img
                  src={resolveImageUrl(review.product.imageUrl)}
                  alt={review.product.name}
                  className="h-9 w-9 rounded-lg object-cover border border-slate-100 bg-slate-50 shrink-0"
                />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
