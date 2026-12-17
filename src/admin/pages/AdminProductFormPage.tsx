import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStorefront } from '../../context/StorefrontContext';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';

export const AdminProductFormPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { hasPermission } = useAdminAuth();
  const { refresh: refreshStorefront } = useStorefront();

  const [categories, setCategories] = useState<Array<{ id: number; name_en: string }>>([]);
  const [canViewCost, setCanViewCost] = useState(false);

  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [slug, setSlug] = useState('');
  const [sku, setSku] = useState('');
  const [shortDescEn, setShortDescEn] = useState('');
  const [shortDescBn, setShortDescBn] = useState('');
  const [fullDescEn, setFullDescEn] = useState('');
  const [fullDescBn, setFullDescBn] = useState('');
  const [categoryId, setCategoryId] = useState(1);
  const [subcategory, setSubcategory] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [price, setPrice] = useState('250');
  const [salePrice, setSalePrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('5');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [availabilityStatus, setAvailabilityStatus] = useState('made_to_order');
  const [weightGrams, setWeightGrams] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [materials, setMaterials] = useState('');
  const [productionTime, setProductionTime] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [isCustomizable, setIsCustomizable] = useState(true);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [colorsText, setColorsText] = useState('Mocha Brown:#713B13, Warm Cream:#EAD2BD');
  const [sizesText, setSizesText] = useState('Standard');

  const [images, setImages] = useState<Array<{ imageUrl: string; altText: string; isMain: boolean }>>([]);
  const [variants, setVariants] = useState<
    Array<{
      sku: string;
      colorName: string;
      colorHex: string;
      sizeName: string;
      designVariation: string;
      priceOverride: string;
      stockQuantity: string;
    }>
  >([]);

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCanViewCost(hasPermission('products.view_cost'));
    void (async () => {
      const cRes = await adminFetch<{ categories: Array<{ id: number; name_en: string }> }>('/api/admin/categories');
      setCategories(cRes.categories);
      if (!isEdit && cRes.categories[0]) setCategoryId(cRes.categories[0].id);

      if (isEdit) {
        const pRes = await adminFetch<{ products: Array<Record<string, unknown>> }>('/api/admin/products');
        const found = pRes.products.find((p) => Number(p.id) === Number(id));
        if (found) {
          setNameEn(String(found.nameEn || ''));
          setNameBn(String(found.nameBn || ''));
          setSlug(String(found.slug || ''));
          setSku(String(found.sku || ''));
          setShortDescEn(String(found.shortDescEn || ''));
          setShortDescBn(String(found.shortDescBn || ''));
          setFullDescEn(String(found.fullDescEn || ''));
          setFullDescBn(String(found.fullDescBn || ''));
          setCategoryId(Number(found.categoryId));
          setSubcategory(String(found.subcategory || ''));
          setTagsText(Array.isArray(found.tags) ? found.tags.join(', ') : '');
          setPrice(String(found.price ?? 0));
          setSalePrice(found.salePrice !== null && found.salePrice !== undefined ? String(found.salePrice) : '');
          setCostPrice(found.costPrice !== undefined && found.costPrice !== null ? String(found.costPrice) : '');
          setStockQuantity(String(found.stockQuantity ?? 0));
          setLowStockThreshold(String(found.lowStockThreshold ?? 5));
          setAvailabilityStatus(String(found.availabilityStatus || 'made_to_order'));
          setWeightGrams(found.weightGrams ? String(found.weightGrams) : '');
          setDimensions(String(found.dimensions || ''));
          setMaterials(String(found.materials || ''));
          setProductionTime(String(found.productionTime || ''));
          setIsFeatured(Boolean(found.isFeatured));
          setIsNewArrival(Boolean(found.isNewArrival));
          setIsActive(Boolean(found.isActive));
          setIsCustomizable(Boolean(found.isCustomizable));
          setSeoTitle(String(found.seoTitle || ''));
          setSeoDescription(String(found.seoDescription || ''));

          const rawColors = (found.colors as Array<{ name?: { en?: string }; hex?: string }>) || [];
          if (rawColors.length) {
            setColorsText(rawColors.map((c) => `${c.name?.en || 'Color'}:${c.hex || '#713B13'}`).join(', '));
          }
          const rawSizes = (found.sizes as Array<{ en?: string }>) || [];
          if (rawSizes.length) {
            setSizesText(rawSizes.map((s) => s.en || '').filter(Boolean).join(', '));
          }
          const rawImgs = (found.images as Array<{ image_url: string; alt_text: string; is_main: number }>) || [];
          setImages(
            rawImgs.map((i) => ({
              imageUrl: i.image_url,
              altText: i.alt_text || '',
              isMain: Boolean(i.is_main),
            }))
          );
          const rawVars = (found.variants as Array<Record<string, unknown>>) || [];
          setVariants(
            rawVars.map((v) => ({
              sku: String(v.sku || ''),
              colorName: String(v.color_name || ''),
              colorHex: String(v.color_hex || ''),
              sizeName: String(v.size_name || ''),
              designVariation: String(v.design_variation || ''),
              priceOverride: v.price_override !== null ? String(v.price_override) : '',
              stockQuantity: String(v.stock_quantity ?? 0),
            }))
          );
        }
      }
    })();
  }, [id, isEdit]);

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('images', f));
    try {
      const res = await adminFetch<{ urls: string[] }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setImages((prev) => [
        ...prev,
        ...res.urls.map((url, idx) => ({
          imageUrl: url,
          altText: nameEn || 'Croch3t Things product',
          isMain: prev.length === 0 && idx === 0,
        })),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      e.target.value = '';
    }
  };

  const moveImageUp = (idx: number) => {
    if (idx === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
      return copy.map((img, i) => ({ ...img, isMain: i === 0 }));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const parsedColors = colorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((entry) => {
        const [cname, chex] = entry.split(':').map((x) => x.trim());
        return { name: { en: cname || 'Custom', bn: cname || 'কাস্টম' }, hex: chex || '#713B13' };
      });

    const parsedSizes = sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ en: s, bn: s }));

    const payload = {
      nameEn,
      nameBn,
      slug:
        slug.trim() ||
        nameEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      sku: sku.trim() || `CT-${Date.now().toString().slice(-5)}`,
      shortDescEn,
      shortDescBn,
      fullDescEn,
      fullDescBn,
      categoryId,
      subcategory,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      price: Number(price),
      salePrice: salePrice ? Number(salePrice) : null,
      costPrice: canViewCost && costPrice ? Number(costPrice) : null,
      stockQuantity: Number(stockQuantity || 0),
      lowStockThreshold: Number(lowStockThreshold || 5),
      availabilityStatus,
      weightGrams: weightGrams ? Number(weightGrams) : null,
      dimensions,
      materials,
      productionTime,
      isFeatured,
      isNewArrival,
      isActive,
      isCustomizable,
      colors: parsedColors,
      sizes: parsedSizes,
      seoTitle,
      seoDescription,
      isDemo: false,
      images,
      variants: variants.map((v) => ({
        ...v,
        priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
        stockQuantity: Number(v.stockQuantity || 0),
      })),
    };

    try {
      if (isEdit) {
        await adminFetch(`/api/admin/products/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await adminFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      await refreshStorefront();
      navigate('/admin/products');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product');
    } finally {
      setSaving(false);
    }
  };

  const discountPct =
    salePrice && Number(price) > 0 && Number(salePrice) < Number(price)
      ? Math.round(((Number(price) - Number(salePrice)) / Number(price)) * 100)
      : 0;

  return (
    <AdminLayout title={isEdit ? 'Edit Product' : 'Add New Product'}>
      <div className="mb-4">
        <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#713B13] hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Products</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* Basic Info */}
        <section className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Basic Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Product Name (English) *</label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Product Name (বাংলা)</label>
              <input
                type="text"
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">URL Slug *</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated-from-name"
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">SKU *</label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="CT-KR-010"
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subcategory / Tags (comma separated)</label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="sunflower, gift, handmade"
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Short Description (EN)</label>
              <textarea
                rows={2}
                value={shortDescEn}
                onChange={(e) => setShortDescEn(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Full Description (EN)</label>
              <textarea
                rows={2}
                value={fullDescEn}
                onChange={(e) => setFullDescEn(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Pricing & Inventory */}
        <section className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Pricing & Inventory</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Regular Price (৳) *</label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Sale Price (৳) {discountPct > 0 && <span className="text-emerald-700">({discountPct}% off)</span>}
              </label>
              <input
                type="number"
                min={0}
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            {canViewCost && (
              <div>
                <label className="block text-xs font-semibold mb-1">Product Cost (Restricted)</label>
                <input
                  type="number"
                  min={0}
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">Availability Mode</label>
              <select
                value={availabilityStatus}
                onChange={(e) => setAvailabilityStatus(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              >
                <option value="ready_stock">Ready Stock</option>
                <option value="made_to_order">Made to Order</option>
                <option value="preorder">Preorder</option>
                <option value="custom_only">Custom Order Only</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Stock Quantity</label>
              <input
                type="number"
                min={0}
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Low Stock Threshold</label>
              <input
                type="number"
                min={0}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Materials Used</label>
              <input
                type="text"
                value={materials}
                onChange={(e) => setMaterials(e.target.value)}
                placeholder="Milk cotton yarn, metal clasp"
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Handmade Production Time</label>
              <input
                type="text"
                value={productionTime}
                onChange={(e) => setProductionTime(e.target.value)}
                placeholder="2-3 days"
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-2 text-xs font-medium">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span>Visible on Storefront</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
              <span>Featured Product</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} />
              <span>New Arrival</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isCustomizable} onChange={(e) => setIsCustomizable(e.target.checked)} />
              <span>Allow Customizations</span>
            </label>
          </div>
        </section>

        {/* Product Images */}
        <section className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Product Images</h2>
            <label className="inline-flex items-center gap-1.5 rounded-full bg-[#713B13] text-[#FFFCF8] px-4 py-2 text-xs font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Images</span>
              <input type="file" multiple accept="image/*" onChange={handleUploadImages} className="sr-only" />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {images.map((img, idx) => (
              <div key={idx} className="rounded-xl border border-[#DFC2A9] p-2 space-y-2 bg-[#F8EDE3]/40">
                <img src={img.imageUrl} alt={img.altText} className="w-full aspect-square object-cover rounded-lg" />
                <input
                  type="text"
                  value={img.altText}
                  onChange={(e) =>
                    setImages((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, altText: e.target.value } : x))
                    )
                  }
                  placeholder="Alt text"
                  className="w-full rounded border border-[#DFC2A9] bg-[#FFFCF8] px-2 py-1 text-[11px]"
                />
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#713B13]">{idx === 0 ? 'Main' : `#${idx + 1}`}</span>
                  <div className="flex gap-1">
                    {idx > 0 && (
                      <button type="button" onClick={() => moveImageUp(idx)} className="p-1 rounded bg-[#FFFCF8] cursor-pointer">
                        <ArrowUp className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 rounded bg-red-50 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Colors, Sizes & Variants */}
        <section className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Colors, Sizes & Variants</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Colors (Name:#HEX, comma separated)</label>
              <input
                type="text"
                value={colorsText}
                onChange={(e) => setColorsText(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Sizes (comma separated)</label>
              <input
                type="text"
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#48270F]">Variant SKUs & Stock</span>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    { sku: `${sku || 'VAR'}-${prev.length + 1}`, colorName: '', colorHex: '#713B13', sizeName: '', designVariation: '', priceOverride: '', stockQuantity: '5' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#713B13] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variant
              </button>
            </div>
            {variants.map((v, idx) => (
              <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center bg-[#F8EDE3]/40 p-2 rounded-xl">
                <input
                  placeholder="Variant SKU"
                  value={v.sku}
                  onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x)))}
                  className="rounded border border-[#DFC2A9] bg-[#FFFCF8] px-2 py-1 text-xs"
                />
                <input
                  placeholder="Color"
                  value={v.colorName}
                  onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, colorName: e.target.value } : x)))}
                  className="rounded border border-[#DFC2A9] bg-[#FFFCF8] px-2 py-1 text-xs"
                />
                <input
                  placeholder="Size"
                  value={v.sizeName}
                  onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, sizeName: e.target.value } : x)))}
                  className="rounded border border-[#DFC2A9] bg-[#FFFCF8] px-2 py-1 text-xs"
                />
                <input
                  placeholder="Price Override"
                  value={v.priceOverride}
                  onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, priceOverride: e.target.value } : x)))}
                  className="rounded border border-[#DFC2A9] bg-[#FFFCF8] px-2 py-1 text-xs"
                />
                <input
                  placeholder="Stock"
                  value={v.stockQuantity}
                  onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, stockQuantity: e.target.value } : x)))}
                  className="rounded border border-[#DFC2A9] bg-[#FFFCF8] px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-red-700 text-xs cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* SEO */}
        <section className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">SEO Settings</h2>
          <input
            type="text"
            placeholder="SEO Title"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Meta Description"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
          />
        </section>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-[#48270F] hover:bg-[#713B13] text-[#FFFCF8] px-8 py-3 text-sm font-medium cursor-pointer"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Product Changes' : 'Create Product'}
          </button>
          <Link to="/admin/products" className="rounded-full border border-[#DFC2A9] bg-[#FFFCF8] px-6 py-3 text-sm">
            Cancel
          </Link>
        </div>
      </form>
    </AdminLayout>
  );
};
