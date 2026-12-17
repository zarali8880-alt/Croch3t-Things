import React, { useEffect, useState } from 'react';
import { Edit, Plus, Trash2, Upload } from 'lucide-react';
import { useStorefront } from '../../context/StorefrontContext';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

interface AdminCategoryRow {
  id: number;
  slug: string;
  name_en: string;
  name_bn: string;
  description_en: string;
  image_url: string;
  is_primary: number;
  display_order: number;
  is_active: number;
  product_count: number;
}

export const AdminCategoriesPage: React.FC = () => {
  const { refresh: refreshStorefront } = useStorefront();
  const [categories, setCategories] = useState<AdminCategoryRow[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [slug, setSlug] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [displayOrder, setDisplayOrder] = useState('10');
  const [isActive, setIsActive] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await adminFetch<{ categories: AdminCategoryRow[] }>('/api/admin/categories');
    setCategories(res.categories);
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setNameEn('');
    setNameBn('');
    setSlug('');
    setDescriptionEn('');
    setImageUrl('');
    setIsPrimary(false);
    setDisplayOrder('10');
    setIsActive(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('images', file);
      const res = await adminFetch<{ urls: string[] }>('/api/admin/upload', { method: 'POST', body: fd });
      if (res.urls[0]) {
        setImageUrl(res.urls[0]);
        setMsg('Category image uploaded! Click Save Category to apply.');
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const payload = {
      nameEn,
      nameBn,
      slug:
        slug.trim() ||
        nameEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      descriptionEn,
      imageUrl,
      isPrimary,
      displayOrder: Number(displayOrder || 10),
      isActive,
    };
    try {
      if (editingId) {
        await adminFetch(`/api/admin/categories/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setMsg('Category updated and synced to storefront.');
      } else {
        await adminFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMsg('Category created and synced to storefront.');
      }
      resetForm();
      await load();
      await refreshStorefront();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to save category');
    }
  };

  const handleDelete = async (cat: AdminCategoryRow) => {
    if (cat.product_count > 0) {
      const other = categories.find((c) => c.id !== cat.id);
      if (!other) return;
      const ok = window.confirm(
        `"${cat.name_en}" has ${cat.product_count} products. Reassign them to "${other.name_en}" and delete?`
      );
      if (!ok) return;
      await adminFetch(`/api/admin/categories/${cat.id}?reassignTo=${other.id}`, {
        method: 'DELETE',
      });
    } else {
      if (!window.confirm(`Delete category "${cat.name_en}"?`)) return;
      await adminFetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
    }
    await load();
    await refreshStorefront();
  };

  return (
    <AdminLayout title="Categories">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-4 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3.5 h-fit boutique-shadow"
        >
          <h2 className="font-display text-xl font-semibold text-[#48270F]">
            {editingId ? 'Edit Category' : 'Add Category'}
          </h2>
          {msg && <p className="text-xs text-[#713B13] bg-[#F8EDE3] px-3 py-2 rounded-lg">{msg}</p>}

          <input
            type="text"
            required
            placeholder="Category Name (EN) *"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Category Name (বাংলা)"
            value={nameBn}
            onChange={(e) => setNameBn(e.target.value)}
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Slug (optional)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Description"
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Image URL"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="flex-1 rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs"
            />
            <label className="rounded-lg bg-[#48270F] text-[#FFFCF8] px-3 py-2 text-xs cursor-pointer inline-flex items-center gap-1">
              <Upload className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Display Order</label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-1.5"
              />
            </div>
            <div className="flex flex-col justify-end gap-1.5">
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={isPrimary} onChange={(e) => setIsPrimary(e.target.checked)} />
                <span>Primary Highlight</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                <span>Active</span>
              </label>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Save Changes' : 'Create Category'}</span>
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="px-4 py-2 rounded-full border border-[#DFC2A9] text-xs cursor-pointer">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F8EDE3] text-[#48270F] border-b border-[#E2CBB6]">
              <tr>
                <th className="p-3">Category</th>
                <th className="p-3">Order</th>
                <th className="p-3">Products</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAD2BD]">
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      {cat.image_url && (
                        <img src={cat.image_url} alt={cat.name_en} className="w-10 h-10 rounded-lg object-cover border border-[#DFC2A9]" />
                      )}
                      <div>
                        <p className="font-semibold text-[#48270F]">{cat.name_en}</p>
                        <p className="text-[11px] text-[#493426]/70">/{cat.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">{cat.display_order}</td>
                  <td className="p-3">{cat.product_count}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] ${cat.is_active ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200'}`}>
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat.id);
                        setNameEn(cat.name_en);
                        setNameBn(cat.name_bn);
                        setSlug(cat.slug);
                        setDescriptionEn(cat.description_en);
                        setImageUrl(cat.image_url);
                        setIsPrimary(Boolean(cat.is_primary));
                        setDisplayOrder(String(cat.display_order));
                        setIsActive(Boolean(cat.is_active));
                      }}
                      className="p-1.5 rounded-lg hover:bg-[#EAD2BD]/60 cursor-pointer"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(cat)}
                      className="p-1.5 rounded-lg hover:bg-red-100 text-red-700 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};
