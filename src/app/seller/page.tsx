'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  DollarSign,
  ExternalLink,
  Package,
  Percent,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle } from '@/lib/format';
import { OrderStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

interface SellerDashboardData {
  seller: {
    id: number;
    storeName: string;
    storeSlug: string;
    status: string;
    isVerified: boolean;
    commissionRate: number;
  };
  kpis: {
    grossRevenue: number;
    platformCommission: number;
    netEarnings: number;
    unitsSold: number;
    totalOrders: number;
    totalProducts: number;
    activeProducts: number;
  };
  itemsByStatus: { status: OrderStatus; count: number }[];
  lowStockProducts: { id: number; name: string; sku: string; stock: number; price: number }[];
  recentItems: {
    id: number;
    orderNumber: string;
    createdAt: string;
    customerName: string;
    productName: string;
    variantName?: string | null;
    quantity: number;
    lineTotal: number;
    sellerEarning: number;
    commissionAmount: number;
    sellerStatus: OrderStatus;
  }[];
  topProducts: {
    productId: number;
    productName: string;
    unitsSold: number;
    revenue: number;
    netEarnings: number;
  }[];
  salesTrend: { date: string; revenue: number }[];
}

export default function SellerDashboardPage() {
  const { settings, notify } = useStore();
  const [data, setData] = useState<SellerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<SellerDashboardData>('/seller/dashboard');
      setData(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load seller dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const quickRestock = async (productId: number, currentStock: number) => {
    try {
      await apiRequest(`/seller/products/${productId}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock: currentStock + 15 }),
      });
      notify('Added +15 units to stock');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Restock failed', 'error');
    }
  };

  if (loading || !data) {
    return <div className="p-6 text-sm text-ink-500">Loading your store analytics...</div>;
  }

  const maxTrend = Math.max(1, ...data.salesTrend.map((d) => d.revenue));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Seller Control Center
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">{data.seller.storeName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/stores/${data.seller.storeSlug}`} className="btn-secondary">
            <ExternalLink className="h-4 w-4" /> Public Storefront
          </Link>
          <Link href="/seller/products" className="btn-secondary">
            Manage Products
          </Link>
          <Link href="/seller/orders" className="btn-primary">
            Fulfill Orders
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Net Earnings</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-semibold text-emerald-700">
            {formatMoney(data.kpis.netEarnings, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">After {data.seller.commissionRate}% fee</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Gross Sales</span>
            <DollarSign className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-2xl font-semibold text-ink-900">
            {formatMoney(data.kpis.grossRevenue, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">{data.kpis.unitsSold} units sold</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Platform Fee</span>
            <Percent className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-semibold text-ink-900">
            {formatMoney(data.kpis.platformCommission, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">{data.seller.commissionRate}% commission rate</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Orders</span>
            <ShoppingCart className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-2xl font-semibold text-ink-900">{data.kpis.totalOrders}</p>
          <p className="text-xs text-ink-500">Orders containing your items</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Products</span>
            <Package className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-2xl font-semibold text-ink-900">
            {data.kpis.activeProducts}
            <span className="text-base font-normal text-ink-300"> / {data.kpis.totalProducts}</span>
          </p>
          <p className="text-xs text-ink-500">Active listings</p>
        </div>
      </div>

      {/* Earnings Trend & Fulfillment Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-ink-100 bg-white p-6 space-y-5">
          <div>
            <h2 className="font-serif text-2xl text-ink-900">7-Day Net Earnings</h2>
            <p className="text-xs text-ink-500">Your daily payout after platform commission</p>
          </div>
          <div className="flex items-end gap-3 h-44 pt-4">
            {data.salesTrend.map((day) => {
              const heightPct = Math.max(6, Math.round((day.revenue / maxTrend) * 100));
              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                >
                  <span className="text-[10px] font-medium text-ink-500">
                    {day.revenue > 0 ? formatMoney(day.revenue, settings.currencySymbol) : ''}
                  </span>
                  <div
                    className="w-full max-w-[38px] rounded-t-lg bg-emerald-600 transition-all"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[11px] text-ink-500">{day.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-ink-100 bg-white p-6 space-y-5">
          <h2 className="font-serif text-2xl text-ink-900">Item Fulfillment</h2>
          <div className="space-y-2.5">
            {data.itemsByStatus.length === 0 ? (
              <p className="text-sm text-ink-500">No order items yet.</p>
            ) : (
              data.itemsByStatus.map((row) => (
                <div
                  key={row.status}
                  className="flex items-center justify-between rounded-xl border border-ink-100 px-3.5 py-2.5"
                >
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${orderStatusStyle(
                      row.status
                    )}`}
                  >
                    {row.status}
                  </span>
                  <span className="text-sm font-semibold text-ink-900">{row.count} items</span>
                </div>
              ))
            )}
          </div>

          {data.topProducts.length > 0 && (
            <div className="border-t border-ink-100 pt-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                Top Selling Products
              </h3>
              {data.topProducts.map((tp) => (
                <div key={tp.productId} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-900 truncate pr-2">{tp.productName}</span>
                  <span className="text-ink-500 shrink-0">
                    {tp.unitsSold} sold • {formatMoney(tp.netEarnings, settings.currencySymbol)} net
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock & Recent Items */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-ink-100 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="font-serif text-2xl text-ink-900">Low Stock Alerts</h2>
          </div>
          {data.lowStockProducts.length === 0 ? (
            <p className="text-sm text-ink-500">All active products are well stocked.</p>
          ) : (
            <div className="space-y-3">
              {data.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink-900 truncate">{p.name}</p>
                    <p className="text-xs text-ink-500 font-mono">
                      {p.sku} • <span className="text-amber-700 font-semibold">{p.stock} left</span>
                    </p>
                  </div>
                  <button
                    onClick={() => quickRestock(p.id, p.stock)}
                    className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                  >
                    +15 Stock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-ink-100 bg-white p-6 space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-ink-900">Recent Order Items</h2>
            <Link
              href="/seller/orders"
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Manage all
            </Link>
          </div>

          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 text-right">Net Earning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {data.recentItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-ink-500">
                    No orders received yet.
                  </td>
                </tr>
              ) : (
                data.recentItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-3 font-mono text-xs font-semibold text-ink-900">
                      {item.orderNumber}
                    </td>
                    <td className="py-3 pr-3 text-xs text-ink-700">
                      <p className="font-medium text-ink-900">{item.productName}</p>
                      <p className="text-[11px] text-ink-500">
                        Qty {item.quantity} • {item.customerName}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${orderStatusStyle(
                          item.sellerStatus
                        )}`}
                      >
                        {item.sellerStatus}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-xs text-ink-500">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="py-3 text-right font-semibold text-emerald-700">
                      {formatMoney(item.sellerEarning, settings.currencySymbol)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
