'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Copy,
  Gift,
  Headphones,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Pencil,
  ShieldCheck,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';

interface InfoRowItem {
  id: string;
  label: string;
  content: string;
}

interface InfoPageContent {
  id: string;
  title: string;
  subtitle?: string;
  body: string[];
  action?: { label: string; href: string };
  couponCode?: string;
}

export default function AccountPage() {
  const { user, authLoading, refreshUser, logout, settings, notify } = useStore();

  const [activeInfoId, setActiveInfoId] = useState<string | null>(null);
  const [renderedInfoId, setRenderedInfoId] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);

  const handleResendVerification = async () => {
    setResendingVerify(true);
    try {
      const res = await apiRequest<{ message: string }>('/auth/resend-verification', {
        method: 'POST',
      });
      notify(res.message);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send verification link', 'error');
    } finally {
      setResendingVerify(false);
    }
  };

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setPhone(user.phone ?? '');
      setAddress(user.address ?? '');
      setCity(user.city ?? '');
      setState(user.state ?? '');
      setPostalCode(user.postalCode ?? '');
      setCountry(user.country ?? '');
    }
  }, [user]);

  useEffect(() => {
    if (!editModalOpen && !passwordModalOpen && !activeInfoId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditModalOpen(false);
        setPasswordModalOpen(false);
        setActiveInfoId(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [editModalOpen, passwordModalOpen, activeInfoId]);

  const openInfoPage = (id: string) => {
    setRenderedInfoId(id);
    setActiveInfoId(id);
  };

  const closeInfoPage = () => {
    setActiveInfoId(null);
  };

  const copyCode = (code: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      notify(`Copied code ${code}`);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          phone: phone || null,
          address: address || null,
          city: city || null,
          state: state || null,
          postalCode: postalCode || null,
          country: country || null,
        }),
      });
      await refreshUser();
      notify('Profile updated');
      setEditModalOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await apiRequest('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      notify('Password updated');
      setPasswordModalOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update password', 'error');
    } finally {
      setSavingPass(false);
    }
  };

  const policyRows: InfoRowItem[] = [
    {
      id: 'how-to-return',
      label: 'How To Return',
      content:
        'Pending orders can be cancelled immediately from your Order Details page. Delivered items may be returned within 30 days by contacting support.',
    },
    {
      id: 'redeem-coupon',
      label: 'How Do I Redeem My Coupon?',
      content: `Enter active codes like WELCOME10 (10% off orders above ${settings.currencySymbol}50) or SAVE25 (${settings.currencySymbol}25 off orders above ${settings.currencySymbol}150) on the Checkout page before placing your order.`,
    },
    {
      id: 'terms',
      label: 'Terms & Conditions',
      content: `Orders placed on ${settings.storeName} are subject to stock availability and verification at checkout.`,
    },
    {
      id: 'promo-terms',
      label: 'Promotions Terms & Conditions',
      content:
        'Promotional codes apply once per order, cannot be combined with other codes, and require the minimum order threshold.',
    },
    {
      id: 'refunds',
      label: 'Returns & Refunds Policy',
      content:
        'Cancelled pre-paid orders are marked as Refunded immediately and inventory is automatically restocked.',
    },
    {
      id: 'privacy',
      label: 'We Respect Your Privacy',
      content:
        'Your account credentials, shipping addresses, and order history are stored securely in your private MySQL database.',
    },
    {
      id: 'fees',
      label: 'Fees & Payments',
      content: `We accept Card (Simulated), Cash on Delivery (COD), and Bank Transfer. Standard tax is ${settings.taxRatePercent}%.`,
    },
    {
      id: 'shipping',
      label: 'Delivery and Shipping Policy',
      content: `Flat shipping is ${settings.currencySymbol}${settings.flatShippingFee.toFixed(
        2
      )}, with complimentary free shipping on orders over ${settings.currencySymbol}${settings.freeShippingThreshold.toFixed(
        0
      )}.`,
    },
    {
      id: 'who-we-are',
      label: 'Who We Are',
      content: `${settings.storeName} — ${settings.storeTagline}.`,
    },
  ];

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <div className="min-h-screen bg-[#f7f7f8] pb-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Account
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {user
                ? 'Manage your profile, orders, and preferences.'
                : 'Sign in to track orders, save favorites, and check out faster.'}
            </p>
          </div>
          {user?.role === 'SELLER' && (
            <Link
              href="/seller"
              className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#0f1c2e] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition"
            >
              <Store className="h-3.5 w-3.5" />
              Seller dashboard
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#0f1c2e] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin console
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Profile Card */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0f1c2e] text-white">
                  {authLoading ? (
                    <UserIcon className="h-6 w-6 stroke-[1.5]" />
                  ) : user ? (
                    <span className="text-base font-semibold tracking-wide">{initials}</span>
                  ) : (
                    <UserIcon className="h-6 w-6 stroke-[1.5]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  {user ? (
                    <>
                      <p className="text-base font-semibold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        {user.emailVerified === false ? (
                          <>
                            <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                              Unverified
                            </span>
                            <span className="text-slate-300">·</span>
                            <button
                              type="button"
                              onClick={handleResendVerification}
                              disabled={resendingVerify}
                              className="font-medium text-orange-600 hover:underline disabled:opacity-50"
                            >
                              {resendingVerify ? 'Sending...' : 'Verify email'}
                            </button>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Verified
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-slate-900">Guest shopper</p>
                      <p className="text-xs text-slate-500">Sign in to access your account</p>
                    </>
                  )}
                </div>
              </div>

              {user ? (
                <>
                  {(user.address || user.city || user.phone) && (
                    <div className="border-t border-slate-100 pt-4 flex items-start gap-2.5 text-xs text-slate-600">
                      <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <div className="space-y-0.5 min-w-0">
                        {user.address && <p className="text-slate-800">{user.address}</p>}
                        {(user.city || user.state || user.postalCode) && (
                          <p>
                            {[user.city, user.state, user.postalCode].filter(Boolean).join(', ')}
                          </p>
                        )}
                        {user.phone && <p className="text-slate-500">{user.phone}</p>}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditModalOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0f1c2e] px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 transition"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit profile
                    </button>
                    <button
                      type="button"
                      onClick={logout}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  <Link
                    href="/login?redirect=/account"
                    className="rounded-lg bg-[#0f1c2e] py-2.5 text-center text-sm font-medium text-white hover:bg-slate-800 transition"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register?redirect=/account"
                    className="rounded-lg border border-slate-300 bg-white py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    Create account
                  </Link>
                </div>
              )}
            </div>

            {user?.role === 'SELLER' && (
              <Link
                href="/seller"
                className="flex lg:flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 hover:border-slate-400 transition"
              >
                <div className="flex items-center gap-3">
                  <Store className="h-4 w-4 text-slate-700 stroke-[1.6]" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">Seller dashboard</p>
                    <p className="text-xs text-slate-500">Products, orders &amp; payouts</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            )}

            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 hover:border-slate-400 transition"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 text-slate-700 stroke-[1.6]" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">Admin console</p>
                    <p className="text-xs text-slate-500">Sellers, orders &amp; settings</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            )}
          </aside>

          {/* Right Column: Shortcuts, Offers, Support & Policies */}
          <div className="lg:col-span-8 space-y-6">
            {user && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Link
                  href="/orders"
                  className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-400 transition space-y-2.5"
                >
                  <Package className="h-5 w-5 text-[#0f1c2e] stroke-[1.5]" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 group-hover:text-orange-600 transition">
                      Orders
                    </p>
                    <p className="text-xs text-slate-500">Track &amp; manage orders</p>
                  </div>
                </Link>

                <Link
                  href="/wishlist"
                  className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-400 transition space-y-2.5"
                >
                  <Heart className="h-5 w-5 text-[#0f1c2e] stroke-[1.5]" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 group-hover:text-orange-600 transition">
                      Wishlist
                    </p>
                    <p className="text-xs text-slate-500">Your saved items</p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(true)}
                  className="group rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-slate-400 transition space-y-2.5"
                >
                  <KeyRound className="h-5 w-5 text-[#0f1c2e] stroke-[1.5]" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 group-hover:text-orange-600 transition">
                      Password
                    </p>
                    <p className="text-xs text-slate-500">Update login security</p>
                  </div>
                </button>
              </div>
            )}

            {/* Offers & Promo Card */}
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-slate-900">
                  Flat {settings.currencySymbol}25 off storewide
                </p>
                <p className="text-xs text-slate-500">
                  On orders above {settings.currencySymbol}150
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText('SAVE25');
                    notify('Code SAVE25 copied');
                  } catch {
                    notify('Use code SAVE25 at checkout');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs font-semibold text-slate-900 hover:border-slate-900 hover:bg-slate-900 hover:text-white transition"
              >
                <Copy className="h-3.5 w-3.5" />
                SAVE25
              </button>
            </div>

            {/* Support & Preferences */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 bg-[#fafafb]">
                <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Support &amp; rewards
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                <button
                  type="button"
                  onClick={() => openInfoPage('customer-care')}
                  className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-slate-50 transition"
                >
                  <span className="inline-flex items-center gap-3 text-sm text-slate-900">
                    <Headphones className="h-4 w-4 text-slate-400 stroke-[1.6]" />
                    Customer care
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => openInfoPage('invite')}
                  className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-slate-50 transition"
                >
                  <span className="inline-flex items-center gap-3 text-left">
                    <Gift className="h-4 w-4 text-slate-400 stroke-[1.6] shrink-0" />
                    <span>
                      <span className="block text-sm text-slate-900">Invite friends</span>
                      <span className="block text-xs text-slate-500">
                        Share WELCOME10 for 10% off orders over {settings.currencySymbol}50
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => openInfoPage('notifications')}
                  className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-slate-50 transition"
                >
                  <span className="inline-flex items-center gap-3 text-sm text-slate-900">
                    <Bell className="h-4 w-4 text-slate-400 stroke-[1.6]" />
                    Notifications
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            </div>

            {/* Policy & Help Rows — Opens as Slide-In Page from Right */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 bg-[#fafafb]">
                <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Help &amp; policies
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {policyRows.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => openInfoPage(row.id)}
                    className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-slate-50 transition"
                  >
                    <span className="text-sm text-slate-800">{row.label}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Version Stamp */}
      <div className="py-7 text-center text-xs text-ink-300">
        Version 1.0.0 &nbsp; Build 2026
      </div>

      {/* Sub-Page Slide-In View (Right -> Left, Native App Style) */}
      {(() => {
        const infoPages: Record<string, InfoPageContent> = {
          'customer-care': {
            id: 'customer-care',
            title: 'Customer Care',
            subtitle: 'We are here to help with your orders & returns',
            body: [
              `Need assistance with an order, delivery status, or seller inquiry? Reach our support team directly at ${settings.supportEmail}.`,
              'You can also track live shipment progress or cancel pending orders immediately from your Orders page.',
            ],
            action: { label: 'Go to My Orders', href: '/orders' },
          },
          invite: {
            id: 'invite',
            title: 'Invite Friends & Earn',
            subtitle: `Give 10% off on orders above ${settings.currencySymbol}50`,
            body: [
              `Share the promo code WELCOME10 with friends and family. When they apply it at checkout on an order over ${settings.currencySymbol}50, they receive 10% off instantly.`,
              'Codes can be applied once per order and cannot be stacked with other promotions.',
            ],
            couponCode: 'WELCOME10',
            action: { label: 'Browse Marketplace', href: '/shop' },
          },
          notifications: {
            id: 'notifications',
            title: 'Notifications',
            subtitle: 'Latest offers & marketplace updates',
            body: [
              `Active Promo: Use SAVE25 at checkout for ${settings.currencySymbol}25 off orders over ${settings.currencySymbol}150.`,
              `Complimentary Shipping: Free standard shipping automatically applies on orders above ${settings.currencySymbol}${settings.freeShippingThreshold.toFixed(0)}.`,
              'Explore newly dropped products in New Arrivals and limited-time price cuts in Today’s Deals.',
            ],
            couponCode: 'SAVE25',
            action: { label: "Explore Today's Deals", href: '/shop?category=todays-deals' },
          },
          ...Object.fromEntries(
            policyRows.map((row) => [
              row.id,
              {
                id: row.id,
                title: row.label,
                subtitle: settings.storeName,
                body: [row.content],
                action: { label: 'Continue Shopping', href: '/shop' },
              },
            ])
          ),
        };

        const activePage = renderedInfoId ? infoPages[renderedInfoId] : null;
        const isOpen = Boolean(activeInfoId && activePage);

        return (
          <div
            className={`fixed inset-0 z-[60] flex justify-end transition-[visibility] duration-300 ${
              isOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
            }`}
            aria-hidden={!isOpen}
          >
            {/* Backdrop */}
            <div
              onClick={closeInfoPage}
              className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-300 ${
                isOpen ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Full-Page Sliding Panel (full screen on mobile, max-w-2xl on desktop) */}
            <div
              role="dialog"
              aria-modal="true"
              aria-label={activePage?.title ?? 'Details'}
              className={`relative z-10 flex h-full w-full sm:max-w-xl flex-col bg-white shadow-2xl transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                isOpen ? 'translate-x-0' : 'translate-x-full'
              }`}
            >
              {/* Native-style Top Bar */}
              <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 shrink-0 bg-white">
                <button
                  type="button"
                  onClick={closeInfoPage}
                  aria-label="Back"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 text-slate-800 transition"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900 truncate">
                    {activePage?.title}
                  </h2>
                  {activePage?.subtitle && (
                    <p className="text-[11px] text-slate-500 truncate">{activePage.subtitle}</p>
                  )}
                </div>
              </div>

              {/* Scrollable Page Content */}
              <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
                {activePage?.body.map((paragraph, i) => (
                  <p key={i} className="text-sm text-slate-700 leading-relaxed">
                    {paragraph}
                  </p>
                ))}

                {activePage?.couponCode && (
                  <div className="rounded-xl border border-dashed border-orange-300 bg-orange-50/70 p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
                        Promo Code
                      </p>
                      <p className="font-mono text-lg font-bold text-slate-900 mt-0.5">
                        {activePage.couponCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCode(activePage.couponCode!)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 transition"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </button>
                  </div>
                )}

                {activePage?.id === 'customer-care' && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Support Email
                    </p>
                    <p className="text-sm font-semibold text-slate-900">{settings.supportEmail}</p>
                  </div>
                )}
              </div>

              {/* Pinned Bottom Action */}
              {activePage?.action && (
                <div className="border-t border-slate-100 px-5 py-4 bg-white shrink-0">
                  <Link
                    href={activePage.action.href}
                    onClick={closeInfoPage}
                    className="btn-primary w-full rounded-lg py-3 text-center"
                  >
                    {activePage.action.label}
                  </Link>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Edit Profile Bottom Sheet (mobile) / Centered Modal (desktop) */}
      <div
        className={`fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 transition-[visibility] duration-300 ${
          editModalOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
        aria-hidden={!editModalOpen}
      >
        <div
          onClick={() => setEditModalOpen(false)}
          className={`absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] transition-opacity duration-300 ${
            editModalOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <form
          onSubmit={saveProfile}
          role="dialog"
          aria-modal="true"
          aria-label="Edit Profile"
          className={`relative z-10 w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl transform transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            editModalOpen
              ? 'translate-y-0 sm:scale-100 opacity-100'
              : 'translate-y-full sm:translate-y-4 sm:scale-95 opacity-0'
          }`}
        >
          {/* Mobile grab handle */}
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-slate-200" />
          </div>

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 shrink-0">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Edit Profile</h2>
              <p className="text-xs text-slate-500">Update your details &amp; default address</p>
            </div>
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              aria-label="Close Edit Profile"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  required
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Phone
                </label>
                <input
                  placeholder="Phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Street Address
                </label>
                <input
                  placeholder="Street Address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">City</label>
                <input
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  State
                </label>
                <input
                  placeholder="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Postal Code
                </label>
                <input
                  placeholder="Postal Code"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Country
                </label>
                <input
                  placeholder="Country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 border-t border-slate-100 px-5 py-4 bg-white rounded-b-2xl shrink-0">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              className="btn-secondary flex-1 rounded-lg py-2.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="btn-primary flex-1 rounded-lg py-2.5"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password Bottom Sheet (mobile) / Centered Modal (desktop) */}
      <div
        className={`fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 transition-[visibility] duration-300 ${
          passwordModalOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
        aria-hidden={!passwordModalOpen}
      >
        <div
          onClick={() => setPasswordModalOpen(false)}
          className={`absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] transition-opacity duration-300 ${
            passwordModalOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <form
          onSubmit={changePassword}
          role="dialog"
          aria-modal="true"
          aria-label="Change Password"
          className={`relative z-10 w-full sm:max-w-md flex flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl transform transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            passwordModalOpen
              ? 'translate-y-0 sm:scale-100 opacity-100'
              : 'translate-y-full sm:translate-y-4 sm:scale-95 opacity-0'
          }`}
        >
          <div className="flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-slate-200" />
          </div>

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Change Password</h2>
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              aria-label="Close Change Password"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-5 py-4 space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Current Password *
              </label>
              <input
                type="password"
                required
                placeholder="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-field rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                New Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Min 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 border-t border-slate-100 px-5 py-4 bg-white rounded-b-2xl">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="btn-secondary flex-1 rounded-lg py-2.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPass}
              className="btn-primary flex-1 rounded-lg py-2.5"
            >
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
