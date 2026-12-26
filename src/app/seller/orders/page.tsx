'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle, paymentStatusStyle } from '@/lib/format';
import { OrderStatus, PaymentStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

const STATUSES: OrderStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

interface SellerOrderItemRow {
  id: number;
  orderId: number;
  productId: number;
  variantName?: string | null;
  productName: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  sellerStatus: OrderStatus;
  commissionRate: number;
  commissionAmount: number;
  sellerEarning: number;
  order: {
    id: number;
    orderNumber: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    paymentMethod: string;
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    shippingCity: string;
    shippingState: string;
    shippingPostal: string;
    shippingCountry: string;
    notes?: string | null;
    createdAt: string;
    user?: { id: number; name: string; email: string };
  };
}

export default function SellerOrdersPage() {
  const { settings, notify } = useStore();
  const [items, setItems] = useState<SellerOrderItemRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SellerOrderItemRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiRequest<{ items: SellerOrderItemRow[] }>(
        `/seller/orders?${qs.toString()}`
      );
      setItems(res.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const updateItemStatus = async (itemId: number, status: OrderStatus) => {
    try {
      await apiRequest(`/seller/orders/${itemId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify(`Order item marked ${status}`);
      await load();
      if (selected?.id === itemId) {
        setSelected((prev) => (prev ? { ...prev, sellerStatus: status } : null));
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          Fulfillment
        </p>
        <h1 className="font-serif text-4xl text-ink-900 mt-1">My Orders</h1>
        <p className="text-sm text-ink-500 mt-1">
          Only order items belonging to your store appear here. Updating status automatically syncs
          the customer&apos;s order tracking.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...STATUSES].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === s
                  ? 'bg-ink-900 text-white'
                  : 'bg-brand-50 text-ink-700 hover:bg-brand-100'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-300" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, product, customer..."
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
              <th className="p-4">Order #</th>
              <th className="p-4">Product</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Payment</th>
              <th className="p-4">Fulfillment</th>
              <th className="p-4 text-right">Sale</th>
              <th className="p-4 text-right">Your Payout</th>
              <th className="p-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-ink-500">
                  Loading orders...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-ink-500">
                  No matching order items.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-brand-50/40">
                  <td className="p-4">
                    <p className="font-mono text-xs font-semibold text-ink-900">
                      {item.order.orderNumber}
                    </p>
                    <p className="text-[11px] text-ink-500">{formatDate(item.order.createdAt)}</p>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={resolveImageUrl(item.productImage)}
                        alt={item.productName}
                        className="h-9 w-9 rounded-lg object-cover bg-brand-50"
                      />
                      <div>
                        <p className="text-xs font-semibold text-ink-900">{item.productName}</p>
                        <p className="text-[11px] text-ink-500">
                          Qty {item.quantity}
                          {item.variantName ? ` • ${item.variantName}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-xs">
                    <p className="font-medium text-ink-900">{item.order.shippingName}</p>
                    <p className="text-[11px] text-ink-500">{item.order.shippingCity}</p>
                  </td>
                  <td className="p-4">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${paymentStatusStyle(
                        item.order.paymentStatus
                      )}`}
                    >
                      {item.order.paymentStatus}
                    </span>
                  </td>
                  <td className="p-4">
                    <select
                      value={item.sellerStatus}
                      onChange={(e) => updateItemStatus(item.id, e.target.value as OrderStatus)}
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer ${orderStatusStyle(
                        item.sellerStatus
                      )}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4 text-right text-xs font-medium text-ink-700">
                    {formatMoney(item.lineTotal, settings.currencySymbol)}
                  </td>
                  <td className="p-4 text-right">
                    <p className="font-semibold text-emerald-700">
                      {formatMoney(item.sellerEarning, settings.currencySymbol)}
                    </p>
                    <p className="text-[10px] text-ink-500">
                      -{formatMoney(item.commissionAmount, settings.currencySymbol)} fee
                    </p>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setSelected(item)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <div>
                <p className="font-mono text-xs font-semibold text-brand-700">
                  {selected.order.orderNumber}
                </p>
                <h2 className="font-serif text-2xl text-ink-900">Shipping & Payout</h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-ink-500 hover:text-ink-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-brand-50/70 p-4 text-xs space-y-1">
              <p className="font-semibold uppercase tracking-wider text-ink-900">Ship To</p>
              <p className="font-medium text-ink-900">{selected.order.shippingName}</p>
              <p className="text-ink-600">{selected.order.shippingAddress}</p>
              <p className="text-ink-600">
                {selected.order.shippingCity}, {selected.order.shippingState}{' '}
                {selected.order.shippingPostal}
              </p>
              <p className="text-ink-600">{selected.order.shippingCountry}</p>
              <p className="text-ink-600">{selected.order.shippingPhone}</p>
            </div>

            <div className="rounded-xl border border-ink-100 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-500">Item Sale Total</span>
                <span className="font-medium">
                  {formatMoney(selected.lineTotal, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-amber-700">
                <span>Platform Commission ({selected.commissionRate}%)</span>
                <span>-{formatMoney(selected.commissionAmount, settings.currencySymbol)}</span>
              </div>
              <div className="flex justify-between border-t border-ink-100 pt-2 font-semibold text-emerald-700">
                <span>Your Net Earning</span>
                <span>{formatMoney(selected.sellerEarning, settings.currencySymbol)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
