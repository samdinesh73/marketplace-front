'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronRight,
  Edit3,
  ExternalLink,
  ImagePlus,
  Package,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { Category, Product } from '@/types';
import { useStore } from '@/context/StoreContext';

const AUTO_BADGE_MAP: Record<string, { label: string; emptyTitle: string; emptyHint: string }> = {
  'best-sellers': {
    label: 'Auto: Top 20',
    emptyTitle: 'No completed sales yet',
    emptyHint: 'Top 20 best-selling products appear here automatically as orders are placed.',
  },
  'new-arrivals': {
    label: 'Auto: Last 2 Days',
    emptyTitle: 'No newly added products in the last 2 days',
    emptyHint: 'Any product added within the last 48 hours appears here automatically.',
  },
  'todays-deals': {
    label: 'Auto: New Offers',
    emptyTitle: 'No recently updated offers',
    emptyHint: 'Discounted products updated within the last 48 hours appear here automatically.',
  },
  clearance: {
    label: 'Auto: 65%+ Off',
    emptyTitle: 'No products with 65%+ discount',
    emptyHint: 'Products discounted 65% or more off MRP appear here automatically.',
  },
};

export default function AdminCategoriesPage() {
  const { settings, notify } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Linked Products Drawer State
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [drawerProducts, setDrawerProducts] = useState<Product[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerSearch, setDrawerSearch] = useState('');

  // Form Modal State
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/products/headphones.svg');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ categories: Category[] }>('/admin/categories');
      setCategories(res.categories);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedCategory) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCategory(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedCategory]);

  const openLinkedProducts = async (cat: Category) => {
    setSelectedCategory(cat);
    setDrawerSearch('');
    setDrawerLoading(true);
    try {
      const res = await apiRequest<{ products: Product[] }>(
        `/admin/products?categoryId=${cat.id}`
      );
      setDrawerProducts(res.products);
    } catch (err) {
      setDrawerProducts([]);
      notify(err instanceof Error ? err.message : 'Failed to load linked products', 'error');
    } finally {
      setDrawerLoading(false);
    }
  };

  const filteredDrawerProducts = useMemo(() => {
    const q = drawerSearch.trim().toLowerCase();
    if (!q) return drawerProducts;
    return drawerProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.seller?.storeName ?? '').toLowerCase().includes(q)
    );
  }, [drawerProducts, drawerSearch]);

  const openNew = () => {
    setEditId(null);
    setName('');
    setDescription('');
    setImageUrl('/images/products/headphones.svg');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditId(cat.id);
    setName(cat.name);
    setDescription(cat.description ?? '');
    setImageUrl(cat.imageUrl ?? '');
    setIsActive(cat.isActive);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('image', file);
      const res = await apiRequest<{ url: string }>('/admin/upload', {
        method: 'POST',
        body,
      });
      setImageUrl(res.url);
      notify('Category image uploaded');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        description: description || null,
        imageUrl: imageUrl.trim() || null,
        isActive,
      };
      if (editId) {
        await apiRequest(`/admin/categories/${editId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Category updated');
      } else {
        await apiRequest('/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Category created');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await apiRequest(`/admin/categories/${cat.id}`, { method: 'DELETE' });
      notify('Category deleted');
      if (selectedCategory?.id === cat.id) setSelectedCategory(null);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cannot delete category', 'error');
    }
  };

  const autoDrawerInfo = selectedCategory ? AUTO_BADGE_MAP[selectedCategory.slug] : undefined;
  const isBestSellersDrawer = selectedCategory?.slug === 'best-sellers';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Taxonomy
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Categories</h1>
          <p className="text-xs text-ink-500 mt-1">
            Click any category card to inspect its linked products.
          </p>
        </div>
        <button onClick={openNew} className="btn-primary">
          <Plus className="h-4 w-4" /> New Category
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <p className="text-sm text-ink-500">Loading categories...</p>
        ) : (
          categories.map((cat) => {
            const autoMeta = AUTO_BADGE_MAP[cat.slug];
            return (
              <div
                key={cat.id}
                role="button"
                tabIndex={0}
                onClick={() => openLinkedProducts(cat)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openLinkedProducts(cat);
                  }
                }}
                className="group cursor-pointer border border-ink-100 bg-white p-5 flex flex-col justify-between gap-4 hover:border-brand-600/60 hover:shadow-md transition-all"
              >
                <div className="flex items-start gap-3.5">
                  <img
                    src={cat.imageUrl ? resolveImageUrl(cat.imageUrl) : '/images/placeholder.png'}
                    alt={cat.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/images/placeholder.png';
                    }}
                    className="h-14 w-14 object-cover bg-brand-50 border border-ink-100 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-ink-900 truncate group-hover:text-brand-600 transition">
                        {cat.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                          cat.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-mono text-ink-300 truncate">{cat.slug}</p>
                      {autoMeta && (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider shrink-0">
                          {autoMeta.label}
                        </span>
                      )}
                    </div>
                    {cat.description && (
                      <p className="text-xs text-ink-500 mt-1 line-clamp-2">{cat.description}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-ink-100 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-ink-600 font-medium group-hover:text-brand-600 transition">
                    {cat._count?.products ?? 0} linked{' '}
                    {(cat._count?.products ?? 0) === 1 ? 'product' : 'products'}
                    <ChevronRight className="h-3.5 w-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="p-1.5 text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                      title="Edit Category"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-700"
                      title="Delete Category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Linked Products Slide-Over Drawer (Right -> Left) */}
      <div
        className={`fixed inset-0 z-[60] transition-[visibility] duration-300 ${
          selectedCategory ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
        }`}
        aria-hidden={!selectedCategory}
      >
        <div
          onClick={() => setSelectedCategory(null)}
          className={`absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] transition-opacity duration-300 ${
            selectedCategory ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label={selectedCategory ? `${selectedCategory.name} products` : 'Linked products'}
          className={`absolute inset-y-0 right-0 flex w-full max-w-lg flex-col bg-white shadow-2xl transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            selectedCategory ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="flex items-start justify-between gap-3 border-b border-ink-100 px-6 py-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {selectedCategory && (
                <img
                  src={
                    selectedCategory.imageUrl
                      ? resolveImageUrl(selectedCategory.imageUrl)
                      : '/images/placeholder.png'
                  }
                  alt={selectedCategory.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/images/placeholder.png';
                  }}
                  className="h-11 w-11 object-cover border border-ink-100 bg-brand-50 shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-serif text-2xl text-ink-900 truncate">
                    {selectedCategory?.name}
                  </h2>
                  {autoDrawerInfo && (
                    <span className="bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold uppercase shrink-0">
                      {autoDrawerInfo.label}
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-500">
                  {drawerLoading
                    ? 'Loading linked products...'
                    : `${drawerProducts.length} linked ${
                        drawerProducts.length === 1 ? 'product' : 'products'
                      }`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              aria-label="Close linked products"
              className="p-1.5 text-ink-500 hover:bg-brand-50 hover:text-ink-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Search inside drawer */}
          <div className="border-b border-ink-100 px-6 py-3 shrink-0 bg-brand-50/40">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-300" />
              <input
                type="text"
                value={drawerSearch}
                onChange={(e) => setDrawerSearch(e.target.value)}
                placeholder="Search by name, SKU, or seller..."
                className="input-field pl-9 py-2 text-xs"
              />
            </div>
          </div>

          {/* Products List */}
          <div className="flex-1 overflow-y-auto divide-y divide-ink-100">
            {drawerLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 bg-brand-50 animate-pulse" />
                ))}
              </div>
            ) : filteredDrawerProducts.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Package className="mx-auto h-8 w-8 text-ink-300 stroke-[1.5]" />
                <p className="text-sm font-medium text-ink-900">
                  {drawerSearch.trim()
                    ? 'No matching products in this category'
                    : autoDrawerInfo
                    ? autoDrawerInfo.emptyTitle
                    : 'No products linked to this category'}
                </p>
                <p className="text-xs text-ink-500">
                  {autoDrawerInfo
                    ? autoDrawerInfo.emptyHint
                    : 'Assign products to this category from the Products page.'}
                </p>
              </div>
            ) : (
              filteredDrawerProducts.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3.5 px-6 py-3.5 hover:bg-brand-50/50 transition"
                >
                  {isBestSellersDrawer && (
                    <span className="w-5 text-center text-xs font-bold text-ink-400 shrink-0">
                      #{idx + 1}
                    </span>
                  )}
                  <img
                    src={resolveImageUrl(p.imageUrl)}
                    alt={p.name}
                    className="h-12 w-12 object-cover border border-ink-100 bg-brand-50 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-900 truncate">{p.name}</p>
                    <p className="text-[11px] text-ink-500 truncate">
                      <span className="font-mono">{p.sku}</span>
                      {p.seller?.storeName ? ` • ${p.seller.storeName}` : ''}
                      {isBestSellersDrawer && p.unitsSold !== undefined
                        ? ` • ${p.unitsSold} sold`
                        : ''}
                      {selectedCategory?.slug === 'new-arrivals' && p.createdAt
                        ? ` • Added ${formatDate(p.createdAt)}`
                        : ''}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs font-bold text-ink-900">
                        {formatMoney(p.price, settings.currencySymbol)}
                      </span>
                      {p.discountPercent !== undefined && p.discountPercent > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-rose-50 text-rose-700">
                          {p.discountPercent}% OFF
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 ${
                          p.stock <= 5
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-brand-50 text-ink-600'
                        }`}
                      >
                        Stock: {p.stock}
                      </span>
                      {!p.isActive && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-stone-100 text-stone-600">
                          Archived
                        </span>
                      )}
                    </div>
                  </div>
                  <Link
                    href={`/products/${p.slug}`}
                    target="_blank"
                    className="p-2 text-ink-400 hover:bg-white hover:text-brand-600 border border-transparent hover:border-ink-100 shrink-0"
                    title="View on Storefront"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </div>
              ))
            )}
          </div>

          {/* Drawer Footer */}
          {selectedCategory && (
            <div className="flex items-center justify-between gap-3 border-t border-ink-100 px-6 py-4 bg-white shrink-0">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="btn-secondary"
              >
                Close
              </button>
              <Link
                href={`/admin/products?categoryId=${selectedCategory.id}`}
                className="btn-primary"
              >
                Manage in Products <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </aside>
      </div>

      {/* Create / Edit Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <h2 className="font-serif text-2xl text-ink-900">
                {editId ? 'Edit Category' : 'New Category'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-ink-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="border border-ink-100 bg-brand-50/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-900">
                    Category Image &amp; Preview
                  </span>
                  <label className="btn-primary cursor-pointer py-2 px-3">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-4">
                  <div className="h-24 w-24 border border-ink-100 bg-white overflow-hidden shrink-0">
                    {imageUrl.trim() ? (
                      <img
                        src={resolveImageUrl(imageUrl)}
                        alt="Category preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center text-[10px] text-ink-300">
                        <ImagePlus className="h-5 w-5 mb-1" />
                        No image
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="/uploads/... or https://..."
                      className="input-field"
                    />
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="text-xs text-rose-700 hover:underline"
                      >
                        Clear image
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Visible on storefront
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-ink-100">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
