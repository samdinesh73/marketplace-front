'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Dumbbell,
  Flame,
  Hammer,
  Headphones,
  Lamp,
  Laptop,
  Lock,
  MapPin,
  Shirt,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Tag,
  Truck,
  Utensils,
  Zap,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { flyToCart } from '@/lib/flyToCart';
import { Category, Product, SellerSummary } from '@/types';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

interface CategoryBubble {
  label: string;
  slug: string;
  bg: string;
  iconColor: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DEFAULT_CATEGORY_BUBBLES: CategoryBubble[] = [
  { label: 'Electronics', slug: 'electronics', bg: 'bg-sky-50', iconColor: 'text-sky-600', icon: Laptop },
  { label: 'Fashion & Apparel', slug: 'fashion-apparel', bg: 'bg-rose-50', iconColor: 'text-rose-500', icon: Shirt },
  { label: 'Home & Living', slug: 'home-living', bg: 'bg-teal-50', iconColor: 'text-teal-600', icon: Lamp },
  { label: 'Handmade', slug: 'handmade-artisan', bg: 'bg-amber-50', iconColor: 'text-amber-600', icon: Hammer },
  { label: 'Health & Beauty', slug: 'health-beauty', bg: 'bg-pink-50', iconColor: 'text-pink-500', icon: Sparkles },
  { label: 'Sports & Outdoor', slug: 'sports-outdoors', bg: 'bg-emerald-50', iconColor: 'text-emerald-600', icon: Dumbbell },
  { label: 'Kitchen & Living', slug: 'kitchen-living', bg: 'bg-orange-50', iconColor: 'text-orange-500', icon: Utensils },
  { label: 'Audio & Tech', slug: 'audio-tech', bg: 'bg-violet-50', iconColor: 'text-violet-600', icon: Headphones },
];

const FALLBACK_DEALS_BADGES = ['Best Seller', 'Artisan Choice', 'Top Rated', 'Free Shipping'];

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function DealCard({
  product,
  badge,
}: {
  product: Product;
  badge: string;
}) {
  const { addToCart, settings } = useStore();
  const imgRef = useRef<HTMLDivElement>(null);

  const hasDiscount = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)
    : 0;

  const badgeClass =
    badge === 'Free Shipping'
      ? 'bg-sky-50 text-sky-700'
      : badge === 'Best Seller'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-orange-50 text-orange-700';

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (product.stock < 1) return;
    flyToCart(imgRef.current, product.imageUrl);
    void addToCart(product, 1);
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-3.5 hover:border-orange-300 hover:shadow-md transition-all">
      <div className="flex items-start gap-3">
        <Link
          href={`/products/${product.slug}`}
          className="block w-24 h-24 sm:w-28 sm:h-28 shrink-0 overflow-hidden rounded-xl bg-slate-50 border border-slate-100"
        >
          <div ref={imgRef} className="h-full w-full">
            <img
              src={resolveImageUrl(product.imageUrl)}
              alt={product.name}
              className="h-full w-full object-cover hover:scale-105 transition-transform duration-300"
            />
          </div>
        </Link>

        <div className="min-w-0 flex-1 space-y-1">
          <Link
            href={`/products/${product.slug}`}
            className="block text-sm font-semibold text-slate-900 leading-snug line-clamp-2 hover:text-orange-600 transition"
          >
            {product.name}
          </Link>

          <p className="text-[11px] text-slate-500 truncate">
            Sold by{' '}
            <span className="font-medium text-slate-700">
              {product.seller?.storeName ?? product.brand ?? settings.storeName}
            </span>
          </p>

          <div className="flex items-center gap-1 text-[11px]">
            <span className="font-semibold text-slate-800">
              {(product.avgRating && product.avgRating > 0 ? product.avgRating : 4.8).toFixed(1)}
            </span>
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            <span className="text-slate-400">({product.reviewCount || 42})</span>
          </div>

          <div className="flex flex-wrap items-baseline gap-1.5 pt-0.5">
            <span className="text-base font-bold text-orange-600">
              {formatMoney(product.price, settings.currencySymbol)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-xs text-slate-400 line-through">
                  {formatMoney(product.compareAtPrice!, settings.currencySymbol)}
                </span>
                <span className="text-[11px] font-bold text-emerald-600">
                  {discountPct}% OFF
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
        <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
          {badge}
        </span>

        <button
          type="button"
          onClick={handleAdd}
          disabled={product.stock === 0}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-800 hover:border-orange-500 hover:bg-orange-500 hover:text-white disabled:opacity-40 transition"
        >
          {product.stock === 0 ? 'Sold Out' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { settings } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [deals, setDeals] = useState<Product[]>([]);
  const [latest, setLatest] = useState<Product[]>([]);
  const [sellers, setSellers] = useState<SellerSummary[]>([]);
  const [sellerPreviews, setSellerPreviews] = useState<Record<string, Product[]>>({});
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 14 * 60 + 35);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [catRes, dealsRes, featRes, latestRes, sellerRes] = await Promise.all([
          apiRequest<{ categories: Category[] }>('/categories'),
          apiRequest<{ products: Product[] }>('/products?category=todays-deals&limit=4'),
          apiRequest<{ products: Product[] }>('/products?featured=true&limit=4'),
          apiRequest<{ products: Product[] }>('/products?limit=8'),
          apiRequest<{ sellers: SellerSummary[] }>('/sellers'),
        ]);

        setCategories(catRes.categories);
        setDeals(
          dealsRes.products.length >= 2
            ? dealsRes.products
            : featRes.products.length > 0
              ? featRes.products
              : latestRes.products.slice(0, 4)
        );
        setLatest(latestRes.products);
        setSellers(sellerRes.sellers);

        const topSellers = sellerRes.sellers.slice(0, 3);
        const previews: Record<string, Product[]> = {};
        await Promise.all(
          topSellers.map(async (s) => {
            try {
              const res = await apiRequest<{ products: Product[] }>(
                `/products?seller=${encodeURIComponent(s.storeSlug)}&limit=3`
              );
              previews[s.storeSlug] = res.products;
            } catch {
              previews[s.storeSlug] = [];
            }
          })
        );
        setSellerPreviews(previews);
      } catch {
        // Backend may not be running yet
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  const categoryBubbles = useMemo(() => {
    if (categories.length === 0) return [];
    const slugMap = new Map(DEFAULT_CATEGORY_BUBBLES.map((b) => [b.slug, b]));
    const fallbackPalette = ['bg-sky-50', 'bg-amber-50', 'bg-teal-50', 'bg-rose-50'];
    return categories.slice(0, 8).map((cat, idx) => {
      const preset = slugMap.get(cat.slug);
      const rawImg = cat.imageUrl?.trim() ?? '';
      const hasRealImage = rawImg.length > 0 && !rawImg.toLowerCase().endsWith('.svg');
      return {
        label: cat.name,
        slug: cat.slug,
        bg: preset?.bg ?? fallbackPalette[idx % fallbackPalette.length],
        imageSrc: hasRealImage ? resolveImageUrl(rawImg) : '/images/placeholder.png',
      };
    });
  }, [categories]);

  const brandName = settings.storeName || 'Veloce Marketplace';

  return (
    <div className="bg-white">
      {/* 1. Hero Banner Card */}
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#fdecd8] via-[#fff5e9] to-[#f2ece1] border border-orange-100/80">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:py-14">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-5 relative z-10">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-sm border border-orange-200/70 px-3 py-1 text-[11px] font-semibold text-orange-700">
                <Sparkles className="h-3.5 w-3.5" />
                Multi-Vendor Marketplace
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight text-[#0f1c2e] leading-[1.12]">
                Discover Extraordinary Goods From Verified Sellers
              </h1>

              <p className="text-sm sm:text-base text-slate-600 max-w-lg leading-relaxed">
                Handcrafted artisan pieces, top-brand electronics, fashion, home essentials &amp;
                more, sold directly by independent businesses.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/shop?category=best-sellers"
                  className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 transition"
                >
                  Shop Best Deals
                </Link>
                <Link
                  href="/stores"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:border-slate-400 hover:bg-slate-50 transition"
                >
                  Explore Local Shops
                </Link>
              </div>
            </div>

            {/* Right Visual Collage */}
            <div className="lg:col-span-6 relative">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {/* Tile 1 */}
                <div className="relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4.3] overflow-hidden">
                  <img
                    src="/images/products/kettle.svg"
                    alt="Handcrafted Kettle"
                    className="h-full w-full object-cover rounded-xl"
                  />
                  <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-2.5 py-1 shadow-sm text-[10px]">
                    <p className="text-slate-400 leading-none">Sold by</p>
                    <p className="font-bold text-slate-900 mt-0.5">Atelier Nord</p>
                  </div>
                </div>

                {/* Tile 2 */}
                <div className="relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4.3] overflow-hidden sm:mt-4">
                  <img
                    src="/images/products/keyboard.svg"
                    alt="Mechanical Keyboard"
                    className="h-full w-full object-cover rounded-xl"
                  />
                  <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-2.5 py-1 shadow-sm text-[10px]">
                    <p className="text-slate-400 leading-none">Sold by</p>
                    <p className="font-bold text-slate-900 mt-0.5">Klangwerk</p>
                  </div>
                </div>

                {/* Tile 3 */}
                <div className="hidden sm:block relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4.3] overflow-hidden">
                  <img
                    src="/images/products/desk-lamp.svg"
                    alt="Studio Desk Lamp"
                    className="h-full w-full object-cover rounded-xl"
                  />
                </div>

                {/* Tile 4 */}
                <div className="relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4] overflow-hidden">
                  <img
                    src="/images/products/headphones.svg"
                    alt="Studio ANC Headphones"
                    className="h-full w-full object-cover rounded-xl"
                  />
                </div>

                {/* Tile 5 */}
                <div className="relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4] overflow-hidden">
                  <img
                    src="/images/products/tote-bag.svg"
                    alt="Full-Grain Leather Tote"
                    className="h-full w-full object-cover rounded-xl"
                  />
                </div>

                {/* Tile 6 */}
                <div className="hidden sm:block relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4] overflow-hidden sm:-mt-4">
                  <img
                    src="/images/products/smartwatch.svg"
                    alt="Titanium Smartwatch"
                    className="h-full w-full object-cover rounded-xl"
                  />
                </div>
              </div>

              {/* Floating Trust Pills */}
              <div className="mt-4 lg:mt-0 lg:absolute lg:-left-6 lg:bottom-6 flex flex-wrap lg:flex-col gap-2 z-20">
                <div className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 shadow-md border border-slate-100">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-slate-800">
                    Buyer Protection Guaranteed
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 shadow-md border border-slate-100">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-500">
                    <Star className="h-4 w-4 fill-amber-400" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-slate-900">4.9/5</p>
                    <p className="text-[10px] text-slate-500">Vendor Rating</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Column Trust Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">Buyer Protection</p>
                <p className="text-[11px] text-slate-500">Full refund on items not as described</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
                <Truck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">Fast &amp; Tracked Shipping</p>
                <p className="text-[11px] text-slate-500">Real-time tracking from all vendors</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">Support Local &amp; Independent</p>
                <p className="text-[11px] text-slate-500">Verified independent seller stores</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">Secure Marketplace Checkout</p>
                <p className="text-[11px] text-slate-500">Encrypted 256-bit safe payments</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Shop by Category (Circular Category Images) */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8 space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Shop by Category</h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-4 pb-2 lg:grid lg:grid-cols-8 lg:gap-4 lg:overflow-visible">
          {categoryBubbles.length > 0
            ? categoryBubbles.map((cat) => (
              <Link
                key={cat.slug}
                href={`/shop?category=${cat.slug}`}
                className="group flex flex-col items-center gap-2.5 text-center shrink-0 w-20 sm:w-24 lg:w-auto"
              >
                <div
                  className={`flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full ${cat.bg} border border-slate-100 shadow-sm overflow-hidden group-hover:scale-105 group-hover:shadow-md transition-all duration-200`}
                >
                  <img
                    src={cat.imageSrc}
                    alt={cat.label}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/images/placeholder.png';
                    }}
                    className="h-full w-full object-cover"
                  />
                </div>
                <span className="text-[11px] sm:text-xs font-medium text-slate-700 group-hover:text-orange-600 line-clamp-2 leading-snug">
                  {cat.label}
                </span>
              </Link>
            ))
            : DEFAULT_CATEGORY_BUBBLES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/shop?category=${cat.slug}`}
                className="group flex flex-col items-center gap-2.5 text-center shrink-0 w-20 sm:w-24 lg:w-auto"
              >
                <div
                  className={`flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full ${cat.bg} border border-slate-100 shadow-sm overflow-hidden group-hover:scale-105 group-hover:shadow-md transition-all duration-200`}
                >
                  <img
                    src="/images/placeholder.png"
                    alt={cat.label}
                    className="h-full w-full object-cover"
                  />
                </div>
                <span className="text-[11px] sm:text-xs font-medium text-slate-700 group-hover:text-orange-600 line-clamp-2 leading-snug">
                  {cat.label}
                </span>
              </Link>
            ))}
        </div>
      </section>

      {/* 4. Deals of the Day (Live Countdown) */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Deals of the Day</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200/70 px-3 py-1 text-xs font-semibold text-orange-600">
              <Zap className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
              Ending soon:{' '}
              <span className="font-mono font-bold">
                {pad(hours)}h : {pad(minutes)}m : {pad(secs)}s
              </span>
            </span>
          </div>

          <Link
            href="/shop?category=todays-deals"
            className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
          >
            View All Deals <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : deals.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {deals.slice(0, 3).map((product, idx) => (
              <DealCard
                key={product.id}
                product={product}
                badge={FALLBACK_DEALS_BADGES[idx % FALLBACK_DEALS_BADGES.length]}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
            Import{' '}
            <code className="font-mono text-slate-900">database/seed_categories_products.sql</code>{' '}
            into <code className="font-mono text-slate-900">marketplace_db</code> to display deals
            and categories.
          </div>
        )}
      </section>

      {/* 5. Meet Our Featured Sellers */}
      {sellers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Meet Our Featured Sellers
            </h2>
            <Link
              href="/stores"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
            >
              All Stores <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sellers.slice(0, 3).map((seller) => {
              const thumbs = sellerPreviews[seller.storeSlug] ?? [];
              return (
                <div
                  key={seller.id}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 hover:border-orange-300 hover:shadow-md transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={resolveImageUrl(seller.logoUrl || '/images/products/headphones.svg')}
                      alt={seller.storeName}
                      className="h-12 w-12 rounded-full object-cover bg-slate-50 border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1 truncate">
                        <span className="truncate">{seller.storeName}</span>
                        {seller.isVerified && (
                          <BadgeCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                        )}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {seller.description || 'Verified independent seller'}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {seller.avgRating && seller.avgRating > 0
                            ? seller.avgRating.toFixed(1)
                            : '4.9'}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span>{seller.productCount ?? 0} products</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    {thumbs.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        {thumbs.slice(0, 3).map((t) => (
                          <Link
                            key={t.id}
                            href={`/products/${t.slug}`}
                            className="h-10 w-10 rounded-lg overflow-hidden border border-slate-100 bg-slate-50"
                          >
                            <img
                              src={resolveImageUrl(t.imageUrl)}
                              alt={t.name}
                              className="h-full w-full object-cover"
                            />
                          </Link>
                        ))}
                      </div>
                    )}
                    <Link
                      href={`/stores/${seller.storeSlug}`}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:border-orange-500 hover:text-orange-600 transition whitespace-nowrap"
                    >
                      Visit Store
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. Trending Marketplace Picks */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-14 sm:px-6 lg:px-8 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Fresh Arrivals</h2>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
            >
              View All Products <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {latest.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 7. Bottom Seller Recruitment CTA Banner */}
      <section className="border-t border-orange-200/60 bg-gradient-to-r from-[#fde7cb] via-[#fef1de] to-[#fde7cb]">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5 text-center sm:text-left">
            <p className="text-xs sm:text-sm font-medium text-slate-800">
              <strong className="font-bold text-slate-900">Have something to sell?</strong> Join{' '}
              {brandName} as a merchant today. Reach buyers everywhere with low{' '}
              {settings.defaultCommissionPercent ?? 10}% seller fees.
            </p>
            <Link
              href="/seller/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-600 transition whitespace-nowrap shrink-0"
            >
              Start Selling Today <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
