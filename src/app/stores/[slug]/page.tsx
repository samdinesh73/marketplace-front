'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, BadgeCheck, Mail, MapPin, Package, Star } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { Product, SellerSummary } from '@/types';
import { ProductCard } from '@/components/ProductCard';

export default function SellerStorefrontPage() {
  const params = useParams<{ slug: string }>();
  const [seller, setSeller] = useState<SellerSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ seller: SellerSummary; products: Product[] }>(`/sellers/${params.slug}`)
      .then((res) => {
        setSeller(res.seller);
        setProducts(res.products);
      })
      .catch(() => {
        setSeller(null);
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, [params.slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 space-y-6">
        <div className="h-48 bg-brand-50 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-72 bg-brand-50 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!seller) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-4">
        <h1 className="font-serif text-3xl text-ink-900">Store not found</h1>
        <p className="text-sm text-ink-500">
          This seller store may have been paused or moved.
        </p>
        <Link href="/stores" className="btn-primary inline-flex">
          Browse All Stores
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f9] pb-16">
      {/* Banner Header */}
      <div className="bg-white border-b border-ink-100">
        <div className="relative h-44 sm:h-56 bg-brand-50 overflow-hidden">
          <img
            src={resolveImageUrl(seller.bannerUrl || seller.logoUrl || '/images/products/keyboard.svg')}
            alt={seller.storeName}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          <div className="absolute left-4 top-4 sm:left-8">
            <Link
              href="/stores"
              className="inline-flex items-center gap-1.5 bg-white/90 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-900 hover:bg-white transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> All Stores
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 relative z-10">
            <img
              src={resolveImageUrl(seller.logoUrl || '/images/products/headphones.svg')}
              alt={seller.storeName}
              className="-mt-12 h-24 w-24 rounded-2xl object-cover bg-white border-4 border-white shadow-md shrink-0"
            />
            <div className="flex-1 space-y-1.5 pt-2 sm:pt-4">
              <h1 className="font-serif text-3xl sm:text-4xl text-ink-900 flex items-center gap-2">
                {seller.storeName}
                {seller.isVerified && (
                  <BadgeCheck className="h-6 w-6 text-emerald-600 shrink-0" />
                )}
              </h1>
              <p className="text-sm text-ink-600 max-w-2xl">
                {seller.description || 'Independent seller store on our marketplace.'}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-ink-500">
                {(seller.city || seller.country) && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-brand-600" />
                    {[seller.city, seller.state, seller.country].filter(Boolean).join(', ')}
                  </span>
                )}
                {seller.supportEmail && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-brand-600" />
                    {seller.supportEmail}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Package className="h-3.5 w-3.5 text-brand-600" />
                  {products.length} product{products.length === 1 ? '' : 's'}
                </span>
                {(seller.reviewCount ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {seller.avgRating?.toFixed(1)} ({seller.reviewCount}{' '}
                    {seller.reviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Store Products */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 space-y-6">
        <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-ink-900">
          Products from {seller.storeName}
        </h2>
        {products.length === 0 ? (
          <div className="bg-white border border-ink-100 py-16 text-center text-sm text-ink-500">
            This store hasn&apos;t published any active products yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
