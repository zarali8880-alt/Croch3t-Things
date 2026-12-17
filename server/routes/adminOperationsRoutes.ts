import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { db, DB_PATH, getRawSqliteInstance, withTransaction } from '../db/database.js';
import { requireAdminAuth, requirePermission } from '../middleware/auth.js';
import { logAdminActivity } from '../utils/audit.js';
import { hashPassword } from '../utils/crypto.js';
import { saveBackupBufferToSupabase } from '../utils/storage.js';

export const adminOperationsRouter = express.Router();
adminOperationsRouter.use(requireAdminAuth);

function getBackupsDir(): string {
  if (process.env.VERCEL || db.isPostgres) {
    return path.join(os.tmpdir(), 'croch3t-backups');
  }
  return path.resolve(path.dirname(DB_PATH), 'backups');
}

async function buildJsonBackupPayload(): Promise<Record<string, unknown>> {
  const [
    categories,
    products,
    productImages,
    productVariants,
    inventory,
    customers,
    customerAddresses,
    orders,
    orderItems,
    orderStatusHistory,
    payments,
    refunds,
    shipments,
    customOrderRequests,
    customOrderQuotes,
    coupons,
    shippingZones,
    paymentMethods,
    reviews,
    websiteContent,
    homepageBanners,
    galleryImages,
    testimonials,
    faqs,
    newsletterSubscribers,
    businessSettings,
    rawMaterials,
  ] = await Promise.all([
    db.all(`SELECT * FROM categories ORDER BY id ASC`),
    db.all(`SELECT * FROM products ORDER BY id ASC`),
    db.all(`SELECT * FROM product_images ORDER BY id ASC`),
    db.all(`SELECT * FROM product_variants ORDER BY id ASC`),
    db.all(`SELECT * FROM inventory ORDER BY id ASC`),
    db.all(`SELECT * FROM customers ORDER BY id ASC`),
    db.all(`SELECT * FROM customer_addresses ORDER BY id ASC`),
    db.all(`SELECT * FROM orders ORDER BY id ASC`),
    db.all(`SELECT * FROM order_items ORDER BY id ASC`),
    db.all(`SELECT * FROM order_status_history ORDER BY id ASC`),
    db.all(`SELECT * FROM payments ORDER BY id ASC`),
    db.all(`SELECT * FROM refunds ORDER BY id ASC`),
    db.all(`SELECT * FROM shipments ORDER BY id ASC`),
    db.all(`SELECT * FROM custom_order_requests ORDER BY id ASC`),
    db.all(`SELECT * FROM custom_order_quotes ORDER BY id ASC`),
    db.all(`SELECT * FROM coupons ORDER BY id ASC`),
    db.all(`SELECT * FROM shipping_zones ORDER BY id ASC`),
    db.all(`SELECT * FROM payment_methods ORDER BY id ASC`),
    db.all(`SELECT * FROM reviews ORDER BY id ASC`),
    db.all(`SELECT * FROM website_content`),
    db.all(`SELECT * FROM homepage_banners ORDER BY id ASC`),
    db.all(`SELECT * FROM gallery_images ORDER BY id ASC`),
    db.all(`SELECT * FROM testimonials ORDER BY id ASC`),
    db.all(`SELECT * FROM faqs ORDER BY id ASC`),
    db.all(`SELECT * FROM newsletter_subscribers ORDER BY id ASC`),
    db.all(`SELECT * FROM business_settings`),
    db.all(`SELECT * FROM raw_materials ORDER BY id ASC`),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    source: db.isPostgres ? 'supabase-postgres' : 'sqlite',
    tables: {
      categories,
      products,
      productImages,
      productVariants,
      inventory,
      customers,
      customerAddresses,
      orders,
      orderItems,
      orderStatusHistory,
      payments,
      refunds,
      shipments,
      customOrderRequests,
      customOrderQuotes,
      coupons,
      shippingZones,
      paymentMethods,
      reviews,
      websiteContent,
      homepageBanners,
      galleryImages,
      testimonials,
      faqs,
      newsletterSubscribers,
      businessSettings,
      rawMaterials,
    },
  };
}

// ========================
// COUPONS
// ========================
adminOperationsRouter.get('/coupons', requirePermission('coupons.manage'), async (_req, res) => {
  const coupons = await db.all(`SELECT * FROM coupons ORDER BY id DESC`);
  res.json({ coupons });
});

adminOperationsRouter.post('/coupons', requirePermission('coupons.manage'), async (req, res) => {
  const schema = z.object({
    code: z.string().min(2).max(40),
    name: z.string().min(2).max(120),
    description: z.string().max(300).optional().default(''),
    discountType: z.enum(['percentage', 'fixed', 'free_delivery', 'product', 'category']),
    discountValue: z.coerce.number().nonnegative().default(0),
    minOrderAmount: z.coerce.number().nonnegative().default(0),
    maxDiscountAmount: z.coerce.number().nonnegative().nullable().optional(),
    startDate: z.string().optional().default(''),
    expiryDate: z.string().optional().default(''),
    usageLimit: z.coerce.number().int().positive().nullable().optional(),
    perCustomerLimit: z.coerce.number().int().positive().nullable().optional(),
    applicableCategoryId: z.coerce.number().int().positive().nullable().optional(),
    applicableProductId: z.coerce.number().int().positive().nullable().optional(),
    isActive: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon fields' });
    return;
  }
  const d = parsed.data;
  try {
    const newId = await db.insertId(
      `INSERT INTO coupons
       (code, name, description, discount_type, discount_value, min_order_amount, max_discount_amount,
        start_date, expiry_date, usage_limit, per_customer_limit, applicable_category_id, applicable_product_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      d.code.trim().toUpperCase(),
      d.name.trim(),
      d.description,
      d.discountType,
      d.discountValue,
      d.minOrderAmount,
      d.maxDiscountAmount ?? null,
      d.startDate || null,
      d.expiryDate || null,
      d.usageLimit ?? null,
      d.perCustomerLimit ?? null,
      d.applicableCategoryId ?? null,
      d.applicableProductId ?? null,
      Number(d.isActive)
    );
    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'coupon_created',
      module: 'Coupons',
      recordId: newId,
      updatedValue: d,
      req,
    });
    res.status(201).json({ id: newId });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create coupon' });
  }
});

adminOperationsRouter.patch('/coupons/:id', requirePermission('coupons.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const isActive = req.body?.isActive;
  if (typeof isActive === 'boolean') {
    await db.run(`UPDATE coupons SET is_active = ? WHERE id = ?`, Number(isActive), id);
  }
  res.json({ ok: true });
});

adminOperationsRouter.delete('/coupons/:id', requirePermission('coupons.manage'), async (req, res) => {
  const id = Number(req.params.id);
  await db.run(`DELETE FROM coupons WHERE id = ?`, id);
  res.json({ ok: true });
});

// ========================
// SHIPPING ZONES & SHIPMENTS
// ========================
adminOperationsRouter.get('/shipping', requirePermission('shipping.manage'), async (_req, res) => {
  const [zones, methods, shipments] = await Promise.all([
    db.all(`SELECT * FROM shipping_zones ORDER BY sort_order ASC, id ASC`),
    db.all(`SELECT * FROM shipping_methods ORDER BY id ASC`),
    db.all(
      `SELECT s.*, o.order_number, o.customer_name, o.district, o.area, o.order_status
       FROM shipments s
       JOIN orders o ON o.id = s.order_id
       ORDER BY s.id DESC LIMIT 100`
    ),
  ]);
  res.json({ zones, methods, shipments });
});

adminOperationsRouter.post('/shipping/zones', requirePermission('shipping.manage'), async (req, res) => {
  const schema = z.object({
    code: z.string().min(2).max(60),
    labelEn: z.string().min(2).max(160),
    labelBn: z.string().max(160).optional().default(''),
    district: z.string().max(80).optional().default(''),
    area: z.string().max(80).optional().default(''),
    charge: z.coerce.number().nonnegative(),
    freeThreshold: z.coerce.number().nonnegative().nullable().optional(),
    estimatedDays: z.string().max(60).optional().default(''),
    isActive: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid shipping zone' });
    return;
  }
  const d = parsed.data;
  const newId = await db.insertId(
    `INSERT INTO shipping_zones (code, label_en, label_bn, district, area, charge, free_threshold, estimated_days, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    d.code.trim(),
    d.labelEn,
    d.labelBn,
    d.district,
    d.area,
    d.charge,
    d.freeThreshold ?? null,
    d.estimatedDays,
    Number(d.isActive)
  );
  res.status(201).json({ id: newId });
});

adminOperationsRouter.put('/shipping/zones/:id', requirePermission('shipping.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const d = req.body;
  await db.run(
    `UPDATE shipping_zones SET label_en=?, label_bn=?, district=?, area=?, charge=?, free_threshold=?, estimated_days=?, is_active=? WHERE id=?`,
    d.labelEn,
    d.labelBn || '',
    d.district || '',
    d.area || '',
    Number(d.charge || 0),
    d.freeThreshold !== '' && d.freeThreshold !== null && d.freeThreshold !== undefined ? Number(d.freeThreshold) : null,
    d.estimatedDays || '',
    Number(d.isActive !== false),
    id
  );
  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'shipping_zone_updated',
    module: 'Shipping',
    recordId: id,
    updatedValue: d,
    req,
  });
  res.json({ ok: true });
});

adminOperationsRouter.delete('/shipping/zones/:id', requirePermission('shipping.manage'), async (req, res) => {
  await db.run(`DELETE FROM shipping_zones WHERE id = ?`, Number(req.params.id));
  res.json({ ok: true });
});

// ========================
// PAYMENTS & REFUNDS
// ========================
adminOperationsRouter.get('/payments', requirePermission('payments.view'), async (_req, res) => {
  const [methods, transactions, refunds] = await Promise.all([
    db.all(`SELECT * FROM payment_methods ORDER BY sort_order ASC`),
    db.all(
      `SELECT p.*, o.order_number, o.customer_name, o.customer_phone, o.order_status
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       ORDER BY p.id DESC LIMIT 100`
    ),
    db.all(
      `SELECT r.*, o.order_number, o.customer_name
       FROM refunds r
       JOIN orders o ON o.id = r.order_id
       ORDER BY r.id DESC LIMIT 50`
    ),
  ]);
  res.json({ methods, transactions, refunds });
});

adminOperationsRouter.put('/payments/methods/:id', requirePermission('payments.verify'), async (req, res) => {
  const id = Number(req.params.id);
  const d = req.body;
  await db.run(
    `UPDATE payment_methods SET is_enabled = ?, instructions = ?, requires_reference = ? WHERE id = ?`,
    Number(Boolean(d.isEnabled)),
    String(d.instructions || ''),
    Number(Boolean(d.requiresReference)),
    id
  );
  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'payment_method_updated',
    module: 'Payments',
    recordId: id,
    updatedValue: d,
    req,
  });
  res.json({ ok: true });
});

adminOperationsRouter.patch('/payments/:id/verify', requirePermission('payments.verify'), async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['unpaid', 'pending_verification', 'paid', 'failed']),
    transactionId: z.string().max(120).optional(),
    notes: z.string().max(400).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment verification input' });
    return;
  }

  const payment = await db.get<Record<string, unknown>>(`SELECT * FROM payments WHERE id = ?`, id);
  if (!payment) {
    res.status(404).json({ error: 'Payment record not found' });
    return;
  }

  await withTransaction(async () => {
    await db.run(
      `UPDATE payments SET
         status = ?,
         transaction_id = COALESCE(NULLIF(?, ''), transaction_id),
         notes = ?,
         verified_by_admin_id = ?,
         verified_at = CASE WHEN ? = 'paid' THEN CURRENT_TIMESTAMP ELSE verified_at END
       WHERE id = ?`,
      parsed.data.status,
      parsed.data.transactionId || '',
      parsed.data.notes,
      req.admin!.id,
      parsed.data.status,
      id
    );

    await db.run(
      `UPDATE orders SET payment_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      parsed.data.status,
      Number(payment.order_id)
    );

    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'payment_verified',
      module: 'Payments',
      recordId: id,
      previousValue: { status: payment.status },
      updatedValue: { status: parsed.data.status, transactionId: parsed.data.transactionId },
      req,
    });
  });

  res.json({ ok: true });
});

adminOperationsRouter.post('/payments/:orderId/refund', requirePermission('payments.refund'), async (req, res) => {
  const orderId = Number(req.params.orderId);
  const schema = z.object({
    amount: z.coerce.number().positive(),
    reason: z.string().min(3).max(400),
    fullRefund: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide refund amount and reason.' });
    return;
  }

  await withTransaction(async () => {
    const payRow = await db.get<{ id: number }>(
      `SELECT id FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1`,
      orderId
    );
    await db.run(
      `INSERT INTO refunds (order_id, payment_id, amount, reason, recorded_by_admin_id) VALUES (?, ?, ?, ?, ?)`,
      orderId,
      payRow?.id ?? null,
      parsed.data.amount,
      parsed.data.reason,
      req.admin!.id
    );
    const nextPayStatus = parsed.data.fullRefund ? 'refunded' : 'partially_refunded';
    await db.run(
      `UPDATE orders SET payment_status = ?, order_status = CASE WHEN ? = 1 THEN 'refunded' ELSE order_status END, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      nextPayStatus,
      Number(parsed.data.fullRefund),
      orderId
    );
    if (payRow) {
      await db.run(`UPDATE payments SET status = ? WHERE id = ?`, nextPayStatus, payRow.id);
    }
    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'refund_recorded',
      module: 'Payments',
      recordId: orderId,
      updatedValue: parsed.data,
      req,
    });
  });
  res.status(201).json({ ok: true });
});

// ========================
// REVIEWS MODERATION
// ========================
adminOperationsRouter.get('/reviews', requirePermission('reviews.moderate'), async (_req, res) => {
  const reviews = await db.all(
    `SELECT r.*, p.name_en AS product_name
     FROM reviews r
     LEFT JOIN products p ON p.id = r.product_id
     ORDER BY r.id DESC`
  );
  res.json({ reviews });
});

adminOperationsRouter.patch('/reviews/:id', requirePermission('reviews.moderate'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, isFeatured } = req.body;
  if (status) {
    await db.run(`UPDATE reviews SET status = ? WHERE id = ?`, status, id);
  }
  if (typeof isFeatured === 'boolean') {
    await db.run(`UPDATE reviews SET is_featured = ? WHERE id = ?`, Number(isFeatured), id);
  }
  res.json({ ok: true });
});

adminOperationsRouter.delete('/reviews/:id', requirePermission('reviews.moderate'), async (req, res) => {
  await db.run(`DELETE FROM reviews WHERE id = ?`, Number(req.params.id));
  res.json({ ok: true });
});

// ========================
// WEBSITE CONTENT / CMS
// ========================
adminOperationsRouter.get('/content', requirePermission('content.edit'), async (_req, res) => {
  const [sections, banners, gallery, testimonials, faqs] = await Promise.all([
    db.all<{
      key: string;
      section: string;
      value_json: string;
      status: string;
      updated_at: string;
    }>(`SELECT * FROM website_content`),
    db.all(`SELECT * FROM homepage_banners ORDER BY sort_order ASC, id DESC`),
    db.all(`SELECT * FROM gallery_images ORDER BY sort_order ASC, id ASC`),
    db.all(`SELECT * FROM testimonials ORDER BY id DESC`),
    db.all(`SELECT * FROM faqs ORDER BY sort_order ASC, id ASC`),
  ]);

  const content: Record<string, unknown> = {};
  for (const s of sections) {
    content[s.key] = { ...JSON.parse(s.value_json), _status: s.status, _updatedAt: s.updated_at };
  }
  res.json({ content, banners, gallery, testimonials, faqs });
});

adminOperationsRouter.put('/content/:key', requirePermission('content.edit'), async (req, res) => {
  const key = String(req.params.key);
  const status = String(req.body?.status || 'published');
  const payload = { ...req.body };
  delete payload.status;

  await db.run(
    `INSERT INTO website_content (key, section, value_json, status, updated_at)
     VALUES (?, 'homepage', ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, status = excluded.status, updated_at = CURRENT_TIMESTAMP`,
    key,
    JSON.stringify(payload),
    status
  );

  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'cms_section_updated',
    module: 'Website',
    recordId: key,
    updatedValue: payload,
    req,
  });
  res.json({ ok: true });
});

adminOperationsRouter.post('/content/banners', requirePermission('content.edit'), async (req, res) => {
  const d = req.body;
  const newId = await db.insertId(
    `INSERT INTO homepage_banners (title_en, title_bn, description_en, description_bn, image_url, cta_label_en, cta_label_bn, cta_url, start_date, end_date, is_active, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    d.titleEn || 'Banner',
    d.titleBn || '',
    d.descriptionEn || '',
    d.descriptionBn || '',
    d.imageUrl || '',
    d.ctaLabelEn || '',
    d.ctaLabelBn || '',
    d.ctaUrl || '/shop',
    d.startDate || null,
    d.endDate || null,
    Number(d.isActive !== false),
    Number(d.sortOrder ?? 1)
  );
  res.status(201).json({ id: newId });
});

adminOperationsRouter.delete('/content/banners/:id', requirePermission('content.edit'), async (req, res) => {
  await db.run(`DELETE FROM homepage_banners WHERE id = ?`, Number(req.params.id));
  res.json({ ok: true });
});

adminOperationsRouter.post('/content/gallery', requirePermission('content.edit'), async (req, res) => {
  const d = req.body;
  const newId = await db.insertId(
    `INSERT INTO gallery_images (image_url, caption_en, caption_bn, alt_text, category_slug, sort_order, is_active, is_sample_preview)
     VALUES (?, ?, ?, ?, ?, ?, 1, 0)`,
    d.imageUrl,
    d.captionEn || '',
    d.captionBn || '',
    d.altText || '',
    d.categorySlug || 'flowers',
    Number(d.sortOrder ?? 10)
  );
  res.status(201).json({ id: newId });
});

adminOperationsRouter.patch('/content/gallery/:id', requirePermission('content.edit'), async (req, res) => {
  const id = Number(req.params.id);
  const d = req.body;
  await db.run(
    `UPDATE gallery_images SET caption_en=COALESCE(?, caption_en), alt_text=COALESCE(?, alt_text), sort_order=COALESCE(?, sort_order), is_active=COALESCE(?, is_active) WHERE id=?`,
    d.captionEn ?? null,
    d.altText ?? null,
    d.sortOrder ?? null,
    typeof d.isActive === 'boolean' ? Number(d.isActive) : null,
    id
  );
  res.json({ ok: true });
});

adminOperationsRouter.delete('/content/gallery/:id', requirePermission('content.edit'), async (req, res) => {
  await db.run(`DELETE FROM gallery_images WHERE id = ?`, Number(req.params.id));
  res.json({ ok: true });
});

adminOperationsRouter.post('/content/testimonials', requirePermission('content.edit'), async (req, res) => {
  const d = req.body;
  const newId = await db.insertId(
    `INSERT INTO testimonials (customer_name, location, quote_en, quote_bn, is_verified, is_active)
     VALUES (?, ?, ?, ?, 1, 1)`,
    d.customerName,
    d.location || '',
    d.quoteEn,
    d.quoteBn || ''
  );
  res.status(201).json({ id: newId });
});

adminOperationsRouter.delete('/content/testimonials/:id', requirePermission('content.edit'), async (req, res) => {
  await db.run(`DELETE FROM testimonials WHERE id = ?`, Number(req.params.id));
  res.json({ ok: true });
});

adminOperationsRouter.post('/content/faqs', requirePermission('content.edit'), async (req, res) => {
  const d = req.body;
  const newId = await db.insertId(
    `INSERT INTO faqs (category, question_en, question_bn, answer_en, answer_bn, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    d.category || 'General',
    d.questionEn,
    d.questionBn || '',
    d.answerEn,
    d.answerBn || '',
    Number(d.sortOrder ?? 10)
  );
  res.status(201).json({ id: newId });
});

adminOperationsRouter.delete('/content/faqs/:id', requirePermission('content.edit'), async (req, res) => {
  await db.run(`DELETE FROM faqs WHERE id = ?`, Number(req.params.id));
  res.json({ ok: true });
});

// ========================
// NEWSLETTER & CONTACT MESSAGES
// ========================
adminOperationsRouter.get('/newsletter', requirePermission('newsletter.view'), async (_req, res) => {
  const subscribers = await db.all(`SELECT * FROM newsletter_subscribers ORDER BY id DESC`);
  res.json({ subscribers });
});

// ========================
// REPORTS & ANALYTICS
// ========================
adminOperationsRouter.get('/reports', requirePermission('reports.view'), async (req, res) => {
  const from = req.query.from ? `${String(req.query.from)} 00:00:00` : '1970-01-01 00:00:00';
  const to = req.query.to ? `${String(req.query.to)} 23:59:59` : '2999-12-31 23:59:59';

  const [summaryRow, refundsRow, ordersByStatus, productSales, topCustomers] = await Promise.all([
    db.get<Record<string, number>>(
      `SELECT
         COUNT(*) AS "totalOrders",
         COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned','refunded') AND payment_status != 'refunded' THEN subtotal ELSE 0 END), 0) AS "grossSales",
         COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned','refunded') AND payment_status != 'refunded' THEN discount_amount ELSE 0 END), 0) AS discounts,
         COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned','refunded') AND payment_status != 'refunded' THEN delivery_charge ELSE 0 END), 0) AS "deliveryCharges",
         COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned','refunded') AND payment_status != 'refunded' THEN total_amount ELSE 0 END), 0) AS "netRevenue"
       FROM orders
       WHERE created_at BETWEEN ? AND ?`,
      from,
      to
    ),
    db.get<{ refundedAmount: number }>(
      `SELECT COALESCE(SUM(amount), 0) AS "refundedAmount" FROM refunds WHERE created_at BETWEEN ? AND ?`,
      from,
      to
    ),
    db.all(
      `SELECT order_status AS status, COUNT(*) AS count FROM orders WHERE created_at BETWEEN ? AND ? GROUP BY order_status`,
      from,
      to
    ),
    db.all(
      `SELECT oi.product_name_snapshot AS name, oi.sku_snapshot AS sku,
              SUM(oi.quantity) AS "unitsSold", SUM(oi.line_total) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.order_status NOT IN ('cancelled','returned','refunded') AND o.created_at BETWEEN ? AND ?
       GROUP BY oi.product_name_snapshot, oi.sku_snapshot
       ORDER BY revenue DESC`,
      from,
      to
    ),
    db.all(
      `SELECT c.full_name, c.phone, COUNT(o.id) AS "ordersCount",
              COALESCE(SUM(o.total_amount), 0) AS "lifetimeValue"
       FROM customers c
       JOIN orders o ON o.customer_id = c.id
       WHERE o.order_status NOT IN ('cancelled','returned','refunded')
       GROUP BY c.id, c.full_name, c.phone
       ORDER BY "lifetimeValue" DESC LIMIT 20`
    ),
  ]);

  const summary = summaryRow || { totalOrders: 0, grossSales: 0, discounts: 0, deliveryCharges: 0, netRevenue: 0 };
  const totalOrders = Number(summary.totalOrders || 0);
  const netRevenue = Number(summary.netRevenue || 0);

  res.json({
    summary: {
      totalOrders,
      grossSales: Number(summary.grossSales || 0),
      discounts: Number(summary.discounts || 0),
      deliveryCharges: Number(summary.deliveryCharges || 0),
      netRevenue,
      refundedAmount: Number(refundsRow?.refundedAmount || 0),
      averageOrderValue: totalOrders > 0 ? Math.round(netRevenue / totalOrders) : 0,
    },
    ordersByStatus,
    productSales,
    topCustomers,
  });
});

// ========================
// NOTIFICATIONS
// ========================
adminOperationsRouter.get('/notifications', async (_req, res) => {
  const [notifications, unreadRow] = await Promise.all([
    db.all(`SELECT * FROM notifications ORDER BY id DESC LIMIT 30`),
    db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM notifications WHERE is_read = 0`),
  ]);
  res.json({ notifications, unreadCount: Number(unreadRow?.c ?? 0) });
});

adminOperationsRouter.patch('/notifications/read-all', async (_req, res) => {
  await db.run(`UPDATE notifications SET is_read = 1`);
  res.json({ ok: true });
});

// ========================
// ADMIN USERS, ROLES & ACTIVITY LOGS
// ========================
adminOperationsRouter.get('/users', requirePermission('security.manage_users'), async (_req, res) => {
  const [users, roles, permissions, rolePermissions] = await Promise.all([
    db.all(
      `SELECT u.id, u.full_name, u.email, u.is_active, u.totp_enabled, u.last_login_at, u.created_at,
              r.id AS role_id, r.slug AS role_slug, r.name AS role_name
       FROM admin_users u
       JOIN roles r ON r.id = u.role_id
       ORDER BY u.id ASC`
    ),
    db.all(`SELECT * FROM roles ORDER BY id ASC`),
    db.all(`SELECT * FROM permissions ORDER BY module ASC, id ASC`),
    db.all(`SELECT * FROM role_permissions`),
  ]);
  res.json({ users, roles, permissions, rolePermissions });
});

adminOperationsRouter.post('/users', requirePermission('security.manage_users'), async (req, res) => {
  const schema = z.object({
    fullName: z.string().min(2).max(100),
    email: z.string().email().max(160),
    password: z.string().min(8).max(128),
    roleId: z.coerce.number().int().positive(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid name, email, role, and 8+ char password required.' });
    return;
  }
  try {
    const newId = await db.insertId(
      `INSERT INTO admin_users (full_name, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, 1)`,
      parsed.data.fullName.trim(),
      parsed.data.email.toLowerCase().trim(),
      hashPassword(parsed.data.password),
      parsed.data.roleId
    );
    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'admin_user_created',
      module: 'Security',
      recordId: newId,
      updatedValue: { email: parsed.data.email, roleId: parsed.data.roleId },
      req,
    });
    res.status(201).json({ id: newId });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create admin user' });
  }
});

adminOperationsRouter.patch('/users/:id', requirePermission('security.manage_users'), async (req, res) => {
  const id = Number(req.params.id);
  const { roleId, isActive, resetPassword } = req.body;
  if (id === req.admin!.id && isActive === false) {
    res.status(400).json({ error: 'You cannot disable your own account.' });
    return;
  }
  if (roleId) {
    await db.run(`UPDATE admin_users SET role_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, Number(roleId), id);
  }
  if (typeof isActive === 'boolean') {
    await db.run(`UPDATE admin_users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, Number(isActive), id);
    if (!isActive) {
      await db.run(`UPDATE admin_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE admin_user_id = ?`, id);
    }
  }
  if (typeof resetPassword === 'string' && resetPassword.length >= 8) {
    await db.run(
      `UPDATE admin_users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      hashPassword(resetPassword),
      id
    );
  }
  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'admin_user_updated',
    module: 'Security',
    recordId: id,
    updatedValue: { roleId, isActive, passwordReset: Boolean(resetPassword) },
    req,
  });
  res.json({ ok: true });
});

adminOperationsRouter.get('/logs', requirePermission('security.view_logs'), async (req, res) => {
  const moduleFilter = String(req.query.module || 'all');
  const logs =
    moduleFilter === 'all'
      ? await db.all(`SELECT * FROM admin_activity_logs ORDER BY id DESC LIMIT 150`)
      : await db.all(`SELECT * FROM admin_activity_logs WHERE module = ? ORDER BY id DESC LIMIT 150`, moduleFilter);
  res.json({ logs });
});

// ========================
// SETTINGS & DATABASE BACKUPS
// ========================
adminOperationsRouter.get('/settings', requirePermission('settings.manage'), async (_req, res) => {
  const rows = await db.all<{ key: string; value_json: string }>(`SELECT key, value_json FROM business_settings`);
  const settings: Record<string, unknown> = {};
  for (const r of rows) settings[r.key] = JSON.parse(r.value_json);
  res.json({ settings });
});

adminOperationsRouter.put('/settings/:key', requirePermission('settings.manage'), async (req, res) => {
  const key = String(req.params.key);
  await db.run(
    `INSERT INTO business_settings (key, value_json, updated_at)
     VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = CURRENT_TIMESTAMP`,
    key,
    JSON.stringify(req.body || {})
  );
  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'settings_updated',
    module: 'Settings',
    recordId: key,
    updatedValue: req.body,
    req,
  });
  res.json({ ok: true });
});

adminOperationsRouter.get('/backups', requirePermission('backups.manage'), async (_req, res) => {
  const backups = await db.all(`SELECT * FROM backup_history ORDER BY id DESC LIMIT 30`);
  res.json({ backups, dbPath: DB_PATH });
});

adminOperationsRouter.post('/backups', requirePermission('backups.manage'), async (req, res) => {
  const backupsDir = getBackupsDir();
  fs.mkdirSync(backupsDir, { recursive: true });

  try {
    if (!db.isPostgres) {
      const sqlite = await getRawSqliteInstance();
      if (!sqlite) throw new Error('SQLite database handle unavailable');
      const { backup } = await import('node:sqlite');
      const fileName = `croch3t-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.db`;
      const destPath = path.join(backupsDir, fileName);
      await backup(sqlite, destPath);
      const stat = fs.statSync(destPath);

      await db.run(
        `INSERT INTO backup_history (file_name, file_size_bytes, status, created_by_admin_id, notes)
         VALUES (?, ?, 'completed', ?, 'Manual SQLite online backup')`,
        fileName,
        stat.size,
        req.admin!.id
      );

      await logAdminActivity({
        adminUserId: req.admin!.id,
        adminEmail: req.admin!.email,
        actionType: 'database_backup_created',
        module: 'Backups',
        recordId: fileName,
        updatedValue: { sizeBytes: stat.size },
        req,
      });

      res.status(201).json({ fileName, sizeBytes: stat.size });
      return;
    }

    // Supabase PostgreSQL / Serverless: export full JSON snapshot
    const fileName = `croch3t-snapshot-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    const payload = await buildJsonBackupPayload();
    const jsonBuffer = Buffer.from(JSON.stringify(payload, null, 2), 'utf8');
    const destPath = path.join(backupsDir, fileName);
    fs.writeFileSync(destPath, jsonBuffer);

    const supabaseUrl = await saveBackupBufferToSupabase(fileName, jsonBuffer, 'application/json');
    const note = supabaseUrl
      ? 'PostgreSQL JSON snapshot synced to Supabase Storage'
      : 'PostgreSQL JSON snapshot export';

    await db.run(
      `INSERT INTO backup_history (file_name, file_size_bytes, status, created_by_admin_id, notes)
       VALUES (?, ?, 'completed', ?, ?)`,
      fileName,
      jsonBuffer.byteLength,
      req.admin!.id,
      note
    );

    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'database_backup_created',
      module: 'Backups',
      recordId: fileName,
      updatedValue: { sizeBytes: jsonBuffer.byteLength, supabaseUrl },
      req,
    });

    res.status(201).json({ fileName, sizeBytes: jsonBuffer.byteLength, downloadUrl: supabaseUrl });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Backup failed' });
  }
});

adminOperationsRouter.get('/backups/:fileName/download', requirePermission('backups.manage'), async (req, res) => {
  const safeName = path.basename(String(req.params.fileName));
  const target = path.join(getBackupsDir(), safeName);
  if (fs.existsSync(target)) {
    res.download(target, safeName);
    return;
  }

  // On serverless Vercel / PostgreSQL, /tmp may have reset between cold starts; stream fresh JSON snapshot
  if (db.isPostgres && safeName.endsWith('.json')) {
    const payload = await buildJsonBackupPayload();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.send(JSON.stringify(payload, null, 2));
    return;
  }

  res.status(404).json({ error: 'Backup file not found' });
});
