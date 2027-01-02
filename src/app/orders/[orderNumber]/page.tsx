'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Package,
  Phone,
  Store,
  Truck,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { downloadOrderInvoicePdf } from '@/lib/invoice';
import { Order, OrderStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

const ORDER_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'PENDING', label: 'Order placed' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
];

function getStatusMeta(status: OrderStatus): { label: string; dot: string; text: string } {
  switch (status) {
    case 'DELIVERED':
      return { label: 'Delivered', dot: 'bg-emerald-500', text: 'text-emerald-700' };
    case 'SHIPPED':
      return { label: 'Shipped', dot: 'bg-sky-500', text: 'text-sky-700' };
    case 'PROCESSING':
      return { label: 'Processing', dot: 'bg-slate-700', text: 'text-slate-700' };
    case 'CANCELLED':
      return { label: 'Cancelled', dot: 'bg-rose-500', text: 'text-rose-700' };
    default:
      return { label: 'Pending', dot: 'bg-amber-400', text: 'text-slate-700' };
  }
}

function formatPaymentMethodLabel(method: string): string {
  switch (method) {
    case 'RAZORPAY':
      return 'Razorpay';
    case 'COD':
      return 'Cash on Delivery';
    case 'BANK_TRANSFER':
      return 'Bank Transfer';
    case 'CARD_SIMULATED':
      return 'Card';
    default:
      return method;
  }
}

function formatPaymentStatusLabel(status: string): string {
  switch (status) {
    case 'PAID':
      return 'Paid';
    case 'REFUNDED':
      return 'Refunded';
    default:
      return 'Unpaid';
  }
}

export default function OrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const { settings, notify } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [animatedPct, setAnimatedPct] = useState(0);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ order: Order }>(`/orders/${params.orderNumber}`);
      setOrder(res.order);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [params.orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!order || order.status === 'CANCELLED') {
      setAnimatedPct(0);
      return;
    }
    const idx = Math.max(
      0,
      ORDER_STEPS.findIndex((s) => s.key === order.status)
    );
    const target = (idx / (ORDER_STEPS.length - 1)) * 100;
    // Start at Order placed (0%), then smoothly drive truck to current status
    setAnimatedPct(0);
    const timer = window.setTimeout(() => {
      setAnimatedPct(target);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [order]);

  const handleCopyOrderNumber = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await apiRequest(`/orders/${order.orderNumber}/cancel`, { method: 'PATCH' });
      notify('Order cancelled and stock restored');
      await loadOrder();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#f7f7f8] min-h-screen py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-6">
          <div className="h-24 rounded-lg bg-white border border-slate-200 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-64 rounded-lg bg-white border border-slate-200 animate-pulse" />
            <div className="lg:col-span-4 h-64 rounded-lg bg-white border border-slate-200 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <Package className="mx-auto h-9 w-9 text-slate-400 stroke-[1.5]" />
        <h1 className="text-2xl font-semibold text-slate-900">Order not found</h1>
        <p className="text-sm text-slate-500">
          We couldn&apos;t locate this order under your account.
        </p>
        <div className="pt-2">
          <Link
            href="/orders"
            className="inline-flex items-center justify-center rounded-lg bg-[#0f1c2e] px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition"
          >
            Back to orders
          </Link>
        </div>
      </div>
    );
  }

  const isCancelled = order.status === 'CANCELLED';
  const currentStepIndex = Math.max(
    0,
    ORDER_STEPS.findIndex((s) => s.key === order.status)
  );
  const progressPct = isCancelled ? 0 : (currentStepIndex / (ORDER_STEPS.length - 1)) * 100;
  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const firstName = order.shippingName.trim().split(/\s+/)[0] || 'Customer';
  const statusMeta = getStatusMeta(order.status);

  return (
    <div className="bg-[#f7f7f8] min-h-screen pb-16">
      {/* Clean White Header Sheet */}
      <div className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-2">
              <Link
                href="/orders"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Orders
              </Link>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                  {isCancelled
                    ? 'Order cancelled'
                    : `Thanks for your order, ${firstName}`}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-500">
                <button
                  type="button"
                  onClick={handleCopyOrderNumber}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-800 hover:text-orange-600 transition"
                  title="Copy order number"
                >
                  {order.orderNumber}
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>
                <span className="text-slate-300">·</span>
                <span className="text-xs">Placed {formatDate(order.createdAt)}</span>
                <span className="text-slate-300">·</span>
                <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusMeta.text}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:pt-5 shrink-0">
              <button
                type="button"
                onClick={() => downloadOrderInvoicePdf(order, settings)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0f1c2e] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition"
              >
                <Download className="h-3.5 w-3.5" />
                Download invoice
              </button>
              {order.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-rose-600 hover:border-rose-200 hover:bg-rose-50 disabled:opacity-50 transition"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel order'}
                </button>
              )}
            </div>
          </div>

          {/* Hairline Progress Timeline */}
          {isCancelled ? (
            <p className="text-xs text-slate-600 border-t border-slate-100 pt-4">
              {order.paymentStatus === 'REFUNDED'
                ? 'This order was cancelled and a refund has been initiated to your original payment method. Stock has been restored.'
                : 'This order was cancelled and inventory has been restored. No further items will be dispatched.'}
            </p>
          ) : (
            <div className="border-t border-slate-100 pt-7 pb-1">
              {/* Track inset by half truck width so truck never clips at 0% or 100% */}
              <div className="relative mx-4 sm:mx-5">
                {/* Base road line */}
                <div className="h-[2px] w-full bg-slate-200 rounded-full" />

                {/* Completed road progress */}
                <div
                  className="absolute left-0 top-0 h-[2px] bg-[#0f1c2e] rounded-full transition-[width] duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: `${animatedPct}%` }}
                />

                {/* Milestone dots pinned at exact 0%, 33.3%, 66.6%, 100% */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none">
                  {ORDER_STEPS.map((step, idx) => {
                    const isPassed = idx < currentStepIndex;
                    const isCurrent = idx === currentStepIndex;
                    const stopDelayMs =
                      currentStepIndex > 0
                        ? Math.round((idx / currentStepIndex) * 700)
                        : 0;
                    return (
                      <span
                        key={step.key}
                        style={{
                          transitionDelay:
                            isPassed && animatedPct > 0 ? `${stopDelayMs}ms` : '0ms',
                        }}
                        className={`block h-2.5 w-2.5 rounded-full transition-colors duration-300 ${
                          isCurrent && animatedPct === progressPct
                            ? 'bg-transparent'
                            : isPassed && animatedPct > 0
                              ? 'bg-[#0f1c2e] ring-4 ring-white'
                              : 'bg-slate-200 ring-4 ring-white'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Moving delivery truck indicator */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-[left] duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] z-10"
                  style={{ left: `${animatedPct}%` }}
                  aria-label={`Current status: ${ORDER_STEPS[currentStepIndex]?.label}`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full shadow-md ring-4 ring-white transition-colors duration-300 ${
                      order.status === 'DELIVERED' && animatedPct >= 99
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#0f1c2e] text-white'
                    }`}
                  >
                    {order.status === 'DELIVERED' && animatedPct >= 99 ? (
                      <Check className="h-4 w-4 stroke-[2.5]" />
                    ) : (
                      <Truck className="h-4 w-4 stroke-[1.8]" />
                    )}
                  </div>
                </div>
              </div>

              {/* Labels aligned under each milestone without edge clipping */}
              <div className="relative mt-6 h-5">
                {ORDER_STEPS.map((step, idx) => {
                  const completed = idx < currentStepIndex;
                  const active = idx === currentStepIndex;
                  const isFirst = idx === 0;
                  const isLast = idx === ORDER_STEPS.length - 1;
                  const leftPct = (idx / (ORDER_STEPS.length - 1)) * 100;
                  return (
                    <span
                      key={step.key}
                      style={{ left: `${leftPct}%` }}
                      className={`absolute top-0 whitespace-nowrap text-[11px] sm:text-xs transition-colors ${
                        isFirst
                          ? 'translate-x-0 text-left'
                          : isLast
                            ? '-translate-x-full text-right'
                            : '-translate-x-1/2 text-center'
                      } ${
                        active
                          ? 'font-semibold text-slate-900'
                          : completed
                            ? 'font-medium text-slate-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Items */}
          <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#fafafb] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Items in your order</h2>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {order.items.map((item) => {
                const itemStatus = item.sellerStatus ? getStatusMeta(item.sellerStatus) : null;
                return (
                  <div key={item.id} className="p-5 space-y-4">
                    <div className="flex items-start gap-4 sm:gap-5">
                      <Link
                        href={`/products/${item.productId}`}
                        className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg border border-slate-200/80 bg-slate-50 overflow-hidden p-1 hover:border-slate-300 transition"
                      >
                        <img
                          src={resolveImageUrl(item.productImage)}
                          alt={item.productName}
                          className="h-full w-full rounded object-contain mix-blend-multiply"
                        />
                      </Link>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 space-y-0.5">
                            <Link
                              href={`/products/${item.productId}`}
                              className="block text-[15px] font-semibold text-slate-900 hover:text-orange-600 transition line-clamp-2 leading-snug"
                            >
                              {item.productName}
                            </Link>
                            {item.variantName && (
                              <p className="text-xs text-slate-500">{item.variantName}</p>
                            )}
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-[15px] font-semibold tabular-nums text-slate-900">
                              {formatMoney(item.lineTotal, settings.currencySymbol)}
                            </p>
                            {item.quantity > 1 && (
                              <p className="text-[11px] tabular-nums text-slate-400">
                                {formatMoney(item.unitPrice, settings.currencySymbol)} each
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                          <span className="tabular-nums">
                            Qty: <strong className="font-medium text-slate-900">{item.quantity}</strong>
                          </span>

                          {item.seller && (
                            <Link
                              href={`/stores/${item.seller.storeSlug}`}
                              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 transition"
                            >
                              <Store className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                Sold by{' '}
                                <strong className="font-medium text-slate-900">
                                  {item.seller.storeName}
                                </strong>
                              </span>
                            </Link>
                          )}

                          {itemStatus && (
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${itemStatus.text}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${itemStatus.dot}`} />
                              {itemStatus.label}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {(item.courierName || item.trackingNumber || item.estimatedDelivery) && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                        <div className="flex items-center gap-2 min-w-0">
                          <Truck className="h-4 w-4 text-slate-500 shrink-0" />
                          <span className="truncate">
                            <strong className="font-medium text-slate-900">
                              {item.courierName || 'Shipment'}
                            </strong>
                            {item.trackingNumber ? ` · Tracking #${item.trackingNumber}` : ''}
                            {item.estimatedDelivery
                              ? ` · Expected ${formatDate(item.estimatedDelivery)}`
                              : ''}
                          </span>
                        </div>
                        {item.trackingUrl && (
                          <a
                            href={item.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-orange-600 hover:underline shrink-0"
                          >
                            Track package <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100 text-xs">
                      <Link
                        href={`/products/${item.productId}`}
                        className="font-medium text-slate-700 hover:text-orange-600 transition"
                      >
                        View product
                      </Link>
                      {item.seller && (
                        <>
                          <span className="text-slate-200">|</span>
                          <Link
                            href={`/stores/${item.seller.storeSlug}`}
                            className="font-medium text-slate-500 hover:text-slate-900 transition"
                          >
                            Visit store
                          </Link>
                        </>
                      )}
                      {item.sellerStatus === 'DELIVERED' && (
                        <>
                          <span className="text-slate-200">|</span>
                          <Link
                            href={`/products/${item.productId}#reviews`}
                            className="font-medium text-orange-600 hover:underline transition"
                          >
                            Write a review
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right: Receipt Summary & Address */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
              <div className="p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">Summary</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Subtotal</dt>
                    <dd className="tabular-nums text-slate-900">
                      {formatMoney(order.subtotal, settings.currencySymbol)}
                    </dd>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
                      <dd className="tabular-nums">
                        −{formatMoney(order.discountAmount, settings.currencySymbol)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Shipping</dt>
                    <dd className="tabular-nums text-slate-900">
                      {order.shippingFee === 0
                        ? 'Free'
                        : formatMoney(order.shippingFee, settings.currencySymbol)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Tax</dt>
                    <dd className="tabular-nums text-slate-900">
                      {formatMoney(order.taxAmount, settings.currencySymbol)}
                    </dd>
                  </div>
                </dl>

                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-900">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatMoney(order.total, settings.currencySymbol)}
                  </span>
                </div>

                {order.discountAmount > 0 && (
                  <p className="text-xs text-emerald-700">
                    You saved {formatMoney(order.discountAmount, settings.currencySymbol)} on this order.
                  </p>
                )}
              </div>

              <div className="px-5 py-3.5 text-xs text-slate-600 flex items-center justify-between gap-3">
                <span>{formatPaymentMethodLabel(order.paymentMethod)}</span>
                <span className="font-medium text-slate-900">
                  {formatPaymentStatusLabel(order.paymentStatus)}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-900">Shipping address</h2>
              <div className="text-sm leading-relaxed text-slate-600 space-y-0.5">
                <p className="font-medium text-slate-900">{order.shippingName}</p>
                <p>{order.shippingAddress}</p>
                <p>
                  {order.shippingCity}, {order.shippingState} {order.shippingPostal}
                </p>
                <p>{order.shippingCountry}</p>
                <p className="inline-flex items-center gap-1.5 pt-1.5 text-xs text-slate-500">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {order.shippingPhone}
                </p>
              </div>
              {order.notes && (
                <div className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <p className="font-medium text-slate-900 mb-0.5">Delivery note</p>
                  <p>{order.notes}</p>
                </div>
              )}
            </div>

            <div className="px-1 flex items-center justify-between gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                {settings.supportEmail}
              </span>
              <Link href="/shop" className="font-medium text-orange-600 hover:underline shrink-0">
                Continue shopping
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
