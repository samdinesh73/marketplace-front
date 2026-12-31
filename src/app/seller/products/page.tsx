'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  ImagePlus,
  Layers,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, getStoredToken, resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Category, Product, VariationAttribute } from '@/types';
import { useStore } from '@/context/StoreContext';
import { PaginationBar } from '@/components/PaginationBar';

interface VariantDraft {
  id?: number;
  attributeKey: string;
  name: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  imageUrl: string;
  isActive: boolean;
}

interface ProductFormState {
  id?: number;
  name: string;
  sku: string;
  description: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  imageUrl: string;
  gallery: string[];
  brand: string;
  categoryId: string;
  isActive: boolean;
  variants: VariantDraft[];
}

const emptyForm: ProductFormState = {
  name: '',
  sku: '',
  description: '',
  price: '',
  compareAtPrice: '',
  stock: '10',
  imageUrl: '/images/products/headphones.svg',
  gallery: ['/images/products/headphones.svg'],
  brand: '',
  categoryId: '',
  isActive: true,
  variants: [],
};

export default function SellerProductsPage() {
  const { user, settings, notify } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [attributes, setAttributes] = useState<VariationAttribute[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // CSV Import Modal
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvResult, setCsvResult] = useState<{
    importedCount: number;
    createdCount: number;
    updatedCount: number;
    skippedCount: number;
    errors: string[];
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (categoryFilter) qs.set('categoryId', categoryFilter);
      qs.set('page', String(page));
      qs.set('limit', String(limit));

      const [prodRes, catRes, attrRes] = await Promise.all([
        apiRequest<{
          products: Product[];
          pagination: { page: number; limit: number; total: number; totalPages: number };
        }>(`/seller/products?${qs.toString()}`),
        apiRequest<{ categories: Category[] }>('/seller/categories'),
        apiRequest<{ attributes: VariationAttribute[] }>('/seller/variations/attributes'),
      ]);
      setProducts(prodRes.products);
      setTotal(prodRes.pagination.total);
      setTotalPages(prodRes.pagination.totalPages);
      setCategories(catRes.categories);
      setAttributes(attrRes.attributes);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, page, limit, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const AUTO_CATEGORY_SLUGS = ['best-sellers', 'new-arrivals', 'todays-deals', 'clearance'];
  const assignableCategories = categories.filter((c) => !AUTO_CATEGORY_SLUGS.includes(c.slug));

  const openNew = () => {
    setForm({
      ...emptyForm,
      brand: user?.seller?.storeName ?? '',
      categoryId: assignableCategories[0] ? String(assignableCategories[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    const galleryList =
      Array.isArray(p.gallery) && p.gallery.length > 0
        ? p.gallery.filter((u): u is string => typeof u === 'string' && u.length > 0)
        : [p.imageUrl];
    setForm({
      id: p.id,
      name: p.name,
      sku: p.sku,
      description: p.description,
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
      stock: String(p.stock),
      imageUrl: p.imageUrl,
      gallery: galleryList,
      brand: p.brand ?? '',
      categoryId: String(p.categoryId),
      isActive: p.isActive,
      variants: (p.variants ?? []).map((v) => {
        const entry =
          v.attributes && Object.keys(v.attributes).length > 0
            ? Object.entries(v.attributes)[0]
            : ['Option', v.name];
        return {
          id: v.id,
          attributeKey: entry[0],
          name: String(entry[1] ?? v.name),
          sku: v.sku,
          price: String(v.price),
          compareAtPrice: v.compareAtPrice ? String(v.compareAtPrice) : '',
          stock: String(v.stock),
          imageUrl: v.imageUrl ?? '',
          isActive: v.isActive,
        };
      }),
    });
    setModalOpen(true);
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('images', f));
      const res = await apiRequest<{ urls: string[] }>('/seller/upload-multiple', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => {
        const nextGallery = Array.from(new Set([...prev.gallery, ...res.urls]));
        return {
          ...prev,
          imageUrl: prev.imageUrl || res.urls[0],
          gallery: nextGallery,
        };
      });
      notify(`Uploaded ${res.urls.length} image(s)`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const addVariantRow = () => {
    const defaultAttr = attributes[0]?.name ?? 'Option';
    const nextIdx = form.variants.length + 1;
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          attributeKey: defaultAttr,
          name: '',
          sku: `${prev.sku || 'SKU'}-V${nextIdx}`,
          price: prev.price || '0',
          compareAtPrice: prev.compareAtPrice || '',
          stock: prev.stock || '5',
          imageUrl: '',
          isActive: true,
        },
      ],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const gallery = Array.from(
        new Set([form.imageUrl.trim(), ...form.gallery.map((u) => u.trim())].filter(Boolean))
      );
      const payload = {
        name: form.name,
        sku: form.sku,
        description: form.description,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        stock: Number(form.stock),
        imageUrl: form.imageUrl.trim() || gallery[0] || '/images/products/headphones.svg',
        gallery,
        brand: form.brand || null,
        categoryId: Number(form.categoryId),
        isActive: form.isActive,
        variants: form.variants
          .filter((v) => v.name.trim() && v.sku.trim())
          .map((v) => ({
            ...(v.id ? { id: v.id } : {}),
            name: v.name.trim(),
            attributes: { [v.attributeKey || 'Option']: v.name.trim() },
            sku: v.sku.trim(),
            price: Number(v.price || form.price),
            compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
            stock: Number(v.stock || 0),
            imageUrl: v.imageUrl.trim() || null,
            isActive: v.isActive,
          })),
      };

      if (form.id) {
        await apiRequest(`/seller/products/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Product updated');
      } else {
        await apiRequest('/seller/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Product created in your store');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}" from your store?`)) return;
    try {
      const res = await apiRequest<{ archived?: boolean; message?: string }>(
        `/seller/products/${p.id}`,
        { method: 'DELETE' }
      );
      notify(res.message ?? 'Product deleted');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleDownloadSampleCsv = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api';
      const token = getStoredToken();
      const response = await fetch(`${apiUrl}/seller/products/sample-csv`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Could not download sample CSV');
      const csvText = await response.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sample-products-import.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Downloaded sample-products-import.csv');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not download sample CSV', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (categoryFilter) qs.set('categoryId', categoryFilter);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api';
      const token = getStoredToken();
      const response = await fetch(`${apiUrl}/seller/products/export-csv?${qs.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to export products CSV');
      const csvText = await response.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `my-products-export-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify(`Exported ${total} product(s) to CSV`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed', 'error');
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) {
      notify('Please choose a CSV file to upload', 'error');
      return;
    }
    setImportingCsv(true);
    setCsvResult(null);
    try {
      const body = new FormData();
      body.append('file', csvFile);
      const res = await apiRequest<{
        importedCount: number;
        createdCount: number;
        updatedCount: number;
        skippedCount: number;
        errors: string[];
      }>('/seller/products/import-csv', {
        method: 'POST',
        body,
      });
      setCsvResult(res);
      notify(
        `Imported ${res.importedCount} product(s) (${res.createdCount} new, ${res.updatedCount} updated)`
      );
      setPage(1);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'CSV import failed', 'error');
    } finally {
      setImportingCsv(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Store Catalog
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">My Products</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={total === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button type="button" onClick={handleDownloadSampleCsv} className="btn-secondary">
            <Download className="h-4 w-4" /> Sample CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setCsvFile(null);
              setCsvResult(null);
              setCsvModalOpen(true);
            }}
            className="btn-secondary"
          >
            <FileSpreadsheet className="h-4 w-4" /> Import CSV
          </button>
          <button onClick={openNew} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border border-ink-100 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-300" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, SKU, brand..."
            className="input-field !pl-10"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="input-field w-full sm:w-52"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
              <th className="p-4">Product</th>
              <th className="p-4">SKU</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-ink-500">
                  Loading products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-ink-500">
                  No products yet. Click &ldquo;Add Product&rdquo; to list your first item.
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} className="hover:bg-brand-50/40">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(p.imageUrl)}
                        alt={p.name}
                        className="h-11 w-11 rounded-lg object-cover bg-brand-50 border border-ink-100"
                      />
                      <div>
                        <p className="font-semibold text-ink-900">{p.name}</p>
                        <p className="text-xs text-ink-500">
                          {p.brand || user?.seller?.storeName}
                          {(p.variants?.length ?? 0) > 0 && ` • ${p.variants!.length} variant(s)`}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-xs text-ink-700">{p.sku}</td>
                  <td className="p-4 text-xs text-ink-700">{p.category?.name}</td>
                  <td className="p-4 font-semibold text-ink-900">
                    {formatMoney(p.price, settings.currencySymbol)}
                  </td>
                  <td className="p-4">
                    <span
                      className={`text-xs font-semibold ${
                        p.stock <= 5 ? 'text-rose-700' : 'text-ink-800'
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        p.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-ink-100 text-ink-600'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Archived'}
                    </span>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1">
                    <Link
                      href={`/products/${p.slug}`}
                      target="_blank"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                      title="View Live"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => openEdit(p)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                      title="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <PaginationBar
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
        />
      </div>

      {/* CSV Bulk Import Modal */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  Bulk Upload
                </p>
                <h2 className="font-serif text-2xl text-ink-900">Import Products via CSV</h2>
              </div>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="text-ink-500 hover:text-ink-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border border-ink-100 bg-brand-50/70 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink-900 uppercase tracking-wider">
                  Supported CSV Columns
                </span>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" /> Download Sample CSV
                </button>
              </div>
              <p className="font-mono text-[11px] text-ink-700 break-words leading-relaxed">
                name, sku, category, price, compareAtPrice, stock, brand, imageUrl, gallery,
                description, isActive, variants
              </p>
              <p className="text-[11px] text-ink-500">
                • Matching SKUs in your store will be updated; new SKUs create new listings.
                <br />• Auto categories (Best Sellers, New Arrivals, Today&apos;s Deals, Clearance)
                cannot be assigned manually.
                <br />• Separate multiple gallery URLs or variants with{' '}
                <code className="font-mono">|</code> (e.g.{' '}
                <code className="font-mono">Weight:250g:SKU-250:349:25</code>).
              </p>
            </div>

            <form onSubmit={handleImportCsv} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1.5">
                  Select CSV File
                </label>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-lg border border-ink-100 bg-white p-2.5 text-xs text-ink-900 file:mr-3 file:rounded-md file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-700"
                />
              </div>

              {csvResult && (
                <div className="rounded-xl border border-ink-100 bg-white p-3.5 text-xs space-y-2">
                  <p className="font-semibold text-ink-900">
                    Done: {csvResult.createdCount} created, {csvResult.updatedCount} updated,{' '}
                    {csvResult.skippedCount} skipped
                  </p>
                  {csvResult.errors.length > 0 && (
                    <ul className="max-h-32 overflow-y-auto space-y-1 text-rose-700 text-[11px]">
                      {csvResult.errors.map((err, i) => (
                        <li key={i}>• {err}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-ink-100">
                <button
                  type="button"
                  onClick={() => setCsvModalOpen(false)}
                  className="btn-secondary rounded-lg"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={importingCsv || !csvFile}
                  className="btn-primary rounded-lg"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {importingCsv ? 'Importing...' : 'Upload & Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Slide-Up Bottom Sheet (matches product table width) */}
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
          aria-label={form.id ? 'Edit Product' : 'Add New Product'}
          className={`relative z-10 w-full max-w-7xl max-h-[92vh] flex flex-col rounded-t-2xl bg-white shadow-2xl transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
            modalOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          <div className="flex justify-center pt-2.5 pb-1 shrink-0">
            <span className="h-1 w-12 rounded-full bg-slate-200" />
          </div>

          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4 shrink-0">
            <h2 className="font-serif text-2xl text-ink-900">
              {form.id ? 'Edit Product' : 'Add New Product'}
            </h2>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close"
              className="p-1.5 text-ink-500 hover:bg-brand-50 hover:text-ink-900 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Product Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">SKU *</label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Category *
                </label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="input-field"
                >
                  {assignableCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-ink-500 mt-1">
                  Best Sellers, New Arrivals, Today&apos;s Deals &amp; Clearance update automatically.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Price *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Compare At Price (MRP)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.compareAtPrice}
                  onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Stock *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Brand</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            {/* Images */}
            <div className="rounded-2xl border border-ink-100 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-900 flex items-center gap-1.5">
                  <ImagePlus className="h-4 w-4 text-brand-600" /> Product Images
                </span>
                <label className="btn-secondary py-1.5 px-3 text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading...' : 'Upload Files'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleUploadImages}
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Or paste image URL..."
                  className="input-field py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newImageUrl.trim();
                    if (!trimmed) return;
                    setForm((prev) => ({
                      ...prev,
                      imageUrl: prev.imageUrl || trimmed,
                      gallery: Array.from(new Set([...prev.gallery, trimmed])),
                    }));
                    setNewImageUrl('');
                  }}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.gallery.map((url) => (
                  <div
                    key={url}
                    className={`relative h-16 w-16 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      form.imageUrl === url ? 'border-brand-600' : 'border-ink-100'
                    }`}
                    onClick={() => setForm((prev) => ({ ...prev, imageUrl: url }))}
                    title="Click to set as main image"
                  >
                    <img src={resolveImageUrl(url)} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setForm((prev) => {
                          const next = prev.gallery.filter((u) => u !== url);
                          return {
                            ...prev,
                            gallery: next,
                            imageUrl:
                              prev.imageUrl === url
                                ? next[0] || '/images/products/headphones.svg'
                                : prev.imageUrl,
                          };
                        });
                      }}
                      className="absolute right-0.5 top-0.5 h-5 w-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Variants */}
            <div className="rounded-2xl border border-ink-100 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-900 flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-brand-600" /> Variants (Optional)
                </span>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Variant
                </button>
              </div>
              {form.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
                  <div>
                    <label className="text-[10px] text-ink-500">Attribute</label>
                    <input
                      value={v.attributeKey}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...v, attributeKey: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      placeholder="Color"
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-ink-500">Value</label>
                    <input
                      value={v.name}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...v, name: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      placeholder="Black"
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-ink-500">SKU</label>
                    <input
                      value={v.sku}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...v, sku: e.target.value.toUpperCase() };
                        setForm({ ...form, variants: next });
                      }}
                      className="input-field py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-ink-500">Price</label>
                    <input
                      type="number"
                      step="0.01"
                      value={v.price}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...v, price: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-ink-500">Stock</label>
                    <input
                      type="number"
                      value={v.stock}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...v, stock: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        variants: form.variants.filter((_, i) => i !== idx),
                      })
                    }
                    className="btn-secondary py-1.5 px-2 text-xs text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm text-ink-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="rounded border-ink-300"
              />
              Product is active & visible in marketplace
            </label>

          </div>

          <div className="flex items-center justify-end gap-2 border-t border-ink-100 px-6 py-4 bg-white shrink-0">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : form.id ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
