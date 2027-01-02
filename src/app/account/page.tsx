'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronRight, Copy, User as UserIcon, X } from 'lucide-react';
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
    <div className="mx-auto max-w-2xl bg-white min-h-screen border-x border-ink-100/70">
      {/* Top Page Title */}
      <div className="px-4 py-3.5 border-b border-ink-100 bg-white">
        <h1 className="text-base font-medium text-ink-900">My Account</h1>
      </div>

      {/* Top Profile / Sign In Strip */}
      <div className="bg-[#f1f3f5] px-5 py-7 flex items-center gap-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#0f1113] text-white">
          {authLoading ? (
            <UserIcon className="h-8 w-8 stroke-[1.5]" />
          ) : user ? (
            <span className="text-xl font-semibold tracking-wider">{initials}</span>
          ) : (
            <UserIcon className="h-8 w-8 stroke-[1.5]" />
          )}
        </div>

        {user ? (
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-base font-semibold text-ink-900 truncate">{user.name}</p>
                {user.role === 'ADMIN' && (
                  <span className="bg-brand-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-500 truncate">{user.email}</p>
              {user.emailVerified === false && (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                    Unverified
                  </span>
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resendingVerify}
                    className="text-[11px] font-semibold text-brand-600 hover:underline disabled:opacity-50"
                  >
                    {resendingVerify ? 'Sending...' : 'Send verification link'}
                  </button>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="bg-[#16191c] px-4 py-2 text-xs font-medium text-white hover:bg-brand-600 transition"
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={logout}
                className="border border-ink-300 bg-white px-4 py-2 text-xs font-medium text-ink-900 hover:bg-ink-100 transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <Link
            href="/login?redirect=/account"
            className="flex-1 bg-[#16191c] py-3.5 text-center text-sm font-medium text-white rounded-sm hover:bg-brand-600 transition"
          >
            Sign in / Join
          </Link>
        )}
      </div>

      {/* Authenticated Account Shortcuts */}
      {user && (
        <div className="divide-y divide-ink-100 border-b border-ink-100">
          <Link
            href="/orders"
            className="flex items-center justify-between px-4 py-4 hover:bg-brand-50 transition"
          >
            <div>
              <p className="text-sm text-ink-900">My Orders</p>
              <p className="text-xs text-ink-500">Track, view details, or cancel pending orders</p>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-500" />
          </Link>

          <Link
            href="/wishlist"
            className="flex items-center justify-between px-4 py-4 hover:bg-brand-50 transition"
          >
            <span className="text-sm text-ink-900">Saved Wishlist</span>
            <ChevronRight className="h-4 w-4 text-ink-500" />
          </Link>

          <button
            type="button"
            onClick={() => setPasswordModalOpen(true)}
            className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
          >
            <span className="text-sm text-ink-900">Change Password</span>
            <ChevronRight className="h-4 w-4 text-ink-500" />
          </button>

          {user.role === 'SELLER' && (
            <Link
              href="/seller"
              className="flex items-center justify-between px-4 py-4 bg-orange-50/70 hover:bg-orange-50 transition"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-sm font-semibold text-orange-700">Seller Dashboard</span>
                <span className="bg-orange-500 px-1.5 py-0.5 text-[10px] font-semibold text-white uppercase">
                  Store
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-orange-600" />
            </Link>
          )}

          {user.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="flex items-center justify-between px-4 py-4 bg-brand-50/60 hover:bg-brand-50 transition"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-sm font-semibold text-brand-600">Admin Control Panel</span>
                <span className="bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white uppercase">
                  Console
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-brand-600" />
            </Link>
          )}
        </div>
      )}

      {/* Main Support & Program Rows */}
      <div className="divide-y divide-ink-100 border-b border-ink-100">
        <button
          type="button"
          onClick={() => openInfoPage('customer-care')}
          className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
        >
          <span className="text-sm text-ink-900">Customer Care</span>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </button>

        <button
          type="button"
          onClick={() => openInfoPage('invite')}
          className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
        >
          <div>
            <p className="text-sm text-ink-900">Invite Friends &amp; Earn</p>
            <p className="text-xs text-ink-500 mt-0.5">
              Share code WELCOME10 for 10% off orders over {settings.currencySymbol}50
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </button>

        <Link
          href="/shop?featured=true"
          className="flex items-center justify-between px-4 py-4 hover:bg-brand-50 transition"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-sm text-ink-900">
              {settings.storeName.split(' ')[0].toUpperCase()} Rewards Edit
            </span>
            <span className="bg-rose-700 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              NEW
            </span>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </Link>
      </div>

      {/* Editorial Feature Banner (like reference mid-banner) */}
      <Link
        href="/shop?featured=true"
        className="block relative overflow-hidden bg-brand-600 text-white"
      >
        <div className="flex items-center justify-between px-6 py-8">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-accent">
              CURATED COLLECTION
            </p>
            <p className="text-xl sm:text-2xl font-bold tracking-[0.2em] uppercase">
              {settings.storeName}
            </p>
            <p className="text-xs text-brand-200">Explore featured hardware &amp; carry</p>
          </div>
          <img
            src="/images/products/tote-bag.svg"
            alt="Featured carry"
            className="h-24 w-24 object-cover border border-white/20 bg-white"
          />
        </div>
      </Link>

      {/* Notifications Row */}
      <div className="divide-y divide-ink-100 border-b border-ink-100">
        <button
          type="button"
          onClick={() => openInfoPage('notifications')}
          className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
        >
          <span className="text-sm text-ink-900">Notifications</span>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </button>
      </div>

      {/* Promo Strip Banner (matching Reference Screenshot 2 top card) */}
      <Link
        href="/shop"
        className="block bg-[#f5f3ee] border-b border-ink-100 px-6 py-6 hover:bg-[#efece4] transition"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-lg font-bold text-ink-900 leading-tight">
              Flat {settings.currencySymbol}25 Off Storewide
            </p>
            <p className="text-xs text-ink-500">
              Use code <span className="font-mono font-semibold text-brand-600">SAVE25</span> on
              orders above {settings.currencySymbol}150
            </p>
          </div>
          <span className="bg-brand-600 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-white shrink-0">
            Shop Now
          </span>
        </div>
      </Link>

      {/* Policy & Help Rows — Opens as Slide-In Page from Right */}
      <div className="divide-y divide-ink-100 border-b border-ink-100">
        {policyRows.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => openInfoPage(row.id)}
            className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
          >
            <span className="text-sm text-ink-900">{row.label}</span>
            <ChevronRight className="h-4 w-4 text-ink-500" />
          </button>
        ))}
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
