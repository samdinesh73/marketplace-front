'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, ExternalLink, FileText, Plus, Search, Store, Trash2, X } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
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
  accountHolderName?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankIfscCode?: string | null;
  upiId?: string | null;
  gstNumber?: string | null;
  panNumber?: string | null;
  kycDocumentUrl?: string | null;
  kycStatus?: string;
  kycNotes?: string | null;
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

  const [kycSeller, setKycSeller] = useState<AdminSellerRow | null>(null);
  const [kycStatusInput, setKycStatusInput] = useState('PENDING');
  const [kycNotesInput, setKycNotesInput] = useState('');
  const [savingKyc, setSavingKyc] = useState(false);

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
    patch: {
      status?: SellerStatus;
      isVerified?: boolean;
      commissionRate?: number;
      kycStatus?: string;
      kycNotes?: string | null;
    }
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

  const openKycReview = (s: AdminSellerRow) => {
    setKycSeller(s);
    setKycStatusInput(s.kycStatus ?? 'PENDING');
    setKycNotesInput(s.kycNotes ?? '');
  };

  const handleSaveKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycSeller) return;
    setSavingKyc(true);
    try {
      await patchSeller(kycSeller.id, {
        kycStatus: kycStatusInput,
        kycNotes: kycNotesInput.trim() || null,
        ...(kycStatusInput === 'VERIFIED' ? { isVerified: true } : {}),
      });
      setKycSeller(null);
    } finally {
      setSavingKyc(false);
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
            placeholder="Search store or email..."
            className="input-field !pl-9"
          />
        </div>
      </div>

      <div className="rounded-xl border border-ink-100 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 bg-[#fafafb] text-[11px] font-medium uppercase tracking-wider text-ink-500">
              <th className="px-5 py-3.5">Store</th>
              <th className="px-4 py-3.5 text-center">Products</th>
              <th className="px-4 py-3.5">Commission</th>
              <th className="px-4 py-3.5 text-right">Sales</th>
              <th className="px-4 py-3.5">KYC</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-ink-500">
                  Loading sellers...
                </td>
              </tr>
            ) : sellers.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-ink-500">
                  No sellers found. Create one above or invite vendors to /seller/register.
                </td>
              </tr>
            ) : (
              sellers.map((s) => {
                const kyc = s.kycStatus ?? 'PENDING';
                const kycMeta =
                  kyc === 'VERIFIED'
                    ? { label: 'Verified', dot: 'bg-emerald-500', text: 'text-emerald-700' }
                    : kyc === 'SUBMITTED'
                      ? { label: 'In Review', dot: 'bg-sky-500', text: 'text-sky-700' }
                      : kyc === 'REJECTED'
                        ? { label: 'Rejected', dot: 'bg-rose-500', text: 'text-rose-700' }
                        : { label: 'Pending', dot: 'bg-amber-400', text: 'text-ink-600' };

                const statusDot =
                  s.status === 'APPROVED'
                    ? 'bg-emerald-500'
                    : s.status === 'PENDING'
                      ? 'bg-amber-400'
                      : 'bg-rose-500';

                const initial = (s.storeName || 'S').trim().charAt(0).toUpperCase();

                return (
                  <tr key={s.id} className="hover:bg-[#fafafb] transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
                          {initial}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-ink-900 flex items-center gap-1.5 truncate">
                            {s.storeName}
                            {s.isVerified && (
                              <BadgeCheck
                                className="h-3.5 w-3.5 text-emerald-600 shrink-0"
                                aria-label="Verified seller"
                              />
                            )}
                          </p>
                          <p className="text-xs text-ink-500 truncate">
                            {s.user.name} · {s.user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center text-sm tabular-nums text-ink-700">
                      {s.productCount}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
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
                          className="w-14 rounded-md border border-ink-100 bg-white px-2 py-1 text-xs tabular-nums text-ink-900 focus:border-brand-600 focus:outline-none"
                        />
                        <span className="text-xs text-ink-400">%</span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <p className="text-sm font-medium tabular-nums text-ink-900">
                        {formatMoney(s.grossSales, settings.currencySymbol)}
                      </p>
                      <p className="text-[11px] tabular-nums text-ink-500">
                        Fee {formatMoney(s.platformCommission, settings.currencySymbol)}
                      </p>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openKycReview(s)}
                        className="group inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-medium hover:bg-slate-100 transition-colors"
                        title="Review payout & KYC details"
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${kycMeta.dot}`} />
                        <span className={kycMeta.text}>{kycMeta.label}</span>
                        <span className="text-[11px] text-ink-400 opacity-0 group-hover:opacity-100 transition-opacity">
                          View
                        </span>
                      </button>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 rounded-md border border-ink-100 bg-white px-2.5 py-1">
                        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${statusDot}`} />
                        <select
                          value={s.status}
                          onChange={(e) =>
                            patchSeller(s.id, { status: e.target.value as SellerStatus })
                          }
                          className="bg-transparent text-xs font-medium text-ink-800 focus:outline-none cursor-pointer pr-1"
                        >
                          <option value="APPROVED">Approved</option>
                          <option value="PENDING">Pending</option>
                          <option value="SUSPENDED">Suspended</option>
                        </select>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/stores/${s.storeSlug}`}
                          target="_blank"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-400 hover:bg-slate-100 hover:text-ink-900 transition-colors"
                          title="View storefront"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          title="Delete or suspend seller"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {kycSeller && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setKycSeller(null);
          }}
        >
          <form
            onSubmit={handleSaveKyc}
            className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  Payout &amp; KYC Review
                </p>
                <h2 className="font-serif text-2xl text-ink-900">{kycSeller.storeName}</h2>
                <p className="text-xs text-ink-500">
                  {kycSeller.user.name} • {kycSeller.user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKycSeller(null)}
                className="text-ink-500 hover:text-ink-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-brand-50/60 border border-ink-100 p-4 text-xs space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <span className="text-ink-500">Account Holder</span>
                <span className="font-semibold text-ink-900 text-right">
                  {kycSeller.accountHolderName || '—'}
                </span>
                <span className="text-ink-500">Bank Name</span>
                <span className="font-semibold text-ink-900 text-right">
                  {kycSeller.bankName || '—'}
                </span>
                <span className="text-ink-500">Account Number</span>
                <span className="font-mono font-semibold text-ink-900 text-right">
                  {kycSeller.bankAccountNumber || '—'}
                </span>
                <span className="text-ink-500">IFSC Code</span>
                <span className="font-mono font-semibold text-ink-900 text-right">
                  {kycSeller.bankIfscCode || '—'}
                </span>
                <span className="text-ink-500">UPI ID</span>
                <span className="font-mono font-semibold text-ink-900 text-right">
                  {kycSeller.upiId || '—'}
                </span>
                <span className="text-ink-500">GST Number</span>
                <span className="font-mono font-semibold text-ink-900 text-right">
                  {kycSeller.gstNumber || '—'}
                </span>
                <span className="text-ink-500">PAN Number</span>
                <span className="font-mono font-semibold text-ink-900 text-right">
                  {kycSeller.panNumber || '—'}
                </span>
              </div>

              {kycSeller.kycDocumentUrl ? (
                <div className="pt-2 border-t border-ink-100">
                  <a
                    href={resolveImageUrl(kycSeller.kycDocumentUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Open uploaded KYC document
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : (
                <p className="pt-2 border-t border-ink-100 text-ink-500">
                  No KYC document uploaded yet.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-700 mb-1">KYC Status</label>
              <select
                value={kycStatusInput}
                onChange={(e) => setKycStatusInput(e.target.value)}
                className="input-field"
              >
                <option value="PENDING">PENDING</option>
                <option value="SUBMITTED">SUBMITTED</option>
                <option value="VERIFIED">VERIFIED (also verifies seller badge)</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-700 mb-1">
                Review Notes (Visible to Seller)
              </label>
              <textarea
                rows={2}
                value={kycNotesInput}
                onChange={(e) => setKycNotesInput(e.target.value)}
                placeholder="Verification note or reason for rejection..."
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setKycSeller(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={savingKyc} className="btn-primary">
                {savingKyc ? 'Saving...' : 'Save KYC Review'}
              </button>
            </div>
          </form>
        </div>
      )}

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
