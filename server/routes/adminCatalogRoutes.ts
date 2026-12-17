import express from 'express';
import { z } from 'zod';
import { db, withTransaction } from '../db/database.js';
import { requireAdminAuth, requirePermission } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { logAdminActivity } from '../utils/audit.js';
import { persistUploadedFile } from '../utils/storage.js';

export const adminCatalogRouter = express.Router();
adminCatalogRouter.use(requireAdminAuth);

function computeDateWindow(range: string, from?: string, to?: string): { startIso: string; endIso: string } {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  if (range === 'custom' && from && to) {
    return { startIso: `${from} 00:00:00`, endIso: `${to} 23:59:59` };
  }
  const end = fmt(now);
  const d = new Date(now);
  if (range === 'today') {
    return { startIso: `${end} 00:00:00`, endIso: `${end} 23:59:59` };
  }
  if (range === 'yesterday') {
    d.setDate(d.getDate() - 1);
    const y = fmt(d);
    return { startIso: `${y} 00:00:00`, endIso: `${y} 23:59:59` };
  }
  if (range === '7d') {
    d.setDate(d.getDate() - 6);
    return { startIso: `${fmt(d)} 00:00:00`, endIso: `${end} 23:59:59` };
  }
  if (range === '90d') {
    d.setDate(d.getDate() - 89);
    return { startIso: `${fmt(d)} 00:00:00`, endIso: `${end} 23:59:59` };
  }
  if (range === 'this_month') {
    return { startIso: `${end.slice(0, 7)}-01 00:00:00`, endIso: `${end} 23:59:59` };
  }
  if (range === 'last_month') {
    const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lmEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    return { startIso: `${fmt(lm)} 00:00:00`, endIso: `${fmt(lmEnd)} 23:59:59` };
  }
  // Default: 30d
  d.setDate(d.getDate() - 29);
  return { startIso: `${fmt(d)} 00:00:00`, endIso: `${end} 23:59:59` };
}

// POST /api/admin/upload — Upload single or multiple product/CMS images
adminCatalogRouter.post('/upload', imageUpload.array('images', 10), async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) {
    res.status(400).json({ error: 'No valid images uploaded.' });
    return;
  }
  const urls = await Promise.all(files.map((f) => persistUploadedFile(f, 'catalog')));
  res.status(201).json({ urls });
});

// GET /api/admin/dashboard
adminCatalogRouter.get('/dashboard', requirePermission('dashboard.view'), async (req, res) => {
  const range = String(req.query.range || '30d');
  const from = req.query.from ? String(req.query.from) : undefined;
  const to = req.query.to ? String(req.query.to) : undefined;
  const { startIso, endIso } = computeDateWindow(range, from, to);
  const todayPrefix = new Date().toISOString().slice(0, 10);

  const [
    revenueRow,
    totalOrdersRow,
    todaysOrdersRow,
    pendingOrdersRow,
    confirmedOrdersRow,
    completedOrdersRow,
    totalCustomersRow,
    totalProductsRow,
    lowStockRow,
    customReqRow,
    salesTrend,
    categoryPerformance,
    bestSellingProducts,
    recentOrders,
    recentCustomRequests,
    lowStockAlerts,
    pendingPayments,
    latestReviews,
  ] = await Promise.all([
    db.get<{ revenue: number }>(
      `SELECT COALESCE(SUM(total_amount), 0) AS revenue
       FROM orders
       WHERE order_status NOT IN ('cancelled', 'returned', 'refunded')
         AND payment_status != 'refunded'
         AND created_at BETWEEN ? AND ?`,
      startIso,
      endIso
    ),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE created_at BETWEEN ? AND ?`, startIso, endIso),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE substr(CAST(created_at AS TEXT), 1, 10) = ?`, todayPrefix),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE order_status IN ('new', 'pending')`),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE order_status = 'confirmed'`),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders WHERE order_status = 'delivered'`),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM customers`),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM products`),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM inventory WHERE available_qty <= low_stock_threshold`),
    db.get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM custom_order_requests WHERE status IN ('new', 'under_review', 'price_quoted', 'awaiting_approval')`
    ),
    db.all(
      `SELECT substr(CAST(created_at AS TEXT), 1, 10) AS date,
              COUNT(*) AS orders,
              COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned','refunded') THEN total_amount ELSE 0 END), 0) AS revenue
       FROM orders
       WHERE created_at BETWEEN ? AND ?
       GROUP BY substr(CAST(created_at AS TEXT), 1, 10)
       ORDER BY date ASC`,
      startIso,
      endIso
    ),
    db.all(
      `SELECT c.name_en AS category,
              COALESCE(SUM(oi.quantity), 0) AS "unitsSold",
              COALESCE(SUM(oi.line_total), 0) AS revenue
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       LEFT JOIN order_items oi ON oi.product_id = p.id
       LEFT JOIN orders o ON o.id = oi.order_id AND o.order_status NOT IN ('cancelled','returned','refunded')
       GROUP BY c.id, c.name_en
       ORDER BY revenue DESC`
    ),
    db.all(
      `SELECT oi.product_name_snapshot AS name,
              SUM(oi.quantity) AS "unitsSold",
              SUM(oi.line_total) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.order_status NOT IN ('cancelled','returned','refunded')
       GROUP BY oi.product_name_snapshot
       ORDER BY "unitsSold" DESC
       LIMIT 5`
    ),
    db.all(
      `SELECT id, order_number, customer_name, customer_phone, total_amount, payment_status, order_status, created_at
       FROM orders ORDER BY id DESC LIMIT 6`
    ),
    db.all(
      `SELECT id, request_number, customer_name, preferred_product, status, created_at
       FROM custom_order_requests ORDER BY id DESC LIMIT 5`
    ),
    db.all(
      `SELECT p.id, p.name_en AS name, p.sku, i.available_qty, i.low_stock_threshold, i.stock_mode
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       WHERE i.available_qty <= i.low_stock_threshold
       ORDER BY i.available_qty ASC LIMIT 8`
    ),
    db.all(
      `SELECT p.id, p.order_id, o.order_number, o.customer_name, p.payment_method_code, p.amount, p.transaction_id, p.created_at
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       WHERE p.status = 'pending_verification'
       ORDER BY p.id DESC LIMIT 5`
    ),
    db.all(
      `SELECT r.id, r.customer_name, r.rating, r.review_text, r.status, r.created_at, p.name_en AS product_name
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       ORDER BY r.id DESC LIMIT 5`
    ),
  ]);

  res.json({
    kpis: {
      totalRevenue: Number(revenueRow?.revenue ?? 0),
      totalOrders: Number(totalOrdersRow?.c ?? 0),
      todaysOrders: Number(todaysOrdersRow?.c ?? 0),
      pendingOrders: Number(pendingOrdersRow?.c ?? 0),
      confirmedOrders: Number(confirmedOrdersRow?.c ?? 0),
      completedOrders: Number(completedOrdersRow?.c ?? 0),
      totalCustomers: Number(totalCustomersRow?.c ?? 0),
      totalProducts: Number(totalProductsRow?.c ?? 0),
      lowStockProducts: Number(lowStockRow?.c ?? 0),
      customRequests: Number(customReqRow?.c ?? 0),
    },
    charts: {
      salesTrend,
      categoryPerformance,
      bestSellingProducts,
    },
    widgets: {
      recentOrders,
      recentCustomRequests,
      lowStockAlerts,
      pendingPayments,
      latestReviews,
    },
  });
});

// ========================
// PRODUCTS MANAGEMENT
// ========================
function canViewCost(admin: Express.Request['admin']): boolean {
  return admin?.roleSlug === 'super_admin' || Boolean(admin?.permissions.includes('products.view_cost'));
}

adminCatalogRouter.get('/products', requirePermission('products.view'), async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  const stockFilter = String(req.query.stock || 'all');
  const sort = String(req.query.sort || 'newest');

  const [rows, allImgs, allVariants] = await Promise.all([
    db.all<Record<string, unknown>>(
      `SELECT p.*, c.name_en AS category_name, c.slug AS category_slug,
              i.available_qty, i.reserved_qty
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN inventory i ON i.product_id = p.id`
    ),
    db.all<Record<string, unknown>>(
      `SELECT id, product_id, image_url, alt_text, sort_order, is_main FROM product_images ORDER BY is_main DESC, sort_order ASC`
    ),
    db.all<Record<string, unknown>>(`SELECT * FROM product_variants ORDER BY id ASC`),
  ]);

  const imgsByProd = new Map<number, Record<string, unknown>[]>();
  for (const img of allImgs) {
    const pid = Number(img.product_id);
    const arr = imgsByProd.get(pid) || [];
    arr.push(img);
    imgsByProd.set(pid, arr);
  }

  const varsByProd = new Map<number, Record<string, unknown>[]>();
  for (const v of allVariants) {
    const pid = Number(v.product_id);
    const arr = varsByProd.get(pid) || [];
    arr.push(v);
    varsByProd.set(pid, arr);
  }

  const includeCost = canViewCost(req.admin);

  let mapped = rows.map((r) => {
    const pid = Number(r.id);
    return {
      id: pid,
      slug: r.slug,
      sku: r.sku,
      nameEn: r.name_en,
      nameBn: r.name_bn,
      shortDescEn: r.short_desc_en,
      shortDescBn: r.short_desc_bn,
      fullDescEn: r.full_desc_en,
      fullDescBn: r.full_desc_bn,
      categoryId: Number(r.category_id),
      categoryName: r.category_name,
      categorySlug: r.category_slug,
      subcategory: r.subcategory,
      tags: JSON.parse(String(r.tags || '[]')),
      price: Number(r.price),
      salePrice: r.sale_price !== null && r.sale_price !== undefined ? Number(r.sale_price) : null,
      costPrice: includeCost && r.cost_price !== null && r.cost_price !== undefined ? Number(r.cost_price) : undefined,
      stockQuantity: Number(r.available_qty ?? r.stock_quantity),
      reservedQuantity: Number(r.reserved_qty ?? 0),
      lowStockThreshold: Number(r.low_stock_threshold),
      availabilityStatus: r.availability_status,
      weightGrams: r.weight_grams !== null && r.weight_grams !== undefined ? Number(r.weight_grams) : null,
      dimensions: r.dimensions,
      materials: r.materials,
      productionTime: r.production_time,
      isFeatured: Boolean(r.is_featured),
      isNewArrival: Boolean(r.is_new_arrival),
      isActive: Boolean(r.is_active),
      isCustomizable: Boolean(r.is_customizable),
      customizationHintEn: r.customization_hint_en,
      customizationHintBn: r.customization_hint_bn,
      colors: JSON.parse(String(r.colors_json || '[]')),
      sizes: JSON.parse(String(r.sizes_json || '[]')),
      seoTitle: r.seo_title,
      seoDescription: r.seo_description,
      isDemo: Boolean(r.is_demo),
      createdAt: r.created_at,
      images: imgsByProd.get(pid) || [],
      variants: varsByProd.get(pid) || [],
    };
  });

  if (q) {
    mapped = mapped.filter(
      (p) =>
        String(p.nameEn).toLowerCase().includes(q) ||
        String(p.sku).toLowerCase().includes(q) ||
        String(p.categoryName).toLowerCase().includes(q)
    );
  }
  if (categoryId) mapped = mapped.filter((p) => p.categoryId === categoryId);
  if (stockFilter === 'low') mapped = mapped.filter((p) => p.stockQuantity <= p.lowStockThreshold && p.stockQuantity > 0);
  if (stockFilter === 'out') mapped = mapped.filter((p) => p.stockQuantity <= 0);

  if (sort === 'price_asc') mapped.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') mapped.sort((a, b) => b.price - a.price);
  else if (sort === 'name') mapped.sort((a, b) => String(a.nameEn).localeCompare(String(b.nameEn)));
  else mapped.sort((a, b) => b.id - a.id);

  res.json({ products: mapped, canViewCost: includeCost });
});

const productBodySchema = z.object({
  nameEn: z.string().min(2).max(160),
  nameBn: z.string().max(160).optional().default(''),
  slug: z.string().min(2).max(180),
  sku: z.string().min(2).max(80),
  shortDescEn: z.string().max(400).optional().default(''),
  shortDescBn: z.string().max(400).optional().default(''),
  fullDescEn: z.string().max(4000).optional().default(''),
  fullDescBn: z.string().max(4000).optional().default(''),
  categoryId: z.coerce.number().int().positive(),
  subcategory: z.string().max(100).optional().default(''),
  tags: z.array(z.string()).optional().default([]),
  price: z.coerce.number().nonnegative(),
  salePrice: z.coerce.number().nonnegative().nullable().optional(),
  costPrice: z.coerce.number().nonnegative().nullable().optional(),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
  availabilityStatus: z.enum(['ready_stock', 'made_to_order', 'preorder', 'custom_only']).default('made_to_order'),
  weightGrams: z.coerce.number().nonnegative().nullable().optional(),
  dimensions: z.string().max(120).optional().default(''),
  materials: z.string().max(300).optional().default(''),
  productionTime: z.string().max(120).optional().default(''),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isActive: z.boolean().default(true),
  isCustomizable: z.boolean().default(true),
  customizationHintEn: z.string().max(300).optional().default(''),
  customizationHintBn: z.string().max(300).optional().default(''),
  colors: z.array(z.any()).optional().default([]),
  sizes: z.array(z.any()).optional().default([]),
  seoTitle: z.string().max(180).optional().default(''),
  seoDescription: z.string().max(320).optional().default(''),
  isDemo: z.boolean().default(false),
  images: z
    .array(
      z.object({
        imageUrl: z.string().min(1),
        altText: z.string().optional().default(''),
        isMain: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
  variants: z
    .array(
      z.object({
        sku: z.string().min(1),
        colorName: z.string().optional().default(''),
        colorHex: z.string().optional().default(''),
        sizeName: z.string().optional().default(''),
        designVariation: z.string().optional().default(''),
        priceOverride: z.coerce.number().nonnegative().nullable().optional(),
        stockQuantity: z.coerce.number().int().min(0).default(0),
      })
    )
    .optional()
    .default([]),
});

adminCatalogRouter.post('/products', requirePermission('products.create'), async (req, res) => {
  const parsed = productBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const allowCost = canViewCost(req.admin);

  try {
    const newId = await withTransaction(async () => {
      const pid = await db.insertId(
        `INSERT INTO products
         (slug, sku, name_en, name_bn, short_desc_en, short_desc_bn, full_desc_en, full_desc_bn,
          category_id, subcategory, tags, price, sale_price, cost_price, stock_quantity, low_stock_threshold,
          availability_status, weight_grams, dimensions, materials, production_time,
          is_featured, is_new_arrival, is_active, is_customizable, customization_hint_en, customization_hint_bn,
          colors_json, sizes_json, seo_title, seo_description, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        d.slug.trim(),
        d.sku.trim(),
        d.nameEn.trim(),
        d.nameBn.trim(),
        d.shortDescEn,
        d.shortDescBn,
        d.fullDescEn,
        d.fullDescBn,
        d.categoryId,
        d.subcategory,
        JSON.stringify(d.tags),
        d.price,
        d.salePrice ?? null,
        allowCost ? d.costPrice ?? null : null,
        d.stockQuantity,
        d.lowStockThreshold,
        d.availabilityStatus,
        d.weightGrams ?? null,
        d.dimensions,
        d.materials,
        d.productionTime,
        Number(d.isFeatured),
        Number(d.isNewArrival),
        Number(d.isActive),
        Number(d.isCustomizable),
        d.customizationHintEn,
        d.customizationHintBn,
        JSON.stringify(d.colors),
        JSON.stringify(d.sizes),
        d.seoTitle,
        d.seoDescription,
        Number(d.isDemo)
      );

      for (let idx = 0; idx < d.images.length; idx++) {
        const img = d.images[idx];
        await db.run(
          `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_main) VALUES (?, ?, ?, ?, ?)`,
          pid,
          img.imageUrl,
          img.altText || d.nameEn,
          idx,
          Number(img.isMain || idx === 0)
        );
      }

      for (const v of d.variants) {
        await db.run(
          `INSERT INTO product_variants (product_id, sku, color_name, color_hex, size_name, design_variation, price_override, stock_quantity)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          pid,
          v.sku,
          v.colorName,
          v.colorHex,
          v.sizeName,
          v.designVariation,
          v.priceOverride ?? null,
          v.stockQuantity
        );
      }

      await db.run(
        `INSERT INTO inventory (product_id, available_qty, reserved_qty, low_stock_threshold, stock_mode)
         VALUES (?, ?, 0, ?, ?)`,
        pid,
        d.stockQuantity,
        d.lowStockThreshold,
        d.availabilityStatus
      );

      await logAdminActivity({
        adminUserId: req.admin!.id,
        adminEmail: req.admin!.email,
        actionType: 'product_created',
        module: 'Products',
        recordId: pid,
        updatedValue: { nameEn: d.nameEn, sku: d.sku, price: d.price },
        req,
      });

      return pid;
    });
    res.status(201).json({ id: newId });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create product' });
  }
});

adminCatalogRouter.put('/products/:id', requirePermission('products.edit'), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get<Record<string, unknown>>(`SELECT * FROM products WHERE id = ?`, id);
  if (!existing) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const parsed = productBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const allowCost = canViewCost(req.admin);

  try {
    await withTransaction(async () => {
      await db.run(
        `UPDATE products SET
          slug=?, sku=?, name_en=?, name_bn=?, short_desc_en=?, short_desc_bn=?, full_desc_en=?, full_desc_bn=?,
          category_id=?, subcategory=?, tags=?, price=?, sale_price=?, cost_price=?, stock_quantity=?, low_stock_threshold=?,
          availability_status=?, weight_grams=?, dimensions=?, materials=?, production_time=?,
          is_featured=?, is_new_arrival=?, is_active=?, is_customizable=?, customization_hint_en=?, customization_hint_bn=?,
          colors_json=?, sizes_json=?, seo_title=?, seo_description=?, is_demo=?, updated_at=CURRENT_TIMESTAMP
         WHERE id = ?`,
        d.slug.trim(),
        d.sku.trim(),
        d.nameEn.trim(),
        d.nameBn.trim(),
        d.shortDescEn,
        d.shortDescBn,
        d.fullDescEn,
        d.fullDescBn,
        d.categoryId,
        d.subcategory,
        JSON.stringify(d.tags),
        d.price,
        d.salePrice ?? null,
        allowCost ? (d.costPrice ?? null) : ((existing.cost_price as number | null) ?? null),
        d.stockQuantity,
        d.lowStockThreshold,
        d.availabilityStatus,
        d.weightGrams ?? null,
        d.dimensions,
        d.materials,
        d.productionTime,
        Number(d.isFeatured),
        Number(d.isNewArrival),
        Number(d.isActive),
        Number(d.isCustomizable),
        d.customizationHintEn,
        d.customizationHintBn,
        JSON.stringify(d.colors),
        JSON.stringify(d.sizes),
        d.seoTitle,
        d.seoDescription,
        Number(d.isDemo),
        id
      );

      await db.run(`DELETE FROM product_images WHERE product_id = ?`, id);
      for (let idx = 0; idx < d.images.length; idx++) {
        const img = d.images[idx];
        await db.run(
          `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_main) VALUES (?, ?, ?, ?, ?)`,
          id,
          img.imageUrl,
          img.altText || d.nameEn,
          idx,
          Number(img.isMain || idx === 0)
        );
      }

      await db.run(`DELETE FROM product_variants WHERE product_id = ?`, id);
      for (const v of d.variants) {
        await db.run(
          `INSERT INTO product_variants (product_id, sku, color_name, color_hex, size_name, design_variation, price_override, stock_quantity)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          id,
          v.sku,
          v.colorName,
          v.colorHex,
          v.sizeName,
          v.designVariation,
          v.priceOverride ?? null,
          v.stockQuantity
        );
      }

      await db.run(
        `UPDATE inventory SET available_qty=?, low_stock_threshold=?, stock_mode=?, updated_at=CURRENT_TIMESTAMP WHERE product_id=?`,
        d.stockQuantity,
        d.lowStockThreshold,
        d.availabilityStatus,
        id
      );

      await logAdminActivity({
        adminUserId: req.admin!.id,
        adminEmail: req.admin!.email,
        actionType: 'product_updated',
        module: 'Products',
        recordId: id,
        previousValue: { nameEn: existing.name_en, price: existing.price },
        updatedValue: { nameEn: d.nameEn, price: d.price },
        req,
      });
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update product' });
  }
});

adminCatalogRouter.post('/products/:id/duplicate', requirePermission('products.create'), async (req, res) => {
  const id = Number(req.params.id);
  const src = await db.get<Record<string, unknown>>(`SELECT * FROM products WHERE id = ?`, id);
  if (!src) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const suffix = Date.now().toString().slice(-4);
  const newSlug = `${String(src.slug)}-copy-${suffix}`;
  const newSku = `${String(src.sku)}-${suffix}`;

  const dupId = await withTransaction(async () => {
    const nid = await db.insertId(
      `INSERT INTO products (slug, sku, name_en, name_bn, short_desc_en, short_desc_bn, full_desc_en, full_desc_bn,
       category_id, subcategory, tags, price, sale_price, stock_quantity, low_stock_threshold, availability_status,
       is_featured, is_active, is_customizable, colors_json, sizes_json, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)`,
      newSlug,
      newSku,
      `${String(src.name_en)} (Copy)`,
      String(src.name_bn || ''),
      String(src.short_desc_en || ''),
      String(src.short_desc_bn || ''),
      String(src.full_desc_en || ''),
      String(src.full_desc_bn || ''),
      Number(src.category_id),
      String(src.subcategory || ''),
      String(src.tags || '[]'),
      Number(src.price),
      src.sale_price !== null && src.sale_price !== undefined ? Number(src.sale_price) : null,
      Number(src.stock_quantity),
      Number(src.low_stock_threshold),
      String(src.availability_status),
      Number(src.is_customizable),
      String(src.colors_json || '[]'),
      String(src.sizes_json || '[]'),
      Number(src.is_demo)
    );
    const imgs = await db.all<Record<string, unknown>>(
      `SELECT image_url, alt_text, sort_order, is_main FROM product_images WHERE product_id = ?`,
      id
    );
    for (const img of imgs) {
      await db.run(
        `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_main) VALUES (?, ?, ?, ?, ?)`,
        nid,
        String(img.image_url),
        String(img.alt_text || ''),
        Number(img.sort_order),
        Number(img.is_main)
      );
    }
    await db.run(
      `INSERT INTO inventory (product_id, available_qty, reserved_qty, low_stock_threshold, stock_mode) VALUES (?, ?, 0, ?, ?)`,
      nid,
      Number(src.stock_quantity),
      Number(src.low_stock_threshold),
      String(src.availability_status)
    );
    return nid;
  });
  res.status(201).json({ id: dupId });
});

adminCatalogRouter.post('/products/bulk', requirePermission('products.edit'), async (req, res) => {
  const schema = z.object({
    ids: z.array(z.number().int().positive()).min(1),
    action: z.enum(['activate', 'deactivate', 'feature', 'unfeature', 'delete']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid bulk request' });
    return;
  }

  const { ids, action } = parsed.data;
  if (action === 'delete' && req.admin!.roleSlug !== 'super_admin' && !req.admin!.permissions.includes('products.delete')) {
    res.status(403).json({ error: 'Forbidden: delete permission required' });
    return;
  }

  await withTransaction(async () => {
    for (const pid of ids) {
      if (action === 'activate') await db.run(`UPDATE products SET is_active = 1 WHERE id = ?`, pid);
      if (action === 'deactivate') await db.run(`UPDATE products SET is_active = 0 WHERE id = ?`, pid);
      if (action === 'feature') await db.run(`UPDATE products SET is_featured = 1 WHERE id = ?`, pid);
      if (action === 'unfeature') await db.run(`UPDATE products SET is_featured = 0 WHERE id = ?`, pid);
      if (action === 'delete') await db.run(`DELETE FROM products WHERE id = ?`, pid);
    }
    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: `products_bulk_${action}`,
      module: 'Products',
      updatedValue: { ids },
      req,
    });
  });
  res.json({ ok: true });
});

adminCatalogRouter.delete('/products/:id', requirePermission('products.delete'), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT name_en, sku FROM products WHERE id = ?`, id);
  if (!existing) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  await db.run(`DELETE FROM products WHERE id = ?`, id);
  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'product_deleted',
    module: 'Products',
    recordId: id,
    previousValue: existing,
    req,
  });
  res.json({ ok: true });
});

adminCatalogRouter.post('/products/import', requirePermission('products.create'), async (req, res) => {
  const schema = z.object({
    items: z
      .array(
        z.object({
          nameEn: z.string().min(2),
          slug: z.string().min(2),
          sku: z.string().min(2),
          categorySlug: z.string().min(1),
          price: z.coerce.number().nonnegative(),
          stockQuantity: z.coerce.number().int().min(0).default(0),
        })
      )
      .min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid import payload' });
    return;
  }

  let imported = 0;
  await withTransaction(async () => {
    for (const item of parsed.data.items) {
      const cat = await db.get<{ id: number }>(`SELECT id FROM categories WHERE slug = ?`, item.categorySlug);
      if (!cat) continue;
      const pid = await db.insertId(
        `INSERT INTO products (slug, sku, name_en, category_id, price, stock_quantity, availability_status, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 'made_to_order', 1) ON CONFLICT DO NOTHING`,
        item.slug,
        item.sku,
        item.nameEn,
        cat.id,
        item.price,
        item.stockQuantity
      );
      if (pid > 0) {
        await db.run(
          `INSERT INTO inventory (product_id, available_qty, reserved_qty, low_stock_threshold, stock_mode)
           VALUES (?, ?, 0, 5, 'made_to_order') ON CONFLICT DO NOTHING`,
          pid,
          item.stockQuantity
        );
        imported++;
      }
    }
  });
  res.status(201).json({ imported });
});

// ========================
// CATEGORIES MANAGEMENT
// ========================
adminCatalogRouter.get('/categories', requirePermission('products.view'), async (_req, res) => {
  const rows = await db.all(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
     FROM categories c ORDER BY c.display_order ASC, c.id ASC`
  );
  res.json({ categories: rows });
});

adminCatalogRouter.post('/categories', requirePermission('categories.manage'), async (req, res) => {
  const schema = z.object({
    slug: z.string().min(2).max(100),
    nameEn: z.string().min(2).max(120),
    nameBn: z.string().max(120).optional().default(''),
    descriptionEn: z.string().max(500).optional().default(''),
    descriptionBn: z.string().max(500).optional().default(''),
    imageUrl: z.string().optional().default(''),
    parentId: z.coerce.number().int().positive().nullable().optional(),
    isPrimary: z.boolean().default(false),
    displayOrder: z.coerce.number().int().default(10),
    isActive: z.boolean().default(true),
    seoTitle: z.string().max(180).optional().default(''),
    seoDescription: z.string().max(320).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category fields' });
    return;
  }
  const d = parsed.data;
  try {
    const newId = await db.insertId(
      `INSERT INTO categories (slug, name_en, name_bn, description_en, description_bn, image_url, parent_id, is_primary, display_order, is_active, seo_title, seo_description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      d.slug.trim(),
      d.nameEn.trim(),
      d.nameBn.trim(),
      d.descriptionEn,
      d.descriptionBn,
      d.imageUrl,
      d.parentId ?? null,
      Number(d.isPrimary),
      d.displayOrder,
      Number(d.isActive),
      d.seoTitle,
      d.seoDescription
    );
    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'category_created',
      module: 'Categories',
      recordId: newId,
      updatedValue: d,
      req,
    });
    res.status(201).json({ id: newId });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create category' });
  }
});

adminCatalogRouter.put('/categories/:id', requirePermission('categories.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const d = req.body;
  try {
    await db.run(
      `UPDATE categories SET
        slug=?, name_en=?, name_bn=?, description_en=?, description_bn=?, image_url=?,
        parent_id=?, is_primary=?, display_order=?, is_active=?, seo_title=?, seo_description=?, updated_at=CURRENT_TIMESTAMP
       WHERE id = ?`,
      d.slug,
      d.nameEn,
      d.nameBn || '',
      d.descriptionEn || '',
      d.descriptionBn || '',
      d.imageUrl || '',
      d.parentId ?? null,
      Number(Boolean(d.isPrimary)),
      Number(d.displayOrder ?? 10),
      Number(d.isActive !== false),
      d.seoTitle || '',
      d.seoDescription || '',
      id
    );
    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'category_updated',
      module: 'Categories',
      recordId: id,
      updatedValue: d,
      req,
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update category' });
  }
});

adminCatalogRouter.delete('/categories/:id', requirePermission('categories.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const reassignToId = req.query.reassignTo ? Number(req.query.reassignTo) : null;

  const refRow = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM products WHERE category_id = ?`, id);
  const refCount = Number(refRow?.c ?? 0);
  if (refCount > 0 && !reassignToId) {
    res.status(409).json({
      error: `Cannot delete category referenced by ${refCount} products. Reassign products to another category first.`,
      productCount: refCount,
    });
    return;
  }

  await withTransaction(async () => {
    if (refCount > 0 && reassignToId) {
      await db.run(`UPDATE products SET category_id = ? WHERE category_id = ?`, reassignToId, id);
    }
    await db.run(`DELETE FROM categories WHERE id = ?`, id);
    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'category_deleted',
      module: 'Categories',
      recordId: id,
      updatedValue: { reassignToId },
      req,
    });
  });

  res.json({ ok: true });
});

// ========================
// INVENTORY & RAW MATERIALS
// ========================
adminCatalogRouter.get('/inventory', requirePermission('inventory.view'), async (_req, res) => {
  const [items, movements, materials] = await Promise.all([
    db.all(
      `SELECT i.*, p.name_en, p.sku, p.availability_status, c.name_en AS category_name
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       JOIN categories c ON c.id = p.category_id
       ORDER BY i.available_qty ASC`
    ),
    db.all(
      `SELECT m.*, p.name_en AS product_name, p.sku
       FROM inventory_movements m
       JOIN products p ON p.id = m.product_id
       ORDER BY m.id DESC LIMIT 60`
    ),
    db.all(`SELECT * FROM raw_materials ORDER BY name ASC`),
  ]);

  res.json({ items, movements, materials });
});

adminCatalogRouter.post('/inventory/:productId/adjust', requirePermission('inventory.adjust'), async (req, res) => {
  const productId = Number(req.params.productId);
  const schema = z.object({
    delta: z.coerce.number().int().refine((v) => v !== 0, 'Quantity change cannot be 0'),
    reason: z.string().min(3).max(240),
    stockMode: z.enum(['ready_stock', 'made_to_order', 'preorder', 'custom_only']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a non-zero quantity change and a reason.' });
    return;
  }

  try {
    await withTransaction(async () => {
      const inv = await db.get<{ available_qty: number; stock_mode: string }>(
        `SELECT available_qty, stock_mode FROM inventory WHERE product_id = ?`,
        productId
      );
      if (!inv) throw new Error('Inventory record not found.');

      const nextQty = Number(inv.available_qty) + parsed.data.delta;
      if (nextQty < 0) throw new Error('Stock quantity cannot go below zero.');

      const mode = parsed.data.stockMode || inv.stock_mode;

      await db.run(
        `UPDATE inventory SET available_qty = ?, stock_mode = ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?`,
        nextQty,
        mode,
        productId
      );
      await db.run(
        `UPDATE products SET stock_quantity = ?, availability_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        nextQty,
        mode,
        productId
      );
      await db.run(
        `INSERT INTO inventory_movements (product_id, change_type, quantity_delta, previous_qty, new_qty, reason, reference_type, admin_user_id)
         VALUES (?, ?, ?, ?, ?, ?, 'manual', ?)`,
        productId,
        parsed.data.delta > 0 ? 'manual_add' : 'manual_remove',
        parsed.data.delta,
        inv.available_qty,
        nextQty,
        parsed.data.reason.trim(),
        req.admin!.id
      );

      await logAdminActivity({
        adminUserId: req.admin!.id,
        adminEmail: req.admin!.email,
        actionType: 'stock_adjusted',
        module: 'Inventory',
        recordId: productId,
        previousValue: { available_qty: inv.available_qty },
        updatedValue: { available_qty: nextQty, reason: parsed.data.reason },
        req,
      });
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to adjust stock' });
  }
});

adminCatalogRouter.post('/inventory/materials', requirePermission('inventory.adjust'), async (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(120),
    category: z.string().min(2).max(60),
    unit: z.string().min(1).max(30),
    quantity: z.coerce.number().nonnegative(),
    lowThreshold: z.coerce.number().nonnegative().default(5),
    notes: z.string().max(240).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid raw material fields' });
    return;
  }
  const d = parsed.data;
  const newId = await db.insertId(
    `INSERT INTO raw_materials (name, category, unit, quantity, low_threshold, notes) VALUES (?, ?, ?, ?, ?, ?)`,
    d.name,
    d.category,
    d.unit,
    d.quantity,
    d.lowThreshold,
    d.notes
  );
  res.status(201).json({ id: newId });
});

adminCatalogRouter.patch('/inventory/materials/:id', requirePermission('inventory.adjust'), async (req, res) => {
  const id = Number(req.params.id);
  const quantity = Number(req.body?.quantity);
  if (Number.isNaN(quantity) || quantity < 0) {
    res.status(400).json({ error: 'Valid non-negative quantity required' });
    return;
  }
  await db.run(`UPDATE raw_materials SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, quantity, id);
  res.json({ ok: true });
});
