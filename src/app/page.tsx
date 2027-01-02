'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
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
import { Banner, Category, Product, SellerSummary } from '@/types';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';
import {
  BestSellersRow,
  CustomerReviewsStrip,
  PromoCodesStrip,
  PublicCouponItem,
  ReviewHighlightItem,
  ShopByBudgetRow,
} from '@/components/HomeSections';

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
  const [banners, setBanners] = useState<Banner[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [deals, setDeals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [latest, setLatest] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<PublicCouponItem[]>([]);
  const [reviewHighlights, setReviewHighlights] = useState<ReviewHighlightItem[]>([]);
  const [sellers, setSellers] = useState<SellerSummary[]>([]);
  const [sellerPreviews, setSellerPreviews] = useState<Record<string, Product[]>>({});
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 14 * 60 + 35);
  const catScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollCatsLeft, setCanScrollCatsLeft] = useState(false);
  const [canScrollCatsRight, setCanScrollCatsRight] = useState(false);

  const updateCatScrollButtons = () => {
    const el = catScrollRef.current;
    if (!el) return;
    setCanScrollCatsLeft(el.scrollLeft > 4);
    setCanScrollCatsRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = catScrollRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.round(el.clientWidth * 0.75));
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const defaultSlides: Banner[] = useMemo(
    () => [
      // {
      //   id: -1,
      //   badge: 'Trending Deals',
      //   title: 'Trending Deals — Top Products, Best Prices',
      //   subtitle: 'Shop more, save more with limited time offers across every category.',
      //   imageUrl: '/images/banners/banner1.webp',
      //   ctaLabel: 'Shop Trending Deals',
      //   ctaHref: '/shop?category=todays-deals',
      //   showTextOverlay: false,
      //   sortOrder: 0,
      //   isActive: true,
      // },
      // {
      //   id: -2,
      //   badge: 'Best Deals',
      //   title: 'Shop the Best Deals!',
      //   subtitle: 'Top picks across footwear, audio, smartwatches, cameras, beauty, and bags.',
      //   imageUrl: '/images/banners/banner2.webp',
      //   ctaLabel: 'Shop Now',
      //   ctaHref: '/shop?category=best-sellers',
      //   showTextOverlay: false,
      //   sortOrder: 1,
      //   isActive: true,
      // },
    ],
    []
  );

  const activeSlides = banners.length > 0 ? banners : defaultSlides;

  useEffect(() => {
    if (bannerPaused || activeSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % activeSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [bannerPaused, activeSlides.length]);

  useEffect(() => {
    if (slideIdx >= activeSlides.length) {
      setSlideIdx(0);
    }
  }, [activeSlides.length, slideIdx]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [
          bannerRes,
          catRes,
          dealsRes,
          featRes,
          bestRes,
          latestRes,
          sellerRes,
          couponRes,
          reviewsRes,
        ] = await Promise.all([
          apiRequest<{ banners: Banner[] }>('/banners').catch(() => ({ banners: [] })),
          apiRequest<{ categories: Category[] }>('/categories'),
          apiRequest<{ products: Product[] }>('/products?category=todays-deals&limit=4'),
          apiRequest<{ products: Product[] }>('/products?featured=true&limit=4'),
          apiRequest<{ products: Product[] }>('/products?category=best-sellers&limit=8').catch(
            () => ({ products: [] })
          ),
          apiRequest<{ products: Product[] }>('/products?limit=8'),
          apiRequest<{ sellers: SellerSummary[] }>('/sellers'),
          apiRequest<{ coupons: PublicCouponItem[] }>('/coupons/public').catch(() => ({
            coupons: [],
          })),
          apiRequest<{ reviews: ReviewHighlightItem[] }>('/products/reviews/highlights').catch(
            () => ({ reviews: [] })
          ),
        ]);

        setBanners(bannerRes.banners);
        setCategories(catRes.categories);
        setBestSellers(bestRes.products);
        setCoupons(couponRes.coupons);
        setReviewHighlights(reviewsRes.reviews);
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
    return categories.map((cat, idx) => {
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

  useEffect(() => {
    updateCatScrollButtons();
    const onResize = () => updateCatScrollButtons();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [categoryBubbles.length]);

  const brandName = settings.storeName || 'Veloce Marketplace';

  return (
    <div className="bg-white">
      {/* 1. Dynamic Hero Carousel Banner (Managed from Admin -> Banners) */}
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        <div
          className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm"
          onMouseEnter={() => setBannerPaused(true)}
          onMouseLeave={() => setBannerPaused(false)}
          onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchStartX === null || activeSlides.length <= 1) return;
            const delta = e.changedTouches[0].clientX - touchStartX;
            if (Math.abs(delta) > 45) {
              setSlideIdx((prev) =>
                delta < 0
                  ? (prev + 1) % activeSlides.length
                  : (prev - 1 + activeSlides.length) % activeSlides.length
              );
            }
            setTouchStartX(null);
          }}
        >
          <div
            className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translateX(-${slideIdx * 100}%)` }}
          >
            {activeSlides.map((slide) => {
              const hasCustomImage = Boolean(slide.imageUrl && slide.imageUrl.trim());
              if (hasCustomImage) {
                const desktopSrc = resolveImageUrl(slide.imageUrl);
                const mobileSrc = slide.mobileImageUrl
                  ? resolveImageUrl(slide.mobileImageUrl)
                  : desktopSrc;
                const slideInner = slide.showTextOverlay ? (
                  <div className="relative w-full aspect-[16/10] sm:aspect-[16/6] lg:aspect-[16/5.2] min-h-[260px] max-h-[480px] overflow-hidden">
                    <picture>
                      <source media="(max-width: 639px)" srcSet={mobileSrc} />
                      <img
                        src={desktopSrc}
                        alt={slide.title}
                        className="h-full w-full object-cover"
                      />
                    </picture>

                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/35 to-transparent" />
                    <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-12 lg:px-14 max-w-2xl space-y-3 sm:space-y-4">
                      {slide.badge && (
                        <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-orange-600">
                          <Sparkles className="h-3 w-3" />
                          {slide.badge}
                        </span>
                      )}
                      <h1 className="text-2xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white leading-[1.1]">
                        {slide.title}
                      </h1>
                      {slide.subtitle && (
                        <p className="text-xs sm:text-sm lg:text-base text-white/85 max-w-lg leading-relaxed line-clamp-2 sm:line-clamp-3">
                          {slide.subtitle}
                        </p>
                      )}
                      {(slide.ctaLabel || slide.secondaryCtaLabel) && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          {slide.ctaLabel && (
                            <Link
                              href={slide.ctaHref || '/shop'}
                              className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-orange-600 transition"
                            >
                              {slide.ctaLabel}
                            </Link>
                          )}
                          {slide.secondaryCtaLabel && (
                            <Link
                              href={slide.secondaryCtaHref || '/stores'}
                              className="inline-flex items-center justify-center rounded-lg border border-white/60 bg-white/15 backdrop-blur-sm px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 transition"
                            >
                              {slide.secondaryCtaLabel}
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative w-full aspect-[16/9] sm:aspect-[16/7.2] lg:aspect-[16/6.4] max-h-[480px] overflow-hidden bg-slate-50">
                    {/* Soft blurred backdrop so banners of any aspect ratio fill edge-to-edge without cropping text */}
                    <img
                      src={desktopSrc}
                      alt=""
                      aria-hidden="true"
                      className="hidden sm:block absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-45"
                    />
                    <picture className="relative z-10 block h-full w-full">
                      <source media="(max-width: 639px)" srcSet={mobileSrc} />
                      <img
                        src={desktopSrc}
                        alt={slide.title}
                        className="h-full w-full object-cover"
                      />
                    </picture>
                  </div>
                );

                return (
                  <div key={slide.id} className="w-full shrink-0">
                    {!slide.showTextOverlay && slide.ctaHref ? (
                      <Link href={slide.ctaHref} className="block w-full">
                        {slideInner}
                      </Link>
                    ) : (
                      slideInner
                    )}
                  </div>
                );
              }

              // Default built-in slide when no custom banners are uploaded yet
              return (
                <div
                  key={slide.id}
                  className="w-full shrink-0 bg-gradient-to-br from-[#fdecd8] via-[#fff5e9] to-[#f2ece1]"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:py-14">
                    <div className="lg:col-span-6 space-y-5 relative z-10">
                      {slide.badge && (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-sm border border-orange-200/70 px-3 py-1 text-[11px] font-semibold text-orange-700">
                          <Sparkles className="h-3.5 w-3.5" />
                          {slide.badge}
                        </div>
                      )}

                      <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight text-[#0f1c2e] leading-[1.12]">
                        {slide.title}
                      </h1>

                      {slide.subtitle && (
                        <p className="text-sm sm:text-base text-slate-600 max-w-lg leading-relaxed">
                          {slide.subtitle}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {slide.ctaLabel && (
                          <Link
                            href={slide.ctaHref || '/shop'}
                            className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 transition"
                          >
                            {slide.ctaLabel}
                          </Link>
                        )}
                        {slide.secondaryCtaLabel && (
                          <Link
                            href={slide.secondaryCtaHref || '/stores'}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:border-slate-400 hover:bg-slate-50 transition"
                          >
                            {slide.secondaryCtaLabel}
                          </Link>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-6 relative">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div className="relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4.3] overflow-hidden">
                          <img
                            src="/images/products/kettle.svg"
                            alt="Handcrafted Kettle"
                            className="h-full w-full object-cover rounded-xl"
                          />
                        </div>
                        <div className="relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4.3] overflow-hidden sm:mt-4">
                          <img
                            src="/images/products/keyboard.svg"
                            alt="Mechanical Keyboard"
                            className="h-full w-full object-cover rounded-xl"
                          />
                        </div>
                        <div className="hidden sm:block relative rounded-2xl bg-white p-2 shadow-sm border border-white/80 aspect-[4/4.3] overflow-hidden">
                          <img
                            src="/images/products/desk-lamp.svg"
                            alt="Studio Desk Lamp"
                            className="h-full w-full object-cover rounded-xl"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Prev / Next Arrows */}
          {activeSlides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setSlideIdx(
                    (prev) => (prev - 1 + activeSlides.length) % activeSlides.length
                  )
                }
                aria-label="Previous banner"
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-slate-900/40 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 hover:bg-slate-900/65 transition"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSlideIdx((prev) => (prev + 1) % activeSlides.length)
                }
                aria-label="Next banner"
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-slate-900/40 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 hover:bg-slate-900/65 transition"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              {/* Frosted Bottom-Left Pill Dots */}
              <div className="absolute left-4 bottom-4 z-20 flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-900/45 px-2.5 py-1.5 backdrop-blur-md shadow-[0_4px_12px_rgba(15,23,42,0.2)]">
                {activeSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Go to banner ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${idx === slideIdx
                      ? 'w-5 bg-white shadow-sm'
                      : 'w-1.5 bg-white/50 hover:bg-white/85'
                      }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 2. 4-Column Trust Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-0 lg:divide-x lg:divide-slate-200/80">
            <div className="flex items-center gap-3.5 lg:pr-6">
              <ShieldCheck className="h-6 w-6 shrink-0 text-[#0f1c2e] stroke-[1.5]" />
              <div>
                <p className="text-[13px] font-semibold text-slate-900">Buyer Protection</p>
                <p className="text-xs text-slate-500">Full refund on items not as described</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 lg:px-6">
              <Truck className="h-6 w-6 shrink-0 text-[#0f1c2e] stroke-[1.5]" />
              <div>
                <p className="text-[13px] font-semibold text-slate-900">Fast &amp; Tracked Shipping</p>
                <p className="text-xs text-slate-500">Real-time tracking from all vendors</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 lg:px-6">
              <Store className="h-6 w-6 shrink-0 text-[#0f1c2e] stroke-[1.5]" />
              <div>
                <p className="text-[13px] font-semibold text-slate-900">Independent Sellers</p>
                <p className="text-xs text-slate-500">Verified local and artisan stores</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 lg:pl-6">
              <Lock className="h-6 w-6 shrink-0 text-[#0f1c2e] stroke-[1.5]" />
              <div>
                <p className="text-[13px] font-semibold text-slate-900">Secure Checkout</p>
                <p className="text-xs text-slate-500">Encrypted 256-bit safe payments</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Shop by Category (Horizontal Scroll on Mobile & Desktop with Arrows) */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Shop by Category</h2>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollCategories('left')}
                disabled={!canScrollCatsLeft}
                aria-label="Scroll categories left"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-35 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCategories('right')}
                disabled={!canScrollCatsRight}
                aria-label="Scroll categories right"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-35 disabled:cursor-not-allowed transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="relative group/cats">
          {canScrollCatsLeft && (
            <button
              type="button"
              onClick={() => scrollCategories('left')}
              aria-label="Previous categories"
              className="hidden lg:flex absolute -left-3 top-11 z-10 h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-md hover:bg-white hover:scale-105 opacity-0 group-hover/cats:opacity-100 transition"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          {canScrollCatsRight && (
            <button
              type="button"
              onClick={() => scrollCategories('right')}
              aria-label="Next categories"
              className="hidden lg:flex absolute -right-3 top-11 z-10 h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-md hover:bg-white hover:scale-105 opacity-0 group-hover/cats:opacity-100 transition"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          <div
            ref={catScrollRef}
            onScroll={updateCatScrollButtons}
            className="flex overflow-x-auto scroll-smooth no-scrollbar gap-4 sm:gap-6 lg:gap-7 pb-2"
          >
            {categoryBubbles.length > 0
              ? categoryBubbles.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/shop?category=${cat.slug}`}
                    className="group flex flex-col items-center gap-2.5 text-center shrink-0 w-20 sm:w-24 lg:w-28"
                  >
                    <div
                      className={`flex h-20 w-20 sm:h-24 sm:w-24 lg:h-28 lg:w-28 items-center justify-center rounded-full ${cat.bg} border border-slate-100 shadow-sm overflow-hidden group-hover:scale-[1.04] group-hover:shadow-md transition-all duration-200`}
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
                    className="group flex flex-col items-center gap-2.5 text-center shrink-0 w-20 sm:w-24 lg:w-28"
                  >
                    <div
                      className={`flex h-20 w-20 sm:h-24 sm:w-24 lg:h-28 lg:w-28 items-center justify-center rounded-full ${cat.bg} border border-slate-100 shadow-sm overflow-hidden group-hover:scale-[1.04] group-hover:shadow-md transition-all duration-200`}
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
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
            No active flash deals right now.{' '}
            <Link href="/shop" className="font-semibold text-orange-600 hover:underline">
              Browse all products
            </Link>
            .
          </div>
        )}
      </section>

      {/* 4b. Active Marketplace Offers (Real DB Coupons) */}
      <PromoCodesStrip coupons={coupons} currencySymbol={settings.currencySymbol} />

      {/* 4c. Best Sellers Horizontal Carousel */}
      <BestSellersRow products={bestSellers} />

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

      {/* 5b. Shop by Budget */}
      <ShopByBudgetRow currencySymbol={settings.currencySymbol} />

      {/* 6. Fresh Arrivals */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 space-y-5">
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

      {/* 6b. Verified Shopper Reviews */}
      <CustomerReviewsStrip reviews={reviewHighlights} />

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
