'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  Flame,
  Globe,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { formatCartLineOptions, getCartLineKey } from '@/lib/variants';
import { Category, Product } from '@/types';

const SUBNAV_ITEMS = [
  { label: "Today's Deals", href: '/shop?category=todays-deals' },
  { label: 'Best Sellers', href: '/shop?category=best-sellers' },
  { label: 'Handmade & Artisan', href: '/shop?category=handmade-artisan' },
  { label: 'Electronics', href: '/shop?category=electronics' },
  { label: 'Fashion & Apparel', href: '/shop?category=fashion-apparel' },
  { label: 'Home & Living', href: '/shop?category=home-living' },
  { label: 'Health & Beauty', href: '/shop?category=health-beauty' },
  { label: 'Sports & Outdoors', href: '/shop?category=sports-outdoors' },
  { label: 'Refurbished', href: '/shop?category=refurbished' },
  { label: 'Local Sellers', href: '/stores' },
  { label: 'New Arrivals', href: '/shop?category=new-arrivals' },
];

export function Navbar() {
  const { user, cart, cartSubtotal, cartCount, wishlistIds, wishlistItems, settings, logout } =
    useStore();
  const pathname = usePathname();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedDept, setSelectedDept] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagExpanded, setBagExpanded] = useState(false);
  const [wishOpen, setWishOpen] = useState(false);
  const [wishExpanded, setWishExpanded] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const browseRef = useRef<HTMLDivElement>(null);
  const bagBoxRef = useRef<HTMLDivElement>(null);
  const wishBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(target) &&
        (!mobileSearchRef.current || !mobileSearchRef.current.contains(target))
      ) {
        setSearchFocused(false);
      }
      if (browseRef.current && !browseRef.current.contains(target)) {
        setBrowseOpen(false);
      }
      if (bagBoxRef.current && !bagBoxRef.current.contains(target)) {
        setBagOpen(false);
        setBagExpanded(false);
      }
      if (wishBoxRef.current && !wishBoxRef.current.contains(target)) {
        setWishOpen(false);
        setWishExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!mobileOpen && !mobileSearchOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = mobileSearchOpen
      ? setTimeout(() => mobileSearchInputRef.current?.focus(), 180)
      : null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      if (focusTimer) clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, mobileSearchOpen]);

  useEffect(() => {
    const q = searchTerm.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({ search: q, limit: '6' });
        if (selectedDept) qs.set('category', selectedDept);
        const res = await apiRequest<{ products: Product[] }>(`/products?${qs.toString()}`);
        if (!cancelled) setSearchResults(res.products);
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchTerm, selectedDept]);

  if (pathname.startsWith('/admin') || pathname.startsWith('/seller')) {
    return null;
  }

  const brandName = settings.storeName || 'Veloce';
  const shortBrand = brandName.split(' ')[0];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    const qs = new URLSearchParams();
    if (q) qs.set('search', q);
    if (selectedDept) qs.set('category', selectedDept);
    setSearchFocused(false);
    setMobileOpen(false);
    setMobileSearchOpen(false);
    router.push(qs.toString() ? `/shop?${qs.toString()}` : '/shop');
  };

  const renderSearchDropdown = (isMobile = false) => {
    const q = searchTerm.trim();
    if (!searchFocused || !q) return null;

    return (
      <div
        className={`${
          isMobile ? 'absolute left-4 right-4 top-full mt-2' : 'absolute left-0 right-0 top-full mt-1.5'
        } z-50 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden`}
      >
        {searching ? (
          <div className="px-4 py-4 text-xs text-slate-500">Searching products...</div>
        ) : searchResults.length === 0 ? (
          <div className="px-4 py-4 text-xs text-slate-500">
            No matching products found for &quot;{q}&quot;.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {searchResults.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.slug}`}
                onClick={() => {
                  setSearchFocused(false);
                  setMobileOpen(false);
                  setMobileSearchOpen(false);
                }}
                className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-orange-50/60 transition"
              >
                <img
                  src={resolveImageUrl(item.imageUrl)}
                  alt={item.name}
                  className="h-11 w-11 rounded-lg object-cover bg-slate-50 border border-slate-100 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 truncate">{item.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {item.seller?.storeName ?? item.brand ?? item.category?.name ?? 'Product'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-orange-600">
                    {formatMoney(item.price, settings.currencySymbol)}
                  </p>
                  {item.compareAtPrice && item.compareAtPrice > item.price && (
                    <p className="text-[10px] text-slate-400 line-through">
                      {formatMoney(item.compareAtPrice, settings.currencySymbol)}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setSearchFocused(false);
            setMobileOpen(false);
            setMobileSearchOpen(false);
            const qs = new URLSearchParams({ search: q });
            if (selectedDept) qs.set('category', selectedDept);
            router.push(`/shop?${qs.toString()}`);
          }}
          className="w-full border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-center text-xs font-semibold text-orange-600 hover:bg-orange-50 transition"
        >
          View all results for &quot;{q}&quot;
        </button>
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      {/* Top Dark Utility Bar */}
      <div className="bg-[#0f1c2e] text-slate-200">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 text-[11px]">
          <p className="truncate font-medium">
            Free shipping on orders over {settings.currencySymbol}
            {settings.freeShippingThreshold.toFixed(0)}
            <span className="hidden sm:inline text-slate-400"> · Free 30-day returns</span>
          </p>

          <div className="hidden md:flex items-center gap-4 shrink-0 text-slate-300">
            <Link href="/seller/register" className="hover:text-white transition">
              Sell on {shortBrand}
            </Link>
            <Link href="/stores" className="hover:text-white transition">
              Store Locator
            </Link>
            <Link href="/track-order" className="hover:text-white transition">
              Track Order
            </Link>
            <Link href="/shop" className="hover:text-white transition">
              Help &amp; Support
            </Link>
            <span className="inline-flex items-center gap-1 border-l border-white/15 pl-3 text-slate-200">
              <span>({settings.currencySymbol}) · EN</span>
              <Globe className="h-3 w-3 opacity-80" />
            </span>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="border-b border-slate-100">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 sm:gap-4 px-4 sm:px-6 lg:px-8">
          {/* Mobile Menu Toggle + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link href="/" className="flex items-center gap-2 shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 via-amber-500 to-teal-500 text-white font-extrabold text-sm shadow-sm">
                {shortBrand.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                {shortBrand}
              </span>
            </Link>
          </div>

          {/* Deliver To Chip (Desktop) */}
          <Link
            href={user ? '/account' : '/login'}
            className="hidden xl:flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 transition shrink-0"
          >
            <MapPin className="h-4 w-4 text-slate-600 shrink-0" />
            <div className="leading-tight">
              <p className="text-[10px] text-slate-500">Deliver to</p>
              <p className="text-xs font-semibold text-slate-900 truncate max-w-[120px]">
                {user?.city ? `${user.city}${user.postalCode ? ` ${user.postalCode}` : ''}` : 'Select location'}
              </p>
            </div>
          </Link>

          {/* Desktop Combined Department + Search Bar */}
          <div ref={searchBoxRef} className="hidden lg:block relative flex-1 max-w-2xl">
            <form
              onSubmit={handleSearch}
              className="flex h-10 w-full items-stretch rounded-lg border border-slate-200 bg-white focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/15 overflow-hidden transition"
            >
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                aria-label="Select department"
                className="border-r border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 focus:outline-none max-w-[140px] cursor-pointer"
              >
                <option value="">All Departments</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={searchTerm}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchFocused(false);
                }}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search for products, independent shops, artisans..."
                className="min-w-0 flex-1 bg-transparent px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              <button
                type="submit"
                aria-label="Search"
                className="flex w-11 shrink-0 items-center justify-center bg-orange-500 text-white hover:bg-orange-600 transition"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>
            {renderSearchDropdown(false)}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {user?.role === 'SELLER' ? (
              <Link
                href="/seller"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100 transition whitespace-nowrap"
              >
                <Store className="h-3.5 w-3.5" /> Seller Panel
              </Link>
            ) : user?.role === 'ADMIN' ? (
              <Link
                href="/admin"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition whitespace-nowrap"
              >
                Admin Panel
              </Link>
            ) : (
              <Link
                href="/seller/register"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-600 transition whitespace-nowrap"
              >
                <Store className="h-3.5 w-3.5" /> Become a Seller
              </Link>
            )}

            {/* Account */}
            {user ? (
              <div className="hidden sm:flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 transition">
                <Link href="/account" className="flex items-center gap-2">
                  <UserIcon className="h-5 w-5 text-slate-700" />
                  <div className="hidden md:block leading-tight">
                    <p className="text-[10px] text-slate-500">Account</p>
                    <p className="text-xs font-semibold text-slate-900 max-w-[90px] truncate">
                      {user.name.split(' ')[0]}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="hidden xl:inline-flex text-slate-400 hover:text-rose-600 transition"
                  title="Sign Out"
                  aria-label="Sign Out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 transition"
              >
                <UserIcon className="h-5 w-5 text-slate-700" />
                <div className="hidden md:block leading-tight">
                  <p className="text-[10px] text-slate-500">Account</p>
                  <p className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                    Sign In / Join
                  </p>
                </div>
              </Link>
            )}

            {/* Mobile Search Icon Button (next to Wishlist) */}
            <button
              type="button"
              onClick={() => {
                setWishOpen(false);
                setBagOpen(false);
                setMobileOpen(false);
                setSearchFocused(true);
                setMobileSearchOpen(true);
              }}
              className="lg:hidden flex items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-slate-50 hover:text-orange-600 transition"
              aria-label="Search products"
            >
              <Search className="h-5 w-5" />
            </button>

            {/* Wishlist */}
            <div
              ref={wishBoxRef}
              className="relative"
              onMouseEnter={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                  setWishOpen(true);
                }
              }}
              onMouseLeave={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                  setWishOpen(false);
                  setWishExpanded(false);
                }
              }}
            >
              <Link
                href="/wishlist"
                onClick={(e) => {
                  if (typeof window !== 'undefined' && window.innerWidth < 640) {
                    e.preventDefault();
                    setBagOpen(false);
                    setWishOpen((v) => !v);
                  } else {
                    setWishOpen(false);
                  }
                }}
                className="relative flex items-center gap-1.5 rounded-lg p-2 hover:bg-slate-50 transition"
                aria-label="Wishlist"
              >
                <Heart className="h-5 w-5 text-slate-700" />
                {wishlistIds.length > 0 && (
                  <span className="absolute left-5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">
                    {wishlistIds.length}
                  </span>
                )}
                <span className="hidden xl:block text-[11px] font-medium text-slate-600 ml-0.5">
                  Wishlist
                </span>
              </Link>

              {wishOpen && (
                <div className="fixed inset-x-3 top-[104px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:pt-2 z-50 sm:w-96">
                  <div className="rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        Wishlist ({wishlistIds.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setWishOpen(false)}
                        className="sm:hidden text-slate-500 hover:text-slate-900"
                        aria-label="Close wishlist"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {!user ? (
                      <div className="px-4 py-6 text-center space-y-2.5">
                        <p className="text-xs text-slate-500">Sign in to save items to your wishlist.</p>
                        <Link
                          href="/login?redirect=/wishlist"
                          onClick={() => setWishOpen(false)}
                          className="inline-flex rounded-lg bg-orange-500 px-5 py-2 text-xs font-semibold text-white hover:bg-orange-600 transition"
                        >
                          Sign In
                        </Link>
                      </div>
                    ) : wishlistItems.length === 0 ? (
                      <div className="px-4 py-6 text-center space-y-2.5">
                        <p className="text-xs text-slate-500">No saved items yet.</p>
                        <Link
                          href="/shop"
                          onClick={() => setWishOpen(false)}
                          className="inline-flex rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
                        >
                          Explore Shop
                        </Link>
                      </div>
                    ) : (
                      <>
                        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                          {(wishExpanded ? wishlistItems : wishlistItems.slice(0, 3)).map((item) => (
                            <Link
                              key={item.id}
                              href={`/products/${item.slug}`}
                              onClick={() => setWishOpen(false)}
                              className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition"
                            >
                              <img
                                src={resolveImageUrl(item.imageUrl)}
                                alt={item.name}
                                className="h-12 w-12 rounded-lg object-cover bg-slate-50 border border-slate-100 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-900 truncate">{item.name}</p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {item.seller?.storeName ?? item.brand ?? item.category?.name}
                                </p>
                              </div>
                              <span className="text-xs font-bold text-slate-900 shrink-0">
                                {formatMoney(item.price, settings.currencySymbol)}
                              </span>
                            </Link>
                          ))}
                        </div>
                        {wishlistItems.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setWishExpanded((v) => !v)}
                            className="w-full border-t border-slate-100 bg-slate-50 py-2 text-[11px] font-semibold text-orange-600 hover:bg-orange-50 transition"
                          >
                            {wishExpanded ? 'Show Less' : `Show More (+${wishlistItems.length - 3})`}
                          </button>
                        )}
                        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-3">
                          <Link
                            href="/wishlist"
                            onClick={() => setWishOpen(false)}
                            className="rounded-lg border border-slate-200 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
                          >
                            View Wishlist
                          </Link>
                          <Link
                            href="/shop"
                            onClick={() => setWishOpen(false)}
                            className="rounded-lg bg-orange-500 py-2 text-center text-xs font-semibold text-white hover:bg-orange-600 transition"
                          >
                            Shop More
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Cart */}
            <div
              ref={bagBoxRef}
              className="relative"
              onMouseEnter={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                  setBagOpen(true);
                }
              }}
              onMouseLeave={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                  setBagOpen(false);
                  setBagExpanded(false);
                }
              }}
            >
              <Link
                href="/cart"
                data-cart-target="true"
                onClick={(e) => {
                  if (typeof window !== 'undefined' && window.innerWidth < 640) {
                    e.preventDefault();
                    setWishOpen(false);
                    setBagOpen((v) => !v);
                  } else {
                    setBagOpen(false);
                  }
                }}
                className="relative flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50 transition"
                aria-label="Shopping Cart"
              >
                <span className="relative">
                  <ShoppingCart className="h-5 w-5 text-slate-800" />
                  {cartCount > 0 && (
                    <span className="absolute -right-2 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">
                      {cartCount}
                    </span>
                  )}
                </span>
                <div className="hidden md:block leading-tight text-left">
                  <p className="text-[10px] text-slate-500">Cart</p>
                  <p className="text-xs font-bold text-slate-900">
                    {formatMoney(cartSubtotal, settings.currencySymbol)}
                  </p>
                </div>
              </Link>

              {bagOpen && (
                <div className="fixed inset-x-3 top-[104px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:pt-2 z-50 sm:w-96">
                  <div className="rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        Shopping Cart ({cartCount})
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-900">
                          {formatMoney(cartSubtotal, settings.currencySymbol)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBagOpen(false)}
                          className="sm:hidden text-slate-500 hover:text-slate-900"
                          aria-label="Close cart"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {cart.length === 0 ? (
                      <div className="px-4 py-6 text-center space-y-2.5">
                        <p className="text-xs text-slate-500">Your cart is empty.</p>
                        <Link
                          href="/shop"
                          onClick={() => setBagOpen(false)}
                          className="inline-flex rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
                        >
                          Browse Products
                        </Link>
                      </div>
                    ) : (
                      <>
                        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                          {(bagExpanded ? cart : cart.slice(0, 3)).map((item) => {
                            const optionText = formatCartLineOptions(item, ' • ');
                            return (
                              <Link
                                key={`${item.productId}-${getCartLineKey(item)}`}
                                href={`/products/${item.product.slug}`}
                                onClick={() => setBagOpen(false)}
                                className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition"
                              >
                                <img
                                  src={resolveImageUrl(item.product.imageUrl)}
                                  alt={item.product.name}
                                  className="h-12 w-12 rounded-lg object-cover bg-slate-50 border border-slate-100 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-slate-900 truncate">
                                    {item.product.name}
                                  </p>
                                  {optionText && (
                                    <p className="text-[11px] text-orange-600 truncate">{optionText}</p>
                                  )}
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    Qty: <strong className="text-slate-900">{item.quantity}</strong>
                                  </p>
                                </div>
                                <span className="text-xs font-bold text-slate-900 shrink-0">
                                  {formatMoney(
                                    item.product.price * item.quantity,
                                    settings.currencySymbol
                                  )}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                        {cart.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setBagExpanded((v) => !v)}
                            className="w-full border-t border-slate-100 bg-slate-50 py-2 text-[11px] font-semibold text-orange-600 hover:bg-orange-50 transition"
                          >
                            {bagExpanded ? 'Show Less' : `Show More (+${cart.length - 3})`}
                          </button>
                        )}
                        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-3">
                          <Link
                            href="/cart"
                            onClick={() => setBagOpen(false)}
                            className="rounded-lg border border-slate-200 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
                          >
                            View Cart
                          </Link>
                          <Link
                            href="/checkout"
                            onClick={() => setBagOpen(false)}
                            className="rounded-lg bg-orange-500 py-2 text-center text-xs font-semibold text-white hover:bg-orange-600 transition"
                          >
                            Checkout
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Slide-Down Search Overlay (Top -> Bottom) */}
      <div
        className={`lg:hidden fixed inset-0 z-[60] transition-[visibility] duration-300 ${
          mobileSearchOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
        aria-hidden={!mobileSearchOpen}
      >
        {/* Backdrop */}
        <div
          onClick={() => {
            setMobileSearchOpen(false);
            setSearchFocused(false);
          }}
          className={`absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
            mobileSearchOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Sliding Search Bar Panel */}
        <div
          ref={mobileSearchRef}
          role="dialog"
          aria-modal="true"
          aria-label="Search Marketplace"
          className={`relative z-10 bg-white shadow-2xl border-b border-slate-200 px-4 py-3.5 transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
            mobileSearchOpen ? 'translate-y-0' : '-translate-y-full'
          }`}
        >
          <div className="flex items-center gap-2">
            <form
              onSubmit={handleSearch}
              className="flex h-10 min-w-0 flex-1 items-stretch rounded-lg border border-slate-200 bg-white focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/15 overflow-hidden transition"
            >
              <input
                ref={mobileSearchInputRef}
                type="text"
                value={searchTerm}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search products, shops, artisans..."
                className="min-w-0 flex-1 bg-transparent px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Search"
                className="flex w-11 shrink-0 items-center justify-center bg-orange-500 text-white hover:bg-orange-600 transition"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setSearchFocused(false);
              }}
              aria-label="Close Search"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {mobileSearchOpen && renderSearchDropdown(true)}
        </div>
      </div>

      {/* Category Sub-Nav Strip (Scrollable on Mobile) */}
      <div className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex h-11 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          {/* Browse Categories Dropdown */}
          <div ref={browseRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setBrowseOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200/80 transition whitespace-nowrap"
            >
              <Menu className="h-3.5 w-3.5 text-slate-600" />
              <span className="hidden sm:inline">Browse Categories</span>
              <span className="sm:hidden">Categories</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </button>

            {browseOpen && (
              <div className="absolute left-0 top-full mt-1.5 z-50 w-64 rounded-xl border border-slate-200 bg-white shadow-xl p-2">
                <Link
                  href="/categories"
                  onClick={() => setBrowseOpen(false)}
                  className="block rounded-lg px-3 py-2 text-xs font-bold text-orange-600 hover:bg-orange-50 transition"
                >
                  All Categories →
                </Link>
                <div className="my-1 border-t border-slate-100" />
                <div className="max-h-72 overflow-y-auto space-y-0.5">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/shop?category=${cat.slug}`}
                      onClick={() => setBrowseOpen(false)}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                    >
                      <span className="truncate">{cat.name}</span>
                      {cat._count?.products !== undefined && (
                        <span className="text-[10px] text-slate-400">{cat._count.products}</span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Horizontal Scrollable Links */}
          <nav
            aria-label="Marketplace Categories"
            className="flex-1 flex items-center gap-4 overflow-x-auto no-scrollbar text-xs font-medium text-slate-600"
          >
            {SUBNAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="whitespace-nowrap py-1 hover:text-orange-600 transition shrink-0"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Clearance Highlight */}
          <Link
            href="/shop?category=clearance"
            className="hidden md:inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 transition whitespace-nowrap shrink-0"
          >
            <Flame className="h-3.5 w-3.5" />
            Clearance: Up to 60% Off
          </Link>
        </div>
      </div>

      {/* Mobile Slide-Over Drawer (Left -> Right) */}
      <div
        className={`lg:hidden fixed inset-0 z-[60] transition-[visibility] duration-300 ${
          mobileOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
        aria-hidden={!mobileOpen}
      >
        {/* Backdrop */}
        <div
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Sliding Panel */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className={`absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-white shadow-2xl transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 via-amber-500 to-teal-500 text-white font-extrabold text-sm shadow-sm">
                {shortBrand.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                {shortBrand}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close Menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {/* Account Actions */}
            <div className="grid grid-cols-2 gap-2">
              {user ? (
                <>
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
                  >
                    My Account
                  </Link>
                  <Link
                    href="/orders"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
                  >
                    Track Orders
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-orange-500 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-orange-600 transition"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>

            {/* Quick Marketplace Links */}
            <div className="flex flex-col divide-y divide-slate-100 text-sm">
              <Link
                href="/stores"
                onClick={() => setMobileOpen(false)}
                className="py-2.5 font-medium text-slate-800 hover:text-orange-600 transition"
              >
                Explore Local Sellers
              </Link>
              <Link
                href="/shop?category=clearance"
                onClick={() => setMobileOpen(false)}
                className="py-2.5 font-semibold text-rose-600 flex items-center gap-1.5 hover:text-rose-700 transition"
              >
                <Flame className="h-4 w-4" /> Clearance: Up to 60% Off
              </Link>
              {user?.role === 'SELLER' ? (
                <Link
                  href="/seller"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 font-semibold text-orange-600 hover:text-orange-700 transition"
                >
                  Seller Dashboard
                </Link>
              ) : user?.role === 'ADMIN' ? (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 font-semibold text-slate-900 hover:text-orange-600 transition"
                >
                  Admin Panel
                </Link>
              ) : (
                <Link
                  href="/seller/register"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 font-semibold text-orange-600 hover:text-orange-700 transition"
                >
                  Become a Seller
                </Link>
              )}
              <Link
                href="/track-order"
                onClick={() => setMobileOpen(false)}
                className="py-2.5 text-slate-600 hover:text-slate-900 transition"
              >
                Track Order
              </Link>
            </div>

            {/* Categories Section */}
            {categories.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Shop by Category
                  </p>
                  <Link
                    href="/categories"
                    onClick={() => setMobileOpen(false)}
                    className="text-[11px] font-semibold text-orange-600"
                  >
                    View All
                  </Link>
                </div>
                <div className="flex flex-col space-y-0.5 text-sm">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/shop?category=${cat.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-50 hover:text-orange-600 transition"
                    >
                      <span className="truncate">{cat.name}</span>
                      {cat._count?.products !== undefined && (
                        <span className="text-[11px] text-slate-400">{cat._count.products}</span>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Drawer Footer */}
          {user && (
            <div className="border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50/70 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          )}
        </aside>
      </div>
    </header>
  );
}
