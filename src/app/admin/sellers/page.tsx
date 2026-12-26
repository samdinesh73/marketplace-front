'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, ExternalLink, Plus, Search, Store, Trash2, X } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { SellerStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

interface AdminSellerRow {
  id: number;
  userId: number;
  storeName: string;
  storeSlug: string;
  description?: string | null;
  city?: string | null;
  country?: string | null;
  commissionRate: number;
  status: SellerStatus;
  isVerified: boolean;
  createdAt: string;
  user: { id: number; name: string; email: string; phone?: string | null; isActive: boolean };
  productCount: number;
  orderItemCount: number;
  grossSales: number;
  platformCommission: number;
  netEarnings: number;
  unitsSold: number;
}

const statusColors: Record<SellerStatus, string> = {
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  SUSPENDED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function AdminSellersPage() {
  const { settings, notify } = useStore();
  const [sellers, setSellers] = useState<AdminSellerRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('India');
  const [commissionRate, setCommissionRate] = useState(
    String(settings.defaultCommissionPercent ?? 10)
  );
  const [description, setDescription] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiRequest<{ sellers: AdminSellerRow[] }>(
        `/admin/sellers?${qs.toString()}`
      );
      setSellers(res.sellers);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load sellers', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const patchSeller = async (
    id: number,
    patch: { status?: SellerStatus; isVerified?: boolean; commissionRate?: number }
  ) => {
    try {
      await apiRequest(`/admin/sellers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      notify('Seller updated');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiRequest('/admin/sellers', {
        method: 'POST',
        body: JSON.stringify({
          name,
          storeName,
          email,
          password,
          phone: phone || null,
          city: city || null,
          country: country || null,
          description: description || null,
          commissionRate: Number(commissionRate || 10),
          status: 'APPROVED',
          isVerified,
        }),
      });
      notify(`Created seller account "${storeName}"`);
      setModalOpen(false);
      setName('');
      setStoreName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setCity('');
      setDescription('');
      setIsVerified(false);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create seller', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (s: AdminSellerRow) => {
    if (!window.confirm(`Delete or suspend seller "${s.storeName}"?`)) return;
    try {
      const res = await apiRequest<{ message?: string }>(`/admin/sellers/${s.id}`, {
        method: 'DELETE',
      });
      notify(res.message ?? 'Seller removed');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Multi-Vendor Control
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Sellers</h1>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Create Seller Account
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'APPROVED', 'PENDING', 'SUSPENDED'].map((s) => (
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
            placeholder="Store name or email..."
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
              <th className="p-4">Store & Credentials</th>
              <th className="p-4">Products</th>
              <th className="p-4">Commission</th>
              <th className="p-4">Gross Sales</th>
              <th className="p-4">Platform Fee</th>
              <th className="p-4">Verified</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-ink-500">
                  Loading sellers...
                </td>
              </tr>
            ) : sellers.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-ink-500">
                  No sellers found. Create one above or invite vendors to /seller/register.
                </td>
              </tr>
            ) : (
              sellers.map((s) => (
                <tr key={s.id} className="hover:bg-brand-50/40">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                        <Store className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="font-semibold text-ink-900 flex items-center gap-1">
                          {s.storeName}
                          {s.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />}
                        </p>
                        <p className="text-xs text-ink-500">
                          {s.user.name} • {s.user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-xs text-ink-700">{s.productCount}</td>
                  <td className="p-4">
                    <input
                      type="number"
                      min="0"
                      max="80"
                      step="0.5"
                      defaultValue={s.commissionRate}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val) && val !== s.commissionRate) {
                          patchSeller(s.id, { commissionRate: val });
                        }
                      }}
                      className="w-16 rounded-lg border border-ink-100 px-2 py-1 text-xs font-semibold"
                    />
                    <span className="ml-1 text-xs text-ink-500">%</span>
                  </td>
                  <td className="p-4 text-xs font-semibold text-ink-900">
                    {formatMoney(s.grossSales, settings.currencySymbol)}
                  </td>
                  <td className="p-4 text-xs font-semibold text-emerald-700">
                    {formatMoney(s.platformCommission, settings.currencySymbol)}
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => patchSeller(s.id, { isVerified: !s.isVerified })}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        s.isVerified
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-ink-100 text-ink-600'
                      }`}
                    >
                      {s.isVerified ? 'Verified' : 'Unverified'}
                    </button>
                  </td>
                  <td className="p-4">
                    <select
                      value={s.status}
                      onChange={(e) =>
                        patchSeller(s.id, { status: e.target.value as SellerStatus })
                      }
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusColors[s.status]}`}
                    >
                      <option value="APPROVED">APPROVED</option>
                      <option value="PENDING">PENDING</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1">
                    <Link
                      href={`/stores/${s.storeSlug}`}
                      target="_blank"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50"
                      title="View Storefront"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => handleDelete(s)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Delete or Suspend"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <h2 className="font-serif text-2xl text-ink-900">Create Seller Account</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-ink-500 hover:text-ink-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-ink-500">
              Provision individual login credentials for a new seller. They will sign in at{' '}
              <code className="font-mono">/login</code> and access their private dashboard at{' '}
              <code className="font-mono">/seller</code>.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Owner Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Store Name *
                </label>
                <input
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Login Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Initial Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Commission (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="80"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Country</label>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Store Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink-700">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
              />
              Mark as verified seller badge
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={creating} className="btn-primary">
                {creating ? 'Creating...' : 'Create Seller'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
