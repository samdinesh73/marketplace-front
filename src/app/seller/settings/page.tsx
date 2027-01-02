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
  const [accountHolderName, setAccountHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfscCode, setBankIfscCode] = useState('');
  const [upiId, setUpiId] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [kycDocumentUrl, setKycDocumentUrl] = useState('');
  const [kycStatus, setKycStatus] = useState('PENDING');
  const [kycNotes, setKycNotes] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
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
        setAccountHolderName(s.accountHolderName ?? '');
        setBankName(s.bankName ?? '');
        setBankAccountNumber(s.bankAccountNumber ?? '');
        setBankIfscCode(s.bankIfscCode ?? '');
        setUpiId(s.upiId ?? '');
        setGstNumber(s.gstNumber ?? '');
        setPanNumber(s.panNumber ?? '');
        setKycDocumentUrl(s.kycDocumentUrl ?? '');
        setKycStatus(s.kycStatus ?? 'PENDING');
        setKycNotes(s.kycNotes ?? '');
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

  const uploadKycDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('document', file);
      const res = await apiRequest<{ url: string }>('/seller/upload-document', {
        method: 'POST',
        body: fd,
      });
      setKycDocumentUrl(res.url);
      notify('KYC document uploaded');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Document upload failed', 'error');
    } finally {
      setUploadingDoc(false);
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
          accountHolderName: accountHolderName || null,
          bankName: bankName || null,
          bankAccountNumber: bankAccountNumber || null,
          bankIfscCode: bankIfscCode || null,
          upiId: upiId || null,
          gstNumber: gstNumber || null,
          panNumber: panNumber || null,
          kycDocumentUrl: kycDocumentUrl || null,
        }),
      });
      await refreshUser();
      const refreshed = await apiRequest<{ seller: SellerSummary }>('/seller/profile');
      setKycStatus(refreshed.seller.kycStatus ?? 'PENDING');
      notify('Store profile & payout details saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-ink-500">Loading store profile...</div>;
  }

  const kycMeta =
    kycStatus === 'VERIFIED'
      ? { label: 'Verified', dot: 'bg-emerald-500', text: 'text-emerald-700' }
      : kycStatus === 'SUBMITTED'
        ? { label: 'In Review', dot: 'bg-sky-500', text: 'text-sky-700' }
        : kycStatus === 'REJECTED'
          ? { label: 'Rejected', dot: 'bg-rose-500', text: 'text-rose-700' }
          : { label: 'Pending', dot: 'bg-amber-400', text: 'text-ink-600' };

  return (
    <form onSubmit={handleSave} className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink-900 flex items-center gap-2">
            Store Profile
            {isVerified && <BadgeCheck className="h-6 w-6 text-emerald-600" />}
          </h1>
          <p className="text-xs text-ink-500 mt-1">
            Status: <span className="font-medium text-ink-800">{status}</span> · Commission:{' '}
            <span className="font-medium text-ink-800">{commissionRate}%</span>
          </p>
        </div>

        <button type="submit" disabled={saving} className="btn-primary rounded-lg">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Two-Column Layout: Store Details | KYC & Payout Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Column 1: Store Details */}
        <section className="lg:col-span-7 rounded-xl border border-ink-100 bg-white divide-y divide-ink-100">
          <div className="px-6 py-4">
            <h2 className="text-base font-semibold text-ink-900">Store Details</h2>
            <p className="text-xs text-ink-500 mt-0.5">
              Visible to shoppers on your storefront and product pages.
            </p>
          </div>

          <div className="p-6 space-y-5">
            {/* Logo & Banner */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-ink-100 p-3.5 space-y-2.5">
                <p className="text-xs font-medium text-ink-700">Store Logo</p>
                <div className="flex items-center gap-3">
                  <img
                    src={resolveImageUrl(logoUrl || '/images/products/headphones.svg')}
                    alt="Store logo"
                    className="h-12 w-12 rounded-lg object-cover bg-slate-50 border border-ink-100"
                  />
                  <label className="rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                    <Upload className="h-3.5 w-3.5" /> Upload
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => uploadSingle(e, setLogoUrl)}
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-lg border border-ink-100 p-3.5 space-y-2.5">
                <p className="text-xs font-medium text-ink-700">Store Banner</p>
                <div className="flex items-center gap-3">
                  <img
                    src={resolveImageUrl(bannerUrl || '/images/products/keyboard.svg')}
                    alt="Store banner"
                    className="h-12 w-20 rounded-lg object-cover bg-slate-50 border border-ink-100"
                  />
                  <label className="rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                    <Upload className="h-3.5 w-3.5" /> Upload
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => uploadSingle(e, setBannerUrl)}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">Store Name *</label>
                <input
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">
                  Store URL Slug
                </label>
                <input
                  disabled
                  value={`/stores/${storeSlug}`}
                  className="input-field rounded-lg opacity-65 bg-slate-50"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">
                  Support Phone
                </label>
                <input
                  value={supportPhone}
                  onChange={(e) => setSupportPhone(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-ink-700 mb-1">Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">State</label>
                <input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">Postal Code</label>
                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">Country</label>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="input-field rounded-lg"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Column 2: Payout & KYC Details */}
        <section className="lg:col-span-5 rounded-xl border border-ink-100 bg-white divide-y divide-ink-100 lg:sticky lg:top-6">
          <div className="px-6 py-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink-900">KYC &amp; Payout Details</h2>
              <p className="text-xs text-ink-500 mt-0.5">
                Private bank and tax info for payouts. Never shown publicly.
              </p>
            </div>
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 pt-0.5 ${kycMeta.text}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${kycMeta.dot}`} />
              {kycMeta.label}
            </span>
          </div>

          <div className="p-6 space-y-4">
            {kycNotes && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <strong className="font-semibold">Admin note:</strong> {kycNotes}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">
                  Account Holder Name
                </label>
                <input
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="Name as on bank passbook"
                  className="input-field rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">Bank Name</label>
                <input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. HDFC Bank"
                  className="input-field rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-700 mb-1">
                    Account Number
                  </label>
                  <input
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value)}
                    placeholder="Account number"
                    className="input-field rounded-lg font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-700 mb-1">IFSC Code</label>
                  <input
                    value={bankIfscCode}
                    onChange={(e) => setBankIfscCode(e.target.value.toUpperCase())}
                    placeholder="HDFC0001234"
                    className="input-field rounded-lg font-mono text-xs uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-700 mb-1">
                  UPI ID (Optional)
                </label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="store@upi"
                  className="input-field rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-700 mb-1">
                    GST Number (Optional)
                  </label>
                  <input
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                    placeholder="22AAAAA0000A1Z5"
                    className="input-field rounded-lg font-mono text-xs uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-700 mb-1">
                    PAN Number (Optional)
                  </label>
                  <input
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    placeholder="ABCDE1234F"
                    className="input-field rounded-lg font-mono text-xs uppercase"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-dashed border-ink-200 bg-[#fafafb] p-3.5 space-y-2">
                <p className="text-xs font-medium text-ink-700">
                  KYC Document (PDF, JPG, PNG, or WebP)
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingDoc ? 'Uploading...' : kycDocumentUrl ? 'Replace Document' : 'Upload Document'}
                    <input
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      onChange={uploadKycDocument}
                      className="hidden"
                    />
                  </label>
                  {kycDocumentUrl && (
                    <a
                      href={resolveImageUrl(kycDocumentUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-brand-600 hover:underline truncate"
                    >
                      View uploaded document
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 py-4 bg-[#fafafb] flex items-center justify-end rounded-b-xl">
            <button type="submit" disabled={saving} className="btn-primary rounded-lg w-full sm:w-auto">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}
