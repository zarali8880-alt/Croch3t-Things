import React, { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  Edit,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStorefront } from '../../context/StorefrontContext';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';

interface AdminProductRow {
  id: number;
  slug: string;
  sku: string;
  nameEn: string;
  categoryId: number;
  categoryName: string;
  price: number;
  salePrice: number | null;
  stockQuantity: number;
  availabilityStatus: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  images: Array<{ image_url: string }>;
}

export const AdminProductsPage: React.FC = () => {
  const { hasPermission } = useAdminAuth();
  const { refresh: refreshStorefront } = useStorefront();
  const [searchParams] = useSearchParams();

  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name_en: string; slug: string }>>([]);
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [categoryId, setCategoryId] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [statusMsg, setStatusMsg] = useState('');

  const load = async () => {
    const qs = new URLSearchParams({ q, stock: stockFilter, sort });
    if (categoryId) qs.set('categoryId', categoryId);
    const [pRes, cRes] = await Promise.all([
      adminFetch<{ products: AdminProductRow[] }>(`/api/admin/products?${qs.toString()}`),
      adminFetch<{ categories: Array<{ id: number; name_en: string; slug: string }> }>('/api/admin/categories'),
    ]);
    setProducts(pRes.products);
    setCategories(cRes.categories);
  };

  useEffect(() => {
    void load();
  }, [q, categoryId, stockFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(products.length / pageSize));
  const paged = products.slice((page - 1) * pageSize, page * pageSize);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulk = async (action: 'activate' | 'deactivate' | 'feature' | 'delete') => {
    if (selectedIds.length === 0) return;
    if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected product(s)?`)) return;
    await adminFetch('/api/admin/products/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids: selectedIds, action }),
    });
    setSelectedIds([]);
    setStatusMsg(`Bulk action "${action}" completed.`);
    await load();
    await refreshStorefront();
  };

  const handleDuplicate = async (id: number) => {
    await adminFetch(`/api/admin/products/${id}/duplicate`, { method: 'POST' });
    setStatusMsg('Product duplicated.');
    await load();
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Delete "${name}" permanently?`)) return;
    await adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    setStatusMsg(`Deleted "${name}".`);
    await load();
    await refreshStorefront();
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'SKU', 'Name', 'Slug', 'Category', 'Price', 'SalePrice', 'Stock', 'Status', 'Active'];
    const rows = products.map((p) =>
      [p.id, p.sku, `"${p.nameEn.replace(/"/g, '""')}"`, p.slug, p.categoryName, p.price, p.salePrice ?? '', p.stockQuantity, p.availabilityStatus, p.isActive].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `croch3t-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : parsed.items;
      const res = await adminFetch<{ imported: number }>('/api/admin/products/import', {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
      setStatusMsg(`Imported ${res.imported} product(s).`);
      await load();
      await refreshStorefront();
    } catch {
      setStatusMsg('Import failed: supply valid JSON array of { nameEn, slug, sku, categorySlug, price, stockQuantity }.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <AdminLayout title="Products">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#713B13] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, SKU..."
              className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] pl-9 pr-3 py-2 text-xs sm:text-sm"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-xs sm:text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_en}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-xs sm:text-sm"
          >
            <option value="all">All Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-xs sm:text-sm"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price Low-High</option>
            <option value="price_desc">Price High-Low</option>
            <option value="name">Name A-Z</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-xs font-medium text-[#48270F] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          {hasPermission('products.create') && (
            <>
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-xs font-medium text-[#48270F] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
                <input type="file" accept="application/json" onChange={handleImportJson} className="sr-only" />
              </label>

              <Link
                to="/admin/products/new"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] px-4 py-2 text-xs sm:text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {statusMsg}
        </div>
      )}

      {selectedIds.length > 0 && hasPermission('products.edit') && (
        <div className="mb-4 rounded-xl bg-[#48270F] text-[#FFFCF8] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>{selectedIds.length} selected</span>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => handleBulk('activate')} className="px-3 py-1 rounded-lg bg-[#713B13] cursor-pointer">
              Activate
            </button>
            <button type="button" onClick={() => handleBulk('deactivate')} className="px-3 py-1 rounded-lg bg-[#713B13] cursor-pointer">
              Deactivate
            </button>
            <button type="button" onClick={() => handleBulk('feature')} className="px-3 py-1 rounded-lg bg-[#713B13] cursor-pointer">
              Mark Featured
            </button>
            {hasPermission('products.delete') && (
              <button type="button" onClick={() => handleBulk('delete')} className="px-3 py-1 rounded-lg bg-red-700 cursor-pointer">
                Delete Selected
              </button>
            )}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F8EDE3] text-[#48270F] border-b border-[#E2CBB6]">
            <tr>
              <th className="p-3 w-10">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={paged.length > 0 && paged.every((p) => selectedIds.includes(p.id))}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? paged.map((p) => p.id) : [])
                  }
                />
              </th>
              <th className="p-3">Product</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Category</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {paged.map((p) => (
              <tr key={p.id} className="hover:bg-[#F8EDE3]/40">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p.id)}
                    onChange={() => toggleSelect(p.id)}
                  />
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={p.images[0]?.image_url || '/images/categories/key-rings.jpg'}
                      alt={p.nameEn}
                      className="w-11 h-11 rounded-lg object-cover border border-[#DFC2A9] shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-[#48270F]">
                        <span>{p.nameEn}</span>
                        {p.isFeatured && <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />}
                      </div>
                      <span className="text-[11px] text-[#493426]/70">ID #{p.id}</span>
                    </div>
                  </div>
                </td>
                <td className="p-3 font-mono text-xs">{p.sku}</td>
                <td className="p-3">{p.categoryName}</td>
                <td className="p-3">
                  <span className="font-semibold text-[#48270F]">
                    {formatBDT(p.salePrice ?? p.price)}
                  </span>
                  {p.salePrice !== null && (
                    <span className="block text-[11px] line-through text-[#493426]/60">
                      {formatBDT(p.price)}
                    </span>
                  )}
                </td>
                <td className="p-3">{p.stockQuantity}</td>
                <td className="p-3">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      p.isActive
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {p.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {hasPermission('products.edit') && (
                      <Link
                        to={`/admin/products/${p.id}/edit`}
                        className="p-1.5 rounded-lg hover:bg-[#EAD2BD]/60 text-[#48270F]"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                    )}
                    {hasPermission('products.create') && (
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(p.id)}
                        className="p-1.5 rounded-lg hover:bg-[#EAD2BD]/60 text-[#48270F] cursor-pointer"
                        title="Duplicate"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    {hasPermission('products.delete') && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(p.id, p.nameEn)}
                        className="p-1.5 rounded-lg hover:bg-red-100 text-red-700 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-[#493426]">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg bg-[#FFFCF8] border border-[#DFC2A9] disabled:opacity-50 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg bg-[#FFFCF8] border border-[#DFC2A9] disabled:opacity-50 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
