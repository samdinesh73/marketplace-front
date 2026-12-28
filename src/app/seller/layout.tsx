'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Store,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { resolveImageUrl } from '@/lib/api';

const navItems = [
  { href: '/seller', label: 'Overview', icon: LayoutDashboard },
  { href: '/seller/products', label: 'My Products', icon: Package },
  { href: '/seller/orders', label: 'My Orders', icon: ShoppingCart },
  { href: '/seller/settlements', label: 'Settlements', icon: Wallet },
  { href: '/seller/coupons', label: 'Store Coupons', icon: Tag },
  { href: '/seller/settings', label: 'Store Profile', icon: Settings },
];

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, authLoading, logout } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Allow public access to the seller registration page
  if (pathname === '/seller/register') {
    return <>{children}</>;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-ink-500">
        Verifying seller session...
      </div>
    );
  }

  if (!user || user.role !== 'SELLER' || !user.seller) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#f6f6f2]">
        <div className="max-w-md w-full rounded-3xl border border-ink-100 bg-white p-8 text-center space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-3xl text-ink-900">Seller Portal</h1>
          <p className="text-sm text-ink-500">
            Sign in with your seller credentials (e.g.{' '}
            <code className="font-mono text-ink-900">seller1@store.local</code>) or create a new
            seller store to access your dedicated dashboard.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/login?redirect=/seller" className="btn-primary">
              Seller Sign In
            </Link>
            <Link href="/seller/register" className="btn-secondary">
              Become a Seller
            </Link>
          </div>
          <div className="pt-2">
            <Link href="/" className="text-xs text-ink-500 hover:text-ink-900 hover:underline">
              Back to Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user.seller.status === 'PENDING') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#f6f6f2]">
        <div className="max-w-md w-full rounded-3xl border border-amber-200 bg-white p-8 text-center space-y-5 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-8 ring-amber-50/60">
            <Clock className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
              Pending Approval
            </span>
            <h1 className="text-2xl font-bold text-ink-900 pt-1">
              Application Under Review
            </h1>
            <p className="text-sm text-ink-600 leading-relaxed">
              Your seller application for <strong>{user.seller.storeName}</strong> was submitted and
              is awaiting approval from our marketplace admin team. We will update you soon.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link href="/" className="btn-secondary rounded-xl">
              Back to Marketplace
            </Link>
            <button
              onClick={() => logout().then(() => router.push('/'))}
              className="btn-primary rounded-xl"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user.seller.status === 'SUSPENDED') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#f6f6f2]">
        <div className="max-w-md w-full rounded-3xl border border-rose-200 bg-white p-8 text-center space-y-4 shadow-sm">
          <h1 className="font-serif text-3xl text-rose-900">Store Suspended</h1>
          <p className="text-sm text-ink-600">
            Your seller store <strong>{user.seller.storeName}</strong> is currently suspended by
            the marketplace administrator. Please contact support for assistance.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/" className="btn-secondary">
              Back to Marketplace
            </Link>
            <button onClick={() => logout().then(() => router.push('/'))} className="btn-primary">
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const seller = user.seller;
  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-[#f6f6f2]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 h-full w-64 shrink-0 bg-[#1c2b36] text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-5 border-b border-white/10">
          <Link href="/seller" className="flex items-center gap-2.5 min-w-0">
            {seller.logoUrl ? (
              <img
                src={resolveImageUrl(seller.logoUrl)}
                alt={seller.storeName}
                className="h-9 w-9 rounded-lg object-cover bg-white shrink-0"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-sm font-semibold text-white">
                {seller.storeName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-none truncate flex items-center gap-1">
                <span className="truncate">{seller.storeName}</span>
                {seller.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />}
              </p>
              <p className="text-[10px] uppercase tracking-widest text-white/60 mt-1">
                Seller Dashboard
              </p>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/70 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active =
              item.href === '/seller'
                ? pathname === '/seller'
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2">
          <div className="px-2 pb-1">
            <p className="text-xs font-medium text-white truncate">{user.name}</p>
            <p className="text-[11px] text-white/60 truncate">{user.email}</p>
            <p className="text-[10px] text-emerald-300 mt-1">
              Fee: {seller.commissionRate ?? 10}% per sale
            </p>
          </div>
          <Link
            href={`/stores/${seller.storeSlug}`}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View My Storefront
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Marketplace Home
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/15 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto">
        {seller.status === 'PENDING' && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 text-xs text-amber-900">
            Your store is awaiting administrator approval. You can prepare products now, and they
            will go live publicly once approved.
          </div>
        )}
        <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-ink-100 bg-white px-4 sm:px-8 flex items-center justify-between lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 text-sm font-medium text-ink-900"
          >
            <Menu className="h-5 w-5" /> Menu
          </button>
          <span className="font-serif text-xl text-ink-900 truncate">{seller.storeName}</span>
        </header>

        <div className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</div>
      </div>
    </div>
  );
}
