'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { formatCartLineOptions, getCartLineKey } from '@/lib/variants';
import { Order } from '@/types';

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpayResponse) => void | Promise<void>;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, authLoading, cart, cartSubtotal, settings, clearCart, notify } = useStore();

  const [shippingName, setShippingName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingPostal, setShippingPostal] = useState('');
  const [shippingCountry, setShippingCountry] = useState('India');
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD' | 'BANK_TRANSFER'>(
    'RAZORPAY'
  );
  const [notes, setNotes] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description?: string | null;
  } | null>(null);
  const [availableCoupons, setAvailableCoupons] = useState<
    {
      id: number;
      code: string;
      description?: string | null;
      discountType: 'PERCENTAGE' | 'FIXED';
      discountValue: number;
      minOrderAmount: number;
      expiresAt?: string | null;
      sellerId?: number | null;
      sellerStoreName?: string | null;
    }[]
  >([]);
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    total: number;
    paymentMethod: string;
  } | null>(null);

  useEffect(() => {
    if (!confirmedOrder) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const targetPath = `/orders/${confirmedOrder.orderNumber}`;
    router.prefetch(targetPath);
    const timer = window.setTimeout(() => {
      router.push(targetPath);
    }, 5900);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
    };
  }, [confirmedOrder, router]);

  useEffect(() => {
    loadRazorpayScript();
    apiRequest<{
      coupons: {
        id: number;
        code: string;
        description?: string | null;
        discountType: 'PERCENTAGE' | 'FIXED';
        discountValue: number;
        minOrderAmount: number;
        expiresAt?: string | null;
        sellerId?: number | null;
        sellerStoreName?: string | null;
      }[];
    }>('/coupons/public')
      .then((res) => setAvailableCoupons(res.coupons))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!couponModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCouponModalOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [couponModalOpen]);

  useEffect(() => {
    if (user) {
      setShippingName((v) => v || user.name || '');
      setShippingPhone((v) => v || user.phone || '');
      setShippingAddress((v) => v || user.address || '');
      setShippingCity((v) => v || user.city || '');
      setShippingState((v) => v || user.state || '');
      setShippingPostal((v) => v || user.postalCode || '');
      setShippingCountry((v) => v || user.country || 'India');
    }
  }, [user]);

  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingFee =
    discountedSubtotal >= settings.freeShippingThreshold ? 0 : settings.flatShippingFee;
  const taxAmount = Number(((discountedSubtotal * settings.taxRatePercent) / 100).toFixed(2));
  const total = Number((discountedSubtotal + shippingFee + taxAmount).toFixed(2));

  const applyCouponByCode = async (rawCode: string, closeModal = false) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;
    setValidatingCoupon(true);
    try {
      const res = await apiRequest<{
        coupon: { code: string; discountAmount: number; description?: string | null };
      }>('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: clean, subtotal: cartSubtotal }),
      });
      setCouponInput(res.coupon.code);
      setAppliedCoupon(res.coupon);
      if (closeModal) setCouponModalOpen(false);
      notify(`Coupon ${res.coupon.code} applied`);
    } catch (err) {
      setAppliedCoupon(null);
      notify(err instanceof Error ? err.message : 'Invalid coupon', 'error');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const applyCoupon = () => applyCouponByCode(couponInput);

  const getCouponEligibility = (c: (typeof availableCoupons)[number]) => {
    if (c.sellerId) {
      const sellerSubtotal = cart
        .filter((i) => i.product.sellerId === c.sellerId || i.product.seller?.id === c.sellerId)
        .reduce((sum, i) => sum + i.product.price * i.quantity, 0);
      if (sellerSubtotal <= 0) {
        return {
          eligible: false,
          reason: `Only for ${c.sellerStoreName ?? 'specific seller'} items`,
        };
      }
      if (sellerSubtotal < c.minOrderAmount) {
        return {
          eligible: false,
          reason: `Add ${formatMoney(c.minOrderAmount - sellerSubtotal, settings.currencySymbol)} more from ${c.sellerStoreName ?? 'this store'}`,
        };
      }
      return { eligible: true, reason: '' };
    }
    if (cartSubtotal < c.minOrderAmount) {
      return {
        eligible: false,
        reason: `Add ${formatMoney(c.minOrderAmount - cartSubtotal, settings.currencySymbol)} more to unlock`,
      };
    }
    return { eligible: true, reason: '' };
  };

  const handleRazorpayPayment = async () => {
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      notify('Unable to load Razorpay Checkout SDK. Check your internet connection.', 'error');
      setPlacingOrder(false);
      return;
    }

    const rzpInit = await apiRequest<{
      razorpayOrderId: string;
      amount: number;
      currency: string;
      keyId: string;
    }>('/payments/razorpay/order', {
      method: 'POST',
      body: JSON.stringify({
        couponCode: appliedCoupon?.code ?? null,
        shippingName,
        shippingPhone,
        shippingAddress,
        shippingCity,
        shippingState,
        shippingPostal,
        shippingCountry,
        notes: notes || null,
      }),
    });

    const key = rzpInit.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
    if (!key) {
      notify('Missing Razorpay public key configuration', 'error');
      setPlacingOrder(false);
      return;
    }

    const rzp = new window.Razorpay({
      key,
      amount: rzpInit.amount,
      currency: rzpInit.currency,
      name: settings.storeName,
      description: `Order payment (${cart.length} item${cart.length > 1 ? 's' : ''})`,
      order_id: rzpInit.razorpayOrderId,
      prefill: {
        name: shippingName,
        email: user?.email,
        contact: shippingPhone,
      },
      theme: {
        color: '#2c4152',
      },
      modal: {
        ondismiss: () => {
          setPlacingOrder(false);
          notify('Payment cancelled', 'error');
        },
      },
      handler: async (response) => {
        try {
          const verified = await apiRequest<{ order: Order }>('/payments/razorpay/verify', {
            method: 'POST',
            body: JSON.stringify({
              ...response,
              shippingName,
              shippingPhone,
              shippingAddress,
              shippingCity,
              shippingState,
              shippingPostal,
              shippingCountry,
              couponCode: appliedCoupon?.code ?? null,
              notes: notes || null,
            }),
          });
          setConfirmedOrder({
            orderNumber: verified.order.orderNumber,
            total: Number(verified.order.total),
            paymentMethod: 'RAZORPAY',
          });
          await clearCart();
        } catch (err) {
          notify(
            err instanceof Error ? err.message : 'Payment verification failed',
            'error'
          );
          setPlacingOrder(false);
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      setPlacingOrder(false);
      notify(resp?.error?.description || 'Razorpay payment failed', 'error');
    });

    rzp.open();
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlacingOrder(true);
    try {
      if (paymentMethod === 'RAZORPAY') {
        await handleRazorpayPayment();
        return;
      }

      const res = await apiRequest<{ order: Order }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          shippingState,
          shippingPostal,
          shippingCountry,
          paymentMethod,
          couponCode: appliedCoupon?.code ?? null,
          notes: notes || null,
        }),
      });
      setConfirmedOrder({
        orderNumber: res.order.orderNumber,
        total: Number(res.order.total),
        paymentMethod,
      });
      await clearCart();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to place order', 'error');
      setPlacingOrder(false);
    }
  };

  if (confirmedOrder) {
    const methodNote =
      confirmedOrder.paymentMethod === 'RAZORPAY'
        ? 'Payment verified via Razorpay'
        : confirmedOrder.paymentMethod === 'COD'
          ? 'Cash on Delivery confirmed'
          : 'Bank transfer order received';

    return (
      <div className="fixed inset-0 z-[120] flex items-center justify-center bg-white/95 backdrop-blur-md px-4">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm text-center space-y-6"
        >
          {/* Animated Checkmark with Subtle Ripple Ring */}
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
            <motion.span
              initial={{ scale: 0.65, opacity: 0.55 }}
              animate={{ scale: 1.45, opacity: 0 }}
              transition={{ duration: 1.2, ease: 'easeOut', repeat: 1 }}
              className="absolute inset-0 rounded-full border-2 border-emerald-500/40"
            />
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 280, damping: 20, delay: 0.05 }}
              className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-600 shadow-[0_14px_34px_rgba(5,150,105,0.28)]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-10 w-10 text-white"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M5 13l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
            </motion.div>
          </div>

          <div className="space-y-2">
            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.3 }}
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900"
            >
              Order placed!
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.42, duration: 0.3 }}
              className="text-sm text-slate-500"
            >
              {methodNote}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.48, duration: 0.3 }}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
          >
            <div className="text-left min-w-0">
              <p className="text-[11px] text-slate-500">Order number</p>
              <p className="font-mono font-semibold text-slate-900 truncate">
                {confirmedOrder.orderNumber}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[11px] text-slate-500">Total</p>
              <p className="font-semibold tabular-nums text-slate-900">
                {formatMoney(confirmedOrder.total, settings.currencySymbol)}
              </p>
            </div>
          </motion.div>

          <div className="space-y-3 pt-1">
            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 5.9, ease: 'linear' }}
                className="h-full w-full origin-left bg-[#0f1c2e]"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Opening your order confirmation...</span>
              <Link
                href={`/orders/${confirmedOrder.orderNumber}`}
                className="font-medium text-slate-900 hover:text-orange-600 transition"
              >
                View now
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (authLoading) {
    return <div className="mx-auto max-w-4xl p-12 text-sm text-ink-500">Loading checkout...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
        <Lock className="mx-auto h-10 w-10 text-brand-600" />
        <h1 className="text-3xl font-semibold text-ink-900">Sign in to complete checkout</h1>
        <p className="text-sm text-ink-500">
          Your shopping bag items will automatically sync to your account once you sign in.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/login?redirect=/checkout" className="btn-primary">
            Sign In
          </Link>
          <Link href="/register?redirect=/checkout" className="btn-secondary">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="text-3xl font-semibold text-ink-900">Your bag is empty</h1>
        <Link href="/shop" className="btn-primary">
          Browse Products
        </Link>
      </div>
    );
  }

  const freeShippingRemaining = Math.max(0, settings.freeShippingThreshold - discountedSubtotal);
  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f1c2e] focus:outline-none focus:ring-2 focus:ring-[#0f1c2e]/10 transition';

  const paymentOptions: {
    id: 'RAZORPAY' | 'COD' | 'BANK_TRANSFER';
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'RAZORPAY',
      label: 'Razorpay',
      desc: 'UPI, cards, netbanking & wallets',
      icon: CreditCard,
    },
    {
      id: 'COD',
      label: 'Cash on Delivery',
      desc: 'Pay when your order arrives',
      icon: Banknote,
    },
    {
      id: 'BANK_TRANSFER',
      label: 'Bank Transfer',
      desc: 'Manual transfer confirmation',
      icon: Landmark,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f7f7f8] pb-16">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to bag
            </Link>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Checkout
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600 stroke-[1.8]" />
            Encrypted checkout
          </span>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Column: Shipping & Payment */}
          <div className="lg:col-span-7 space-y-5">
            {/* Step 1: Shipping Address */}
            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-[#fafafb] flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f1c2e] text-[11px] font-semibold text-white">
                  1
                </span>
                <h2 className="text-sm font-semibold text-slate-900">Shipping address</h2>
              </div>

              <div className="p-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Full name</label>
                  <input
                    required
                    autoComplete="name"
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Phone number</label>
                  <input
                    required
                    type="tel"
                    autoComplete="tel"
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Street address</label>
                  <input
                    required
                    autoComplete="street-address"
                    placeholder="House / flat no., street, landmark"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">City</label>
                  <input
                    required
                    autoComplete="address-level2"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    State / province
                  </label>
                  <input
                    required
                    autoComplete="address-level1"
                    value={shippingState}
                    onChange={(e) => setShippingState(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Postal code</label>
                  <input
                    required
                    autoComplete="postal-code"
                    value={shippingPostal}
                    onChange={(e) => setShippingPostal(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Country</label>
                  <input
                    required
                    autoComplete="country-name"
                    value={shippingCountry}
                    onChange={(e) => setShippingCountry(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Delivery notes <span className="text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Gate code, preferred delivery time, or drop-off note"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Step 2: Payment Method */}
            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-[#fafafb] flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f1c2e] text-[11px] font-semibold text-white">
                  2
                </span>
                <h2 className="text-sm font-semibold text-slate-900">Payment method</h2>
              </div>

              <div className="p-6 divide-y divide-slate-100">
                <div className="space-y-2.5">
                  {paymentOptions.map((method) => {
                    const selected = paymentMethod === method.id;
                    const Icon = method.icon;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`w-full flex items-center justify-between gap-4 rounded-lg border px-4 py-3.5 text-left transition ${
                          selected
                            ? 'border-[#0f1c2e] bg-slate-50 ring-1 ring-[#0f1c2e]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                              selected
                                ? 'border-[#0f1c2e] bg-[#0f1c2e]'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                          </span>
                          <Icon
                            className={`h-4 w-4 shrink-0 stroke-[1.7] ${
                              selected ? 'text-[#0f1c2e]' : 'text-slate-400'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900">{method.label}</p>
                            <p className="text-xs text-slate-500">{method.desc}</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden lg:sticky lg:top-24">
            <div className="px-6 py-4 border-b border-slate-100 bg-[#fafafb] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Order summary</h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {cart.reduce((s, i) => s + i.quantity, 0)}{' '}
                {cart.reduce((s, i) => s + i.quantity, 0) === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="p-6 space-y-5">
              {/* Items with thumbnails */}
              <div className="space-y-3.5 max-h-64 overflow-y-auto pr-1">
                {cart.map((item) => {
                  const optionText = formatCartLineOptions(item, ', ');
                  return (
                    <div
                      key={`${item.productId}-${getCartLineKey(item)}`}
                      className="flex items-center gap-3.5"
                    >
                      <div className="relative h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-1">
                        <img
                          src={resolveImageUrl(item.product.imageUrl)}
                          alt={item.product.name}
                          className="h-full w-full rounded object-contain mix-blend-multiply"
                        />
                        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0f1c2e] px-1 text-[10px] font-semibold text-white tabular-nums">
                          {item.quantity}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {item.product.name}
                        </p>
                        {optionText && (
                          <p className="text-xs text-slate-500 truncate">{optionText}</p>
                        )}
                      </div>

                      <span className="text-sm font-medium tabular-nums text-slate-900 shrink-0">
                        {formatMoney(item.product.price * item.quantity, settings.currencySymbol)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Promo Code */}
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-700">Promo code</label>
                  <button
                    type="button"
                    onClick={() => setCouponModalOpen(true)}
                    className="text-xs font-medium text-orange-600 hover:underline transition"
                  >
                    {availableCoupons.length > 0
                      ? `Coupons (${availableCoupons.length})`
                      : 'View coupons'}
                  </button>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="WELCOME10 or SAVE25"
                      className="w-full rounded-lg border border-slate-300 bg-white !pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 uppercase focus:border-[#0f1c2e] focus:outline-none focus:ring-2 focus:ring-[#0f1c2e]/10 transition"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={applyCoupon}
                    disabled={validatingCoupon || !couponInput.trim()}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 transition shrink-0"
                  >
                    {validatingCoupon ? '...' : 'Apply'}
                  </button>
                </div>

                {appliedCoupon && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <span>
                      <strong className="font-mono">{appliedCoupon.code}</strong> applied (−
                      {formatMoney(appliedCoupon.discountAmount, settings.currencySymbol)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                      }}
                      aria-label="Remove coupon"
                      className="text-emerald-700 hover:text-emerald-900"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Totals */}
              <dl className="space-y-2 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Subtotal</dt>
                  <dd className="tabular-nums text-slate-900">
                    {formatMoney(cartSubtotal, settings.currencySymbol)}
                  </dd>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Discount ({appliedCoupon?.code})</dt>
                    <dd className="tabular-nums">
                      −{formatMoney(discountAmount, settings.currencySymbol)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-slate-500">Shipping</dt>
                  <dd className="tabular-nums text-slate-900">
                    {shippingFee === 0
                      ? 'Free'
                      : formatMoney(shippingFee, settings.currencySymbol)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Tax ({settings.taxRatePercent}%)</dt>
                  <dd className="tabular-nums text-slate-900">
                    {formatMoney(taxAmount, settings.currencySymbol)}
                  </dd>
                </div>
              </dl>

              {freeShippingRemaining > 0 && settings.freeShippingThreshold > 0 && (
                <div className="flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600">
                  <Truck className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <span>
                    Add{' '}
                    <strong className="text-slate-900 tabular-nums">
                      {formatMoney(freeShippingRemaining, settings.currencySymbol)}
                    </strong>{' '}
                    more for free shipping
                  </span>
                </div>
              )}

              <div className="flex justify-between border-t border-slate-200 pt-4 text-base font-semibold text-slate-900">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatMoney(total, settings.currencySymbol)}
                </span>
              </div>

              <button
                type="submit"
                disabled={placingOrder}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f1c2e] px-5 py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition"
              >
                {placingOrder ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {paymentMethod === 'RAZORPAY' ? 'Opening Razorpay...' : 'Placing order...'}
                  </>
                ) : paymentMethod === 'RAZORPAY' ? (
                  `Pay ${formatMoney(total, settings.currencySymbol)} with Razorpay`
                ) : (
                  `Place order · ${formatMoney(total, settings.currencySymbol)}`
                )}
              </button>
            </div>
          </aside>
        </form>
      </div>

      {/* Available Coupons Picker Modal */}
      {couponModalOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCouponModalOpen(false);
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden flex flex-col max-h-[82vh]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Available coupons</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select an eligible offer to apply to your bag.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCouponModalOpen(false)}
                aria-label="Close coupons"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-2.5">
              {availableCoupons.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No active coupons available right now.
                </div>
              ) : (
                availableCoupons.map((c) => {
                  const isApplied = appliedCoupon?.code === c.code;
                  const { eligible, reason } = getCouponEligibility(c);
                  const savingsLabel =
                    c.discountType === 'PERCENTAGE'
                      ? `${c.discountValue}% off`
                      : `${formatMoney(c.discountValue, settings.currencySymbol)} off`;

                  return (
                    <div
                      key={c.id}
                      className={`rounded-lg border p-3.5 transition ${
                        isApplied
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : eligible
                            ? 'border-slate-200 bg-white hover:border-slate-300'
                            : 'border-slate-100 bg-slate-50/80 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded border border-dashed border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-900">
                              {c.code}
                            </span>
                            <span className="text-xs font-semibold text-slate-900">
                              {savingsLabel}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-snug">
                            {c.description ||
                              (c.minOrderAmount > 0
                                ? `Minimum order ${formatMoney(c.minOrderAmount, settings.currencySymbol)}`
                                : 'No minimum order required')}
                          </p>
                          {c.sellerStoreName && (
                            <p className="text-[11px] text-slate-400">
                              Store: {c.sellerStoreName}
                            </p>
                          )}
                          {!eligible && reason && (
                            <p className="text-[11px] font-medium text-amber-700 pt-0.5">
                              {reason}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={!eligible || validatingCoupon || isApplied}
                          onClick={() => void applyCouponByCode(c.code, true)}
                          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                            isApplied
                              ? 'bg-emerald-600 text-white cursor-default'
                              : eligible
                                ? 'bg-[#0f1c2e] text-white hover:bg-slate-800'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {isApplied ? 'Applied' : 'Apply'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
