'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Wallet,
  X,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle, paymentStatusStyle } from '@/lib/format';
import { OrderStatus, PaymentStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

interface SettlementItemRow {
  id: number;
  orderId: number;
  orderNumber: string;
  orderDate: string;
  eligibleAt: string;
  productName: string;
  variantName: string | null;
  quantity: number;
  lineTotal: number;
  commissionRate: number;
  commissionAmount: number;
  sellerEarning: number;
  sellerStatus: OrderStatus;
  paymentStatus: PaymentStatus;
}

interface SellerBucket {
  seller: {
    id: number;
    storeName: string;
    storeSlug: string;
    isVerified: boolean;
    commissionRate: number;
    ownerName: string;
    ownerEmail: string;
    ownerPhone?: string | null;
    accountHolderName?: string | null;
    bankName?: string | null;
    bankAccountNumber?: string | null;
    bankIfscCode?: string | null;
    upiId?: string | null;
    gstNumber?: string | null;
    panNumber?: string | null;
    kycStatus?: string;
  };
  amount: number;
  commissionTotal: number;
  grossTotal: number;
  itemCount: number;
  targetDate: string;
  items: SettlementItemRow[];
}

interface SettlementHistoryRow {
  id: number;
  settlementRef: string;
  sellerId: number;
  storeName: string;
  storeSlug: string;
  ownerEmail: string;
  amount: number;
  commissionTotal: number;
  grossTotal: number;
  itemCount: number;
  paymentRef: string | null;
  notes: string | null;
  settledAt: string;
}

interface AdminSettlementsPayload {
  summary: {
    holdDays: number;
    totalDueAmount: number;
    dueSellerCount: number;
    dueItemCount: number;
    totalUpcomingAmount: number;
    upcomingSellerCount: number;
    upcomingItemCount: number;
    totalSettledAmount: number;
    settledCount: number;
  };
  dueBySeller: SellerBucket[];
  upcomingBySeller: SellerBucket[];
  history: SettlementHistoryRow[];
}

function formatCountdown(targetIso: string): string {
  const diffMs = new Date(targetIso).getTime() - Date.now();
  if (diffMs <= 0) return 'Due now';
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return `in ${days}d ${hours}h`;
  const mins = Math.max(1, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));
  return totalHours > 0 ? `in ${totalHours}h ${mins}m` : `in ${mins}m`;
}

export default function AdminSettlementsPage() {
  const { settings, notify } = useStore();
  const [tab, setTab] = useState<'due' | 'upcoming' | 'history'>('due');
  const [data, setData] = useState<AdminSettlementsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedSellerId, setExpandedSellerId] = useState<number | null>(null);

  // Settle Modal
  const [settleTarget, setSettleTarget] = useState<SellerBucket | null>(null);
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState('');
  const [settling, setSettling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminSettlementsPayload>('/admin/settlements');
      setData(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load settlements', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleTarget) return;
    setSettling(true);
    try {
      const res = await apiRequest<{ settlement: { settlementRef: string; amount: number } }>(
        '/admin/settlements/settle',
        {
          method: 'POST',
          body: JSON.stringify({
            sellerId: settleTarget.seller.id,
            itemIds: settleTarget.items.map((i) => i.id),
            paymentRef: paymentRef.trim() || null,
            notes: notes.trim() || null,
          }),
        }
      );
      notify(
        `Settled ${formatMoney(res.settlement.amount, settings.currencySymbol)} (${res.settlement.settlementRef})`
      );
      setSettleTarget(null);
      setPaymentRef('');
      setNotes('');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to settle payout', 'error');
    } finally {
      setSettling(false);
    }
  };

  if (loading || !data) {
    return <div className="p-6 text-sm text-ink-500">Loading settlement details...</div>;
  }

  const buckets = tab === 'due' ? data.dueBySeller : data.upcomingBySeller;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Vendor Payouts
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Settlements</h1>
          <p className="text-xs text-ink-500 mt-1">
            Orders become eligible for seller settlement automatically{' '}
            <strong>{data.summary.holdDays} days</strong> after placement.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Due to Settle</span>
            <Wallet className="h-4 w-4 text-rose-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">
            {formatMoney(data.summary.totalDueAmount, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">
            {data.summary.dueSellerCount} seller(s) • {data.summary.dueItemCount} item(s)
          </p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Upcoming Payouts</span>
            <CalendarClock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">
            {formatMoney(data.summary.totalUpcomingAmount, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">
            {data.summary.upcomingSellerCount} seller(s) • {data.summary.upcomingItemCount} item(s)
          </p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Settled</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">
            {formatMoney(data.summary.totalSettledAmount, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">{data.summary.settledCount} payout(s) completed</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Hold Window</span>
            <Clock className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">{data.summary.holdDays} Days</p>
          <p className="text-xs text-ink-500">From order placement date</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-ink-100 pb-3">
        <button
          type="button"
          onClick={() => {
            setTab('due');
            setExpandedSellerId(null);
          }}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
            tab === 'due'
              ? 'bg-ink-900 text-white'
              : 'bg-white border border-ink-100 text-ink-700 hover:bg-brand-50'
          }`}
        >
          <Wallet className="h-3.5 w-3.5" />
          Due to Settle ({data.dueBySeller.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('upcoming');
            setExpandedSellerId(null);
          }}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
            tab === 'upcoming'
              ? 'bg-ink-900 text-white'
              : 'bg-white border border-ink-100 text-ink-700 hover:bg-brand-50'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          Upcoming ({data.upcomingBySeller.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('history')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
            tab === 'history'
              ? 'bg-ink-900 text-white'
              : 'bg-white border border-ink-100 text-ink-700 hover:bg-brand-50'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          History ({data.history.length})
        </button>
      </div>

      {/* Due & Upcoming Seller Buckets */}
      {tab !== 'history' && (
        <div>
          {buckets.length === 0 ? (
            <div className="rounded-xl border border-ink-100 bg-white p-12 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500 stroke-[1.5]" />
              <p className="text-sm font-medium text-ink-900">
                {tab === 'due'
                  ? 'All caught up — no seller payouts pending.'
                  : 'No upcoming settlements in the 3-day hold window.'}
              </p>
              <p className="text-xs text-ink-500">
                {tab === 'due'
                  ? 'Eligible orders older than 3 days will appear here.'
                  : 'New orders appear here until 3 days after placement.'}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-ink-100 bg-white overflow-hidden divide-y divide-ink-100">
              <div className="hidden lg:grid lg:grid-cols-12 gap-4 bg-[#fafafb] px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-ink-500 border-b border-ink-100">
                <div className="col-span-3">Seller</div>
                <div className="col-span-3">Payout Account</div>
                <div className="col-span-2">KYC</div>
                <div className="col-span-2 text-right">
                  {tab === 'due' ? 'Net Payable' : 'Upcoming'}
                </div>
                <div className="col-span-2 text-right">Action</div>
              </div>

              {buckets.map((bucket) => {
                const isExpanded = expandedSellerId === bucket.seller.id;
                const kyc = bucket.seller.kycStatus ?? 'PENDING';
                const kycMeta =
                  kyc === 'VERIFIED'
                    ? { label: 'Verified', dot: 'bg-emerald-500', text: 'text-emerald-700' }
                    : kyc === 'SUBMITTED'
                      ? { label: 'In Review', dot: 'bg-sky-500', text: 'text-sky-700' }
                      : kyc === 'REJECTED'
                        ? { label: 'Rejected', dot: 'bg-rose-500', text: 'text-rose-700' }
                        : { label: 'Pending', dot: 'bg-amber-400', text: 'text-ink-600' };
                const initial = (bucket.seller.storeName || 'S').trim().charAt(0).toUpperCase();

                return (
                  <div key={bucket.seller.id}>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center px-5 py-4 hover:bg-[#fafafb] transition-colors">
                      {/* Seller */}
                      <div className="lg:col-span-3 flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
                          {initial}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink-900 flex items-center gap-1.5 truncate">
                            {bucket.seller.storeName}
                            {bucket.seller.isVerified && (
                              <BadgeCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            )}
                          </p>
                          <p className="text-xs text-ink-500 truncate">
                            {bucket.seller.ownerEmail}
                          </p>
                          <p className="text-[11px] text-ink-400 tabular-nums mt-0.5">
                            {bucket.itemCount} {bucket.itemCount === 1 ? 'item' : 'items'} · Gross{' '}
                            {formatMoney(bucket.grossTotal, settings.currencySymbol)} · Fee{' '}
                            {formatMoney(bucket.commissionTotal, settings.currencySymbol)}
                          </p>
                        </div>
                      </div>

                      {/* Payout Account */}
                      <div className="lg:col-span-3 min-w-0">
                        {bucket.seller.bankAccountNumber ? (
                          <div className="space-y-0.5">
                            <p className="text-xs font-medium text-ink-900 truncate">
                              {bucket.seller.bankName || 'Bank Account'}
                            </p>
                            <p className="text-xs font-mono text-ink-500 truncate">
                              {bucket.seller.bankAccountNumber}
                              {bucket.seller.bankIfscCode
                                ? ` · ${bucket.seller.bankIfscCode}`
                                : ''}
                            </p>
                          </div>
                        ) : bucket.seller.upiId ? (
                          <div className="space-y-0.5">
                            <p className="text-xs font-medium text-ink-900">UPI</p>
                            <p className="text-xs font-mono text-ink-500 truncate">
                              {bucket.seller.upiId}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-ink-400">No bank or UPI added</p>
                        )}
                      </div>

                      {/* KYC */}
                      <div className="lg:col-span-2">
                        <span className={`inline-flex items-center gap-2 text-xs font-medium ${kycMeta.text}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${kycMeta.dot}`} />
                          {kycMeta.label}
                        </span>
                        {tab === 'upcoming' && (
                          <p className="text-[11px] text-ink-400 mt-0.5">
                            Eligible {formatDate(bucket.targetDate)}
                          </p>
                        )}
                      </div>

                      {/* Net Payable */}
                      <div className="lg:col-span-2 lg:text-right">
                        <p className="text-base font-semibold tabular-nums text-ink-900">
                          {formatMoney(bucket.amount, settings.currencySymbol)}
                        </p>
                        {tab === 'upcoming' && (
                          <p className="text-[11px] text-ink-400">
                            {formatCountdown(bucket.targetDate)}
                          </p>
                        )}
                      </div>

                      {/* Action */}
                      <div className="lg:col-span-2 flex items-center lg:justify-end gap-2">
                        {tab === 'due' &&
                          (bucket.seller.kycStatus === 'VERIFIED' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSettleTarget(bucket);
                                setPaymentRef('');
                                setNotes('');
                              }}
                              className="rounded-lg bg-ink-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-brand-600 transition-colors"
                            >
                              Settle
                            </button>
                          ) : (
                            <Link
                              href="/admin/sellers"
                              className="rounded-lg border border-ink-100 bg-white px-3 py-2 text-xs font-medium text-ink-700 hover:bg-slate-50 hover:border-ink-300 transition-colors whitespace-nowrap"
                            >
                              Review KYC
                            </Link>
                          ))}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSellerId(isExpanded ? null : bucket.seller.id)
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-slate-100 hover:text-ink-900 transition-colors shrink-0"
                          title="View order items"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                    <div className="border-t border-ink-100 bg-brand-50/30 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-ink-100 text-[10px] uppercase text-ink-400">
                            <th className="p-3">Order #</th>
                            <th className="p-3">Product</th>
                            <th className="p-3">Placed</th>
                            <th className="p-3">Eligible On</th>
                            <th className="p-3">Status</th>
                            <th className="p-3 text-right">Gross</th>
                            <th className="p-3 text-right">Fee</th>
                            <th className="p-3 text-right">Payout</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-ink-100">
                          {bucket.items.map((item) => (
                            <tr key={item.id} className="bg-white">
                              <td className="p-3 font-mono font-semibold text-ink-900">
                                {item.orderNumber}
                              </td>
                              <td className="p-3 text-ink-800">
                                {item.productName}{' '}
                                <span className="text-ink-400">×{item.quantity}</span>
                              </td>
                              <td className="p-3 text-ink-500">{formatDate(item.orderDate)}</td>
                              <td className="p-3 font-medium text-ink-700">
                                {formatDate(item.eligibleAt)}
                              </td>
                              <td className="p-3">
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${orderStatusStyle(
                                    item.sellerStatus
                                  )}`}
                                >
                                  {item.sellerStatus}
                                </span>{' '}
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${paymentStatusStyle(
                                    item.paymentStatus
                                  )}`}
                                >
                                  {item.paymentStatus}
                                </span>
                              </td>
                              <td className="p-3 text-right">
                                {formatMoney(item.lineTotal, settings.currencySymbol)}
                              </td>
                              <td className="p-3 text-right text-amber-700">
                                -{formatMoney(item.commissionAmount, settings.currencySymbol)}
                              </td>
                              <td className="p-3 text-right font-semibold text-emerald-700">
                                {formatMoney(item.sellerEarning, settings.currencySymbol)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          )}
        </div>
      )}

      {/* History Table */}
      {tab === 'history' && (
        <div className="rounded-2xl border border-ink-100 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
                <th className="p-4">Settlement Ref</th>
                <th className="p-4">Seller</th>
                <th className="p-4">Items</th>
                <th className="p-4">Payment Ref / UTR</th>
                <th className="p-4">Settled Date</th>
                <th className="p-4 text-right">Gross</th>
                <th className="p-4 text-right">Commission</th>
                <th className="p-4 text-right">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {data.history.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-ink-500">
                    No completed settlements yet.
                  </td>
                </tr>
              ) : (
                data.history.map((s) => (
                  <tr key={s.id} className="hover:bg-brand-50/40">
                    <td className="p-4 font-mono text-xs font-semibold text-ink-900">
                      {s.settlementRef}
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-ink-900 text-xs">{s.storeName}</p>
                      <p className="text-[11px] text-ink-500">{s.ownerEmail}</p>
                    </td>
                    <td className="p-4 text-xs text-ink-700">{s.itemCount}</td>
                    <td className="p-4 text-xs text-ink-600 font-mono">
                      {s.paymentRef || '—'}
                      {s.notes && <p className="font-sans text-[11px] text-ink-400">{s.notes}</p>}
                    </td>
                    <td className="p-4 text-xs text-ink-500">{formatDate(s.settledAt)}</td>
                    <td className="p-4 text-right text-xs text-ink-700">
                      {formatMoney(s.grossTotal, settings.currencySymbol)}
                    </td>
                    <td className="p-4 text-right text-xs text-amber-700">
                      {formatMoney(s.commissionTotal, settings.currencySymbol)}
                    </td>
                    <td className="p-4 text-right font-semibold text-emerald-700">
                      {formatMoney(s.amount, settings.currencySymbol)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Settle Confirmation Modal */}
      {settleTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleConfirmSettle}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <div>
                <h2 className="font-serif text-2xl text-ink-900">Confirm Settlement</h2>
                <p className="text-xs text-ink-500">{settleTarget.seller.storeName}</p>
              </div>
              <button
                type="button"
                onClick={() => setSettleTarget(null)}
                className="p-1 text-ink-500 hover:text-ink-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-brand-50/70 p-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-ink-500">Eligible Items</span>
                <span className="font-semibold text-ink-900">{settleTarget.itemCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">Gross Sales</span>
                <span>{formatMoney(settleTarget.grossTotal, settings.currencySymbol)}</span>
              </div>
              <div className="flex justify-between text-amber-700">
                <span>Platform Commission</span>
                <span>
                  -{formatMoney(settleTarget.commissionTotal, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between border-t border-ink-100 pt-2 text-sm font-bold text-emerald-700">
                <span>Net Amount to Pay</span>
                <span>{formatMoney(settleTarget.amount, settings.currencySymbol)}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-700 mb-1">
                Payment Reference / UTR (Optional)
              </label>
              <input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="e.g. UTR123456789 / UPI Ref"
                className="input-field rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-700 mb-1">
                Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Bank transfer note visible to seller..."
                className="input-field rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSettleTarget(null)}
                className="btn-secondary rounded-lg"
              >
                Cancel
              </button>
              <button type="submit" disabled={settling} className="btn-primary rounded-lg">
                {settling ? 'Settling...' : 'Mark as Settled'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
