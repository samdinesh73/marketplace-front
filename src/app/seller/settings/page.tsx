'use client';

import React, { useEffect, useState } from 'react';
import { BadgeCheck, Upload } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { SellerSummary } from '@/types';
import { useStore } from '@/context/StoreContext';

export default function SellerSettingsPage() {
  const { refreshUser, notify } = useStore();
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [commissionRate, setCommissionRate] = useState(10);
  const [status, setStatus] = useState('APPROVED');
  const [isVerified, setIsVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<{ seller: SellerSummary & { address?: string; postalCode?: string } }>(
      '/seller/profile'
    )
      .then((res) => {
        const s = res.seller;
        setStoreName(s.storeName);
        setStoreSlug(s.storeSlug);
        setDescription(s.description ?? '');
        setLogoUrl(s.logoUrl ?? '');
        setBannerUrl(s.bannerUrl ?? '');
        setSupportEmail(s.supportEmail ?? '');
        setSupportPhone(s.supportPhone ?? '');
        setAddress(s.address ?? '');
        setCity(s.city ?? '');
        setState(s.state ?? '');
        setPostalCode(s.postalCode ?? '');
        setCountry(s.country ?? '');
        setCommissionRate(s.commissionRate ?? 10);
        setStatus(s.status ?? 'APPROVED');
        setIsVerified(s.isVerified);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const uploadSingle = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest<{ url: string }>('/seller/upload', {
        method: 'POST',
        body: fd,
      });
      setter(res.url);
      notify('Image uploaded');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/seller/profile', {
        method: 'PUT',
        body: JSON.stringify({
          storeName,
          description: description || null,
          logoUrl: logoUrl || null,
          bannerUrl: bannerUrl || null,
          supportEmail: supportEmail || null,
          supportPhone: supportPhone || null,
          address: address || null,
          city: city || null,
          state: state || null,
          postalCode: postalCode || null,
          country: country || null,
        }),
      });
      await refreshUser();
      notify('Store profile saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-ink-500">Loading store profile...</div>;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Branding & Contact
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1 flex items-center gap-2">
            Store Profile
            {isVerified && <BadgeCheck className="h-7 w-7 text-emerald-600" />}
          </h1>
        </div>
        <div className="text-right text-xs text-ink-500">
          <p>
            Status: <strong className="text-ink-900">{status}</strong>
          </p>
          <p>
            Commission Rate: <strong className="text-ink-900">{commissionRate}%</strong>
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-ink-100 bg-white p-6 sm:p-8 space-y-5"
      >
        {/* Logo & Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-ink-100 p-4 space-y-2">
            <p className="text-xs font-semibold text-ink-700">Store Logo</p>
            <div className="flex items-center gap-3">
              <img
                src={resolveImageUrl(logoUrl || '/images/products/headphones.svg')}
                alt="Logo"
                className="h-14 w-14 rounded-xl object-cover bg-brand-50 border border-ink-100"
              />
              <label className="btn-secondary py-1.5 px-3 text-xs cursor-pointer">
                <Upload className="h-3.5 w-3.5" /> Upload Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => uploadSingle(e, setLogoUrl)}
                />
              </label>
            </div>
          </div>
          <div className="rounded-xl border border-ink-100 p-4 space-y-2">
            <p className="text-xs font-semibold text-ink-700">Store Banner</p>
            <div className="flex items-center gap-3">
              <img
                src={resolveImageUrl(bannerUrl || '/images/products/keyboard.svg')}
                alt="Banner"
                className="h-14 w-24 rounded-xl object-cover bg-brand-50 border border-ink-100"
              />
              <label className="btn-secondary py-1.5 px-3 text-xs cursor-pointer">
                <Upload className="h-3.5 w-3.5" /> Upload Banner
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => uploadSingle(e, setBannerUrl)}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Store Name *</label>
            <input
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">
              Store URL Slug
            </label>
            <input disabled value={`/stores/${storeSlug}`} className="input-field opacity-70" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Support Email</label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Support Phone</label>
            <input
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink-700 mb-1">Address</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">City</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">State</label>
            <input
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Postal Code</label>
            <input
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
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
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Store Profile'}
        </button>
      </form>
    </div>
  );
}
