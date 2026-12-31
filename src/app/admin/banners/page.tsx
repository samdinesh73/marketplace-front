'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { Banner } from '@/types';
import { useStore } from '@/context/StoreContext';

interface BannerFormState {
  id?: number;
  title: string;
  subtitle: string;
  badge: string;
  imageUrl: string;
  mobileImageUrl: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  showTextOverlay: boolean;
  sortOrder: string;
  isActive: boolean;
}

const emptyForm: BannerFormState = {
  title: '',
  subtitle: '',
  badge: '',
  imageUrl: '',
  mobileImageUrl: '',
  ctaLabel: 'Shop Now',
  ctaHref: '/shop',
  secondaryCtaLabel: '',
  secondaryCtaHref: '',
  showTextOverlay: true,
  sortOrder: '0',
  isActive: true,
};

export default function AdminBannersPage() {
  const { notify } = useStore();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BannerFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ banners: Banner[] }>('/admin/banners');
      setBanners(res.banners);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load banners', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  const openNew = () => {
    setForm({
      ...emptyForm,
      sortOrder: String(banners.length),
    });
    setModalOpen(true);
  };

  const openEdit = (b: Banner) => {
    setForm({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle ?? '',
      badge: b.badge ?? '',
      imageUrl: b.imageUrl,
      mobileImageUrl: b.mobileImageUrl ?? '',
      ctaLabel: b.ctaLabel ?? '',
      ctaHref: b.ctaHref ?? '',
      secondaryCtaLabel: b.secondaryCtaLabel ?? '',
      secondaryCtaHref: b.secondaryCtaHref ?? '',
      showTextOverlay: b.showTextOverlay,
      sortOrder: String(b.sortOrder),
      isActive: b.isActive,
    });
    setModalOpen(true);
  };

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'imageUrl' | 'mobileImageUrl'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const setBusy = field === 'imageUrl' ? setUploadingDesktop : setUploadingMobile;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest<{ url: string }>('/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => ({ ...prev, [field]: res.url }));
      notify(field === 'imageUrl' ? 'Desktop banner uploaded' : 'Mobile banner uploaded');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.imageUrl.trim()) {
      notify('Please upload or provide a desktop banner image URL', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || null,
        badge: form.badge.trim() || null,
        imageUrl: form.imageUrl.trim(),
        mobileImageUrl: form.mobileImageUrl.trim() || null,
        ctaLabel: form.ctaLabel.trim() || null,
        ctaHref: form.ctaHref.trim() || null,
        secondaryCtaLabel: form.secondaryCtaLabel.trim() || null,
        secondaryCtaHref: form.secondaryCtaHref.trim() || null,
        showTextOverlay: form.showTextOverlay,
        sortOrder: Number(form.sortOrder || 0),
        isActive: form.isActive,
      };

      if (form.id) {
        await apiRequest(`/admin/banners/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Banner updated');
      } else {
        await apiRequest('/admin/banners', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Banner added to homepage carousel');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save banner', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (b: Banner) => {
    try {
      await apiRequest(`/admin/banners/${b.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: b.title,
          subtitle: b.subtitle ?? null,
          badge: b.badge ?? null,
          imageUrl: b.imageUrl,
          mobileImageUrl: b.mobileImageUrl ?? null,
          ctaLabel: b.ctaLabel ?? null,
          ctaHref: b.ctaHref ?? null,
          secondaryCtaLabel: b.secondaryCtaLabel ?? null,
          secondaryCtaHref: b.secondaryCtaHref ?? null,
          showTextOverlay: b.showTextOverlay,
          sortOrder: b.sortOrder,
          isActive: !b.isActive,
        }),
      });
      notify(b.isActive ? 'Banner hidden from homepage' : 'Banner is now live');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleDelete = async (b: Banner) => {
    if (!window.confirm(`Delete banner "${b.title}"?`)) return;
    try {
      await apiRequest(`/admin/banners/${b.id}`, { method: 'DELETE' });
      notify('Banner deleted');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete banner', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Homepage Merchandising
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Carousel Banners</h1>
          <p className="text-xs text-ink-500 mt-1">
            Add desktop &amp; mobile banners for the homepage hero slider. Lower sort order appears
            first.
          </p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Banner
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-64 rounded-2xl border border-ink-100 bg-white animate-pulse" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <div className="rounded-2xl border border-ink-100 bg-white p-14 text-center space-y-3">
          <ImagePlus className="mx-auto h-9 w-9 text-ink-300 stroke-[1.5]" />
          <p className="text-sm font-semibold text-ink-900">No custom banners uploaded yet</p>
          <p className="text-xs text-ink-500 max-w-md mx-auto">
            The homepage displays the default carousel until you add your first banner here.
            Recommended desktop size: <strong>1440 × 520 px</strong>.
          </p>
          <button onClick={openNew} className="btn-primary mt-2">
            <Plus className="h-4 w-4" /> Upload First Banner
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {banners.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-ink-100 bg-white overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[16/6.5] bg-slate-100 overflow-hidden">
                <img
                  src={resolveImageUrl(b.imageUrl)}
                  alt={b.title}
                  className="h-full w-full object-cover"
                />
                {b.showTextOverlay && (
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/65 via-slate-950/30 to-transparent p-5 flex flex-col justify-center">
                    {b.badge && (
                      <span className="self-start rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase text-orange-600 mb-1.5">
                        {b.badge}
                      </span>
                    )}
                    <p className="text-lg font-bold text-white leading-tight line-clamp-2 max-w-xs">
                      {b.title}
                    </p>
                    {b.ctaLabel && (
                      <span className="mt-2 self-start rounded-md bg-orange-500 px-3 py-1 text-[10px] font-semibold text-white">
                        {b.ctaLabel}
                      </span>
                    )}
                  </div>
                )}

                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    b.isActive
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-800/80 text-slate-100'
                  }`}
                >
                  {b.isActive ? 'Live' : 'Hidden'}
                </span>
              </div>

              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-900 truncate">{b.title}</p>
                  <p className="text-[11px] text-ink-500 truncate">
                    Order: <strong>{b.sortOrder}</strong>
                    {b.ctaHref ? ` • Link: ${b.ctaHref}` : ''}
                    {b.mobileImageUrl ? ' • Custom mobile image' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive(b)}
                    className="p-2 rounded-lg text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                    title={b.isActive ? 'Hide banner' : 'Show banner'}
                  >
                    {b.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className="p-2 rounded-lg text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                    title="Edit banner"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    className="p-2 rounded-lg text-ink-400 hover:bg-rose-50 hover:text-rose-700"
                    title="Delete banner"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slide-Up Add / Edit Banner Sheet */}
      <div
        className={`fixed inset-y-0 right-0 left-0 lg:left-64 z-[60] flex items-end justify-center px-4 sm:px-8 transition-[visibility] duration-300 ${
          modalOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
        aria-hidden={!modalOpen}
      >
        <div
          onClick={() => setModalOpen(false)}
          className={`fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] transition-opacity duration-300 ${
            modalOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <form
          onSubmit={handleSave}
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? 'Edit Banner' : 'Add Banner'}
          className={`relative z-10 w-full max-w-7xl max-h-[92vh] flex flex-col rounded-t-2xl bg-white shadow-2xl transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            modalOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          <div className="flex justify-center pt-2.5 pb-1 shrink-0">
            <span className="h-1 w-12 rounded-full bg-slate-200" />
          </div>

          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4 shrink-0">
            <h2 className="font-serif text-2xl text-ink-900">
              {form.id ? 'Edit Banner' : 'Add Carousel Banner'}
            </h2>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="p-1.5 text-ink-500 hover:bg-brand-50 hover:text-ink-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Image Uploads */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-ink-100 bg-brand-50/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-900">
                      Desktop Banner Image *
                    </p>
                    <p className="text-[11px] text-ink-500">Recommended: 1440 × 520 px</p>
                  </div>
                  <label className="btn-primary cursor-pointer py-2 px-3">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingDesktop ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUpload(e, 'imageUrl')}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="aspect-[16/6] rounded-lg border border-ink-100 bg-white overflow-hidden flex items-center justify-center">
                  {form.imageUrl ? (
                    <img
                      src={resolveImageUrl(form.imageUrl)}
                      alt="Desktop preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-ink-400">Upload or paste image URL</span>
                  )}
                </div>

                <input
                  required
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="/uploads/... or https://..."
                  className="input-field rounded-lg"
                />
              </div>

              <div className="rounded-xl border border-ink-100 bg-brand-50/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-ink-900">
                      Mobile Banner Image (Optional)
                    </p>
                    <p className="text-[11px] text-ink-500">Recommended: 800 × 600 px</p>
                  </div>
                  <label className="btn-secondary cursor-pointer py-2 px-3">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingMobile ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUpload(e, 'mobileImageUrl')}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="aspect-[16/6] rounded-lg border border-ink-100 bg-white overflow-hidden flex items-center justify-center">
                  {form.mobileImageUrl ? (
                    <img
                      src={resolveImageUrl(form.mobileImageUrl)}
                      alt="Mobile preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-ink-400">Uses desktop banner if left empty</span>
                  )}
                </div>

                <input
                  value={form.mobileImageUrl}
                  onChange={(e) => setForm({ ...form, mobileImageUrl: e.target.value })}
                  placeholder="Optional mobile image URL..."
                  className="input-field rounded-lg"
                />
              </div>
            </div>

            {/* Banner Content */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Mega Weekend Electronics Sale"
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Badge (Optional)
                </label>
                <input
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  placeholder="Limited Time Offer"
                  className="input-field rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Subtitle (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="Up to 50% off headphones, keyboards, and smart devices from verified sellers."
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Primary Button Label
                </label>
                <input
                  value={form.ctaLabel}
                  onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                  placeholder="Shop Deals"
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Primary Button Link
                </label>
                <input
                  value={form.ctaHref}
                  onChange={(e) => setForm({ ...form, ctaHref: e.target.value })}
                  placeholder="/shop?category=todays-deals"
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Secondary Button Label (Optional)
                </label>
                <input
                  value={form.secondaryCtaLabel}
                  onChange={(e) => setForm({ ...form, secondaryCtaLabel: e.target.value })}
                  placeholder="Explore Stores"
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Secondary Button Link (Optional)
                </label>
                <input
                  value={form.secondaryCtaHref}
                  onChange={(e) => setForm({ ...form, secondaryCtaHref: e.target.value })}
                  placeholder="/stores"
                  className="input-field rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Sort Order (0 shows first)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                  className="input-field rounded-lg"
                />
              </div>
              <div className="flex flex-wrap items-center gap-6 pt-5 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.showTextOverlay}
                    onChange={(e) => setForm({ ...form, showTextOverlay: e.target.checked })}
                  />
                  Show text &amp; buttons over image
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active on Homepage
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-ink-100 px-6 py-4 bg-white shrink-0">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : form.id ? 'Save Banner' : 'Add Banner'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
