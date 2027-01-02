'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  Percent,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle } from '@/lib/format';
import { OrderStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

interface SellerSettlementItem {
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
}

interface SellerSettlementHistory {
  id: number;
  settlementRef: string;
  amount: number;
  commissionTotal: number;
  grossTotal: number;
  itemCount: number;
  paymentRef: string | null;
  notes: string | null;
  settledAt: string;
}

interface SellerSettlementsPayload {
  summary: {
    holdDays: number;
    commissionRate: number;
    kycStatus?: string;
    kycNotes?: string | null;
    dueAmount: number;
    dueItemCount: number;
    upcomingAmount: number;
    upcomingItemCount: number;
    settledAmount: number;
    settledCount: number;
  };
  dueItems: SellerSettlementItem[];
  upcomingItems: SellerSettlementItem[];
  history: SellerSettlementHistory[];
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

export default function SellerSettlementsPage() {
  const { settings, notify } = useStore();
  const [tab, setTab] = useState<'upcoming' | 'due' | 'history'>('upcoming');
  const [data, setData] = useState<SellerSettlementsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<SellerSettlementsPayload>('/seller/settlements');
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

  if (loading || !data) {
    return <div className="p-6 text-sm text-ink-500">Loading your settlement schedule...</div>;
  }

  const activeItems = tab === 'due' ? data.dueItems : data.upcomingItems;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          Earnings &amp; Payouts
        </p>
        <h1 className="font-serif text-4xl text-ink-900 mt-1">Settlements</h1>
        <p className="text-xs text-ink-500 mt-1">
          Order earnings become eligible for payout <strong>{data.summary.holdDays} days</strong>{' '}
          after each order is placed.
        </p>
      </div>

      {data.summary.kycStatus && data.summary.kycStatus !== 'VERIFIED' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-amber-900">
                Settlements are on hold — KYC status: {data.summary.kycStatus}
              </p>
              <p className="text-xs text-amber-800">
                {data.summary.kycStatus === 'SUBMITTED'
                  ? 'Your payout & KYC details have been submitted and are awaiting admin verification. Settlements will unlock once approved.'
                  : data.summary.kycStatus === 'REJECTED'
                    ? `Your KYC was rejected${data.summary.kycNotes ? `: ${data.summary.kycNotes}` : '.'} Please update your details to unlock payouts.`
                    : 'Please submit your bank account / UPI and tax details in Store Profile so admin can verify your KYC and release payouts.'}
              </p>
            </div>
          </div>
          <Link href="/seller/settings" className="btn-primary py-2 px-4 text-xs shrink-0">
            Update KYC Details
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Upcoming</span>
            <CalendarClock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">
            {formatMoney(data.summary.upcomingAmount, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">
            {data.summary.upcomingItemCount} item(s) in {data.summary.holdDays}-day window
          </p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Ready for Payout</span>
            <Clock className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">
            {formatMoney(data.summary.dueAmount, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">
            {data.summary.dueItemCount} item(s) awaiting admin settlement
          </p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Settled</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">
            {formatMoney(data.summary.settledAmount, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">{data.summary.settledCount} payout(s) paid</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Commission Fee</span>
            <Percent className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">{data.summary.commissionRate}%</p>
          <p className="text-xs text-ink-500">Deducted automatically per sale</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-ink-100 pb-3">
        <button
          type="button"
          onClick={() => setTab('upcoming')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
            tab === 'upcoming'
              ? 'bg-ink-900 text-white'
              : 'bg-white border border-ink-100 text-ink-700 hover:bg-brand-50'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          Upcoming ({data.upcomingItems.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('due')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
            tab === 'due'
              ? 'bg-ink-900 text-white'
              : 'bg-white border border-ink-100 text-ink-700 hover:bg-brand-50'
          }`}
        >
          <Wallet className="h-3.5 w-3.5" />
          Awaiting Payout ({data.dueItems.length})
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
          Paid History ({data.history.length})
        </button>
      </div>

      {tab !== 'history' ? (
        <div className="rounded-2xl border border-ink-100 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
                <th className="p-4">Order #</th>
                <th className="p-4">Product</th>
                <th className="p-4">Order Date</th>
                <th className="p-4">{tab === 'upcoming' ? 'Settles On' : 'Eligible Since'}</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Sale</th>
                <th className="p-4 text-right">Fee</th>
                <th className="p-4 text-right">Net Earning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {activeItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-ink-500">
                    {tab === 'upcoming'
                      ? 'No upcoming settlements within the 3-day hold window.'
                      : 'No items currently awaiting admin payout.'}
                  </td>
                </tr>
              ) : (
                activeItems.map((item) => (
                  <tr key={item.id} className="hover:bg-brand-50/40">
                    <td className="p-4 font-mono text-xs font-semibold text-ink-900">
                      {item.orderNumber}
                    </td>
                    <td className="p-4 text-xs text-ink-800">
                      {item.productName} <span className="text-ink-400">×{item.quantity}</span>
                    </td>
                    <td className="p-4 text-xs text-ink-500">{formatDate(item.orderDate)}</td>
                    <td className="p-4 text-xs">
                      <p className="font-medium text-ink-900">{formatDate(item.eligibleAt)}</p>
                      {tab === 'upcoming' && (
                        <p className="text-[11px] text-amber-700 font-semibold">
                          {formatCountdown(item.eligibleAt)}
                        </p>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${orderStatusStyle(
                          item.sellerStatus
                        )}`}
                      >
                        {item.sellerStatus}
                      </span>
                    </td>
                    <td className="p-4 text-right text-xs text-ink-700">
                      {formatMoney(item.lineTotal, settings.currencySymbol)}
                    </td>
                    <td className="p-4 text-right text-xs text-amber-700">
                      -{formatMoney(item.commissionAmount, settings.currencySymbol)}
                    </td>
                    <td className="p-4 text-right font-semibold text-emerald-700">
                      {formatMoney(item.sellerEarning, settings.currencySymbol)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-2xl border border-ink-100 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
                <th className="p-4">Settlement Ref</th>
                <th className="p-4">Items</th>
                <th className="p-4">Payment Ref / UTR</th>
                <th className="p-4">Paid Date</th>
                <th className="p-4 text-right">Gross</th>
                <th className="p-4 text-right">Fee</th>
                <th className="p-4 text-right">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {data.history.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-ink-500">
                    No payouts settled yet.
                  </td>
                </tr>
              ) : (
                data.history.map((s) => (
                  <tr key={s.id} className="hover:bg-brand-50/40">
                    <td className="p-4 font-mono text-xs font-semibold text-ink-900">
                      {s.settlementRef}
                    </td>
                    <td className="p-4 text-xs text-ink-700">{s.itemCount}</td>
                    <td className="p-4 text-xs font-mono text-ink-600">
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
    </div>
  );
}
