import express from 'express';
import { z } from 'zod';
import { db, withTransaction } from '../db/database.js';
import { imageUpload } from '../middleware/upload.js';
import { createAdminNotification } from '../utils/audit.js';
import { persistUploadedFile } from '../utils/storage.js';

export const storefrontRouter = express.Router();

function parseJsonSafe<T>(val: string | null | undefined, fallback: T): T {
  if (!val) return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

function buildProductPayload(
  row: Record<string, unknown>,
  images: Array<{ image_url: string }>,
  variants: Record<string, unknown>[]
) {
  return {
    id: String(row.id),
    numericId: Number(row.id),
    slug: row.slug,
    sku: row.sku,
    name: { en: row.name_en, bn: row.name_bn || row.name_en },
    shortDescription: { en: row.short_desc_en, bn: row.short_desc_bn || row.short_desc_en },
    description: { en: row.full_desc_en, bn: row.full_desc_bn || row.full_desc_en },
    categorySlug: row.category_slug,
    categoryId: Number(row.category_id),
    price: Number(row.price),
    salePrice: row.sale_price !== null && row.sale_price !== undefined ? Number(row.sale_price) : undefined,
    stockQuantity: Number(row.stock_quantity),
    images: images.length > 0 ? images.map((i) => i.image_url) : ['/images/placeholder/item'],
    colors: parseJsonSafe(row.colors_json as string, []),
    sizes: parseJsonSafe(row.sizes_json as string, []),
    variants,
    availability: row.availability_status,
    featured: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    customizable: Boolean(row.is_customizable),
    customizationHint: row.customization_hint_en
      ? { en: row.customization_hint_en, bn: row.customization_hint_bn || row.customization_hint_en }
      : undefined,
    materials: row.materials || '',
    productionTime: row.production_time || '',
    seoTitle: row.seo_title || '',
    seoDescription: row.seo_description || '',
    createdAt: row.created_at,
    isDemo: Boolean(row.is_demo),
  };
}

async function mapProductRow(row: Record<string, unknown>) {
  const pid = Number(row.id);
  const [images, variants] = await Promise.all([
    db.all<{ image_url: string }>(
      `SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_main DESC, sort_order ASC, id ASC`,
      pid
    ),
    db.all(
      `SELECT id, sku, color_name, color_hex, size_name, design_variation, price_override, stock_quantity
       FROM product_variants WHERE product_id = ? AND is_active = 1`,
      pid
    ),
  ]);
  return buildProductPayload(row, images, variants);
}

async function evaluateCoupon(
  code: string,
  subtotal: number,
  customerPhone: string,
  items: Array<{ productId: number; categoryId: number }>
): Promise<{ valid: boolean; reason?: string; couponId?: number; discountAmount: number; freeDelivery: boolean }> {
  const coupon = await db.get<Record<string, unknown>>(
    `SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1`,
    code.trim()
  );

  if (!coupon) {
    return { valid: false, reason: 'Coupon code not found or inactive.', discountAmount: 0, freeDelivery: false };
  }

  const now = Date.now();
  if (coupon.start_date && new Date(String(coupon.start_date)).getTime() > now) {
    return { valid: false, reason: 'This coupon is not active yet.', discountAmount: 0, freeDelivery: false };
  }
  if (coupon.expiry_date && new Date(String(coupon.expiry_date)).getTime() < now) {
    return { valid: false, reason: 'This coupon has expired.', discountAmount: 0, freeDelivery: false };
  }
  if (coupon.usage_limit !== null && coupon.usage_limit !== undefined && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
    return { valid: false, reason: 'This coupon has reached its usage limit.', discountAmount: 0, freeDelivery: false };
  }
  if (coupon.per_customer_limit !== null && coupon.per_customer_limit !== undefined && customerPhone) {
    const usedRow = await db.get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM coupon_usage WHERE coupon_id = ? AND customer_phone = ?`,
      Number(coupon.id),
      customerPhone
    );
    if (Number(usedRow?.c ?? 0) >= Number(coupon.per_customer_limit)) {
      return { valid: false, reason: 'You have already used this coupon.', discountAmount: 0, freeDelivery: false };
    }
  }
  if (subtotal < Number(coupon.min_order_amount || 0)) {
    return {
      valid: false,
      reason: `Minimum order amount of ৳${Number(coupon.min_order_amount)} required.`,
      discountAmount: 0,
      freeDelivery: false,
    };
  }

  if (coupon.applicable_category_id) {
    const hasCat = items.some((i) => i.categoryId === Number(coupon.applicable_category_id));
    if (!hasCat) {
      return { valid: false, reason: 'Coupon does not apply to items in your cart.', discountAmount: 0, freeDelivery: false };
    }
  }
  if (coupon.applicable_product_id) {
    const hasProd = items.some((i) => i.productId === Number(coupon.applicable_product_id));
    if (!hasProd) {
      return { valid: false, reason: 'Coupon does not apply to selected products.', discountAmount: 0, freeDelivery: false };
    }
  }

  const type = String(coupon.discount_type);
  const val = Number(coupon.discount_value || 0);
  let discountAmount = 0;
  let freeDelivery = false;

  if (type === 'free_delivery') {
    freeDelivery = true;
  } else if (type === 'percentage' || type === 'category' || type === 'product') {
    discountAmount = Math.round((subtotal * val) / 100);
    if (coupon.max_discount_amount !== null && coupon.max_discount_amount !== undefined) {
      discountAmount = Math.min(discountAmount, Number(coupon.max_discount_amount));
    }
  } else if (type === 'fixed') {
    discountAmount = Math.min(subtotal, val);
  }

  return {
    valid: true,
    couponId: Number(coupon.id),
    discountAmount,
    freeDelivery,
  };
}

// GET /api/storefront/bootstrap
storefrontRouter.get('/bootstrap', async (_req, res) => {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [
    catRows,
    prodRows,
    allImages,
    allVariants,
    contentRows,
    banners,
    galleryRows,
    testimonialRows,
    faqRows,
    shippingZoneRows,
    paymentMethodRows,
    settingsRows,
  ] = await Promise.all([
    db.all<Record<string, unknown>>(
      `SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC, id ASC`
    ),
    db.all<Record<string, unknown>>(
      `SELECT p.*, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1 AND c.is_active = 1
       ORDER BY c.display_order ASC, p.is_featured DESC, p.created_at DESC`
    ),
    db.all<{ product_id: number; image_url: string }>(
      `SELECT product_id, image_url FROM product_images ORDER BY is_main DESC, sort_order ASC, id ASC`
    ),
    db.all<Record<string, unknown>>(
      `SELECT id, product_id, sku, color_name, color_hex, size_name, design_variation, price_override, stock_quantity
       FROM product_variants WHERE is_active = 1 ORDER BY id ASC`
    ),
    db.all<{ key: string; value_json: string }>(
      `SELECT key, value_json FROM website_content WHERE status = 'published'`
    ),
    db.all(
      `SELECT * FROM homepage_banners
       WHERE is_active = 1
         AND (start_date IS NULL OR start_date = '' OR start_date <= ?)
         AND (end_date IS NULL OR end_date = '' OR end_date >= ?)
       ORDER BY sort_order ASC`,
      todayIso,
      todayIso
    ),
    db.all<Record<string, unknown>>(`SELECT * FROM gallery_images WHERE is_active = 1 ORDER BY sort_order ASC`),
    db.all<Record<string, unknown>>(`SELECT * FROM testimonials WHERE is_active = 1 AND is_verified = 1 ORDER BY id DESC`),
    db.all<Record<string, unknown>>(`SELECT * FROM faqs WHERE is_active = 1 ORDER BY sort_order ASC, id ASC`),
    db.all<Record<string, unknown>>(`SELECT * FROM shipping_zones WHERE is_active = 1 ORDER BY sort_order ASC`),
    db.all<Record<string, unknown>>(`SELECT * FROM payment_methods WHERE is_enabled = 1 ORDER BY sort_order ASC`),
    db.all<{ key: string; value_json: string }>(
      `SELECT key, value_json FROM business_settings WHERE key IN ('general', 'contact', 'seo')`
    ),
  ]);

  const categories = catRows.map((c) => ({
    id: Number(c.id),
    slug: c.slug,
    name: { en: c.name_en, bn: c.name_bn || c.name_en },
    description: { en: c.description_en, bn: c.description_bn || c.description_en },
    image: c.image_url,
    isPrimary: Boolean(c.is_primary),
    sortOrder: Number(c.display_order),
    seoTitle: c.seo_title || '',
    seoDescription: c.seo_description || '',
  }));

  const imagesByProd = new Map<number, Array<{ image_url: string }>>();
  for (const img of allImages) {
    const pid = Number(img.product_id);
    const list = imagesByProd.get(pid) || [];
    list.push({ image_url: img.image_url });
    imagesByProd.set(pid, list);
  }

  const variantsByProd = new Map<number, Record<string, unknown>[]>();
  for (const v of allVariants) {
    const pid = Number(v.product_id);
    const list = variantsByProd.get(pid) || [];
    list.push(v);
    variantsByProd.set(pid, list);
  }

  const products = prodRows.map((row) =>
    buildProductPayload(
      row,
      imagesByProd.get(Number(row.id)) || [],
      variantsByProd.get(Number(row.id)) || []
    )
  );

  const content: Record<string, unknown> = {};
  for (const row of contentRows) {
    content[row.key] = parseJsonSafe(row.value_json, {});
  }

  const gallery = galleryRows.map((g) => ({
    id: String(g.id),
    image: g.image_url,
    caption: { en: g.caption_en, bn: g.caption_bn || g.caption_en },
    altText: g.alt_text || g.caption_en,
    categorySlug: g.category_slug,
    linkUrl: g.link_url || '',
    isSamplePreview: Boolean(g.is_sample_preview),
  }));

  const testimonials = testimonialRows.map((t) => ({
    id: String(t.id),
    customerName: t.customer_name,
    location: t.location,
    quote: { en: t.quote_en, bn: t.quote_bn || t.quote_en },
    verified: Boolean(t.is_verified),
  }));

  const faqs = faqRows.map((f) => ({
    id: String(f.id),
    category: f.category,
    question: { en: f.question_en, bn: f.question_bn || f.question_en },
    answer: { en: f.answer_en, bn: f.answer_bn || f.answer_en },
  }));

  const shippingZones = shippingZoneRows.map((z) => ({
    id: z.code,
    numericId: Number(z.id),
    label: { en: z.label_en, bn: z.label_bn || z.label_en },
    charge: Number(z.charge),
    freeThreshold: z.free_threshold !== null && z.free_threshold !== undefined ? Number(z.free_threshold) : null,
    estimatedDays: z.estimated_days || '',
    enabled: true,
  }));

  const paymentMethods = paymentMethodRows.map((m) => ({
    id: m.code,
    label: { en: m.label_en, bn: m.label_bn || m.label_en },
    description: { en: m.description_en, bn: m.description_bn || m.description_en },
    instructions: m.instructions || '',
    requiresReference: Boolean(m.requires_reference),
    enabled: true,
  }));

  const settings: Record<string, unknown> = {};
  for (const s of settingsRows) {
    settings[s.key] = parseJsonSafe(s.value_json, {});
  }

  res.json({
    categories,
    products,
    content,
    banners,
    gallery,
    testimonials,
    faqs,
    shippingZones,
    paymentMethods,
    settings,
  });
});

// GET /api/storefront/products/:slug
storefrontRouter.get('/products/:slug', async (req, res) => {
  const row = await db.get<Record<string, unknown>>(
    `SELECT p.*, c.slug AS category_slug
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ? AND p.is_active = 1`,
    req.params.slug
  );

  if (!row) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const [product, reviews] = await Promise.all([
    mapProductRow(row),
    db.all(
      `SELECT id, customer_name, rating, review_text, review_image_url, is_featured, created_at
       FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY is_featured DESC, created_at DESC`,
      Number(row.id)
    ),
  ]);

  res.json({ product, reviews });
});

// POST /api/storefront/coupons/validate
storefrontRouter.post('/coupons/validate', async (req, res) => {
  const schema = z.object({
    code: z.string().min(1).max(40),
    subtotal: z.number().nonnegative(),
    phone: z.string().optional().default(''),
    productIds: z.array(z.number()).optional().default([]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ valid: false, reason: 'Invalid coupon request' });
    return;
  }

  const fetchedMeta = await Promise.all(
    parsed.data.productIds.map((pid) =>
      db.get<{ productId: number; categoryId: number }>(
        `SELECT id AS "productId", category_id AS "categoryId" FROM products WHERE id = ?`,
        pid
      )
    )
  );
  const itemsMeta = fetchedMeta
    .filter((x): x is { productId: number; categoryId: number } => Boolean(x))
    .map((x) => ({ productId: Number(x.productId), categoryId: Number(x.categoryId) }));

  const result = await evaluateCoupon(parsed.data.code, parsed.data.subtotal, parsed.data.phone, itemsMeta);
  res.json(result);
});

// POST /api/storefront/orders
storefrontRouter.post('/orders', async (req, res) => {
  const schema = z.object({
    fullName: z.string().min(2).max(120),
    phone: z.string().min(7).max(30),
    email: z.string().max(160).optional().default(''),
    district: z.string().min(2).max(80),
    area: z.string().min(2).max(80),
    address: z.string().min(4).max(300),
    instructions: z.string().max(400).optional().default(''),
    deliveryZoneCode: z.string().min(1),
    paymentMethodCode: z.string().min(1),
    paymentReference: z.string().max(120).optional().default(''),
    couponCode: z.string().max(40).optional().default(''),
    items: z
      .array(
        z.object({
          productId: z.coerce.number().int().positive(),
          quantity: z.number().int().min(1).max(100),
          selectedColor: z.string().max(80).optional().default(''),
          selectedSize: z.string().max(80).optional().default(''),
          customNote: z.string().max(240).optional().default(''),
        })
      )
      .min(1),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide valid delivery and order item details.' });
    return;
  }

  const data = parsed.data;

  try {
    const result = await withTransaction(async () => {
      // 1. Validate shipping & payment
      const zone = await db.get<Record<string, unknown>>(
        `SELECT * FROM shipping_zones WHERE code = ? AND is_active = 1`,
        data.deliveryZoneCode
      );
      if (!zone) throw new Error('Selected delivery zone is unavailable.');

      const paymentMethod = await db.get<Record<string, unknown>>(
        `SELECT * FROM payment_methods WHERE code = ? AND is_enabled = 1`,
        data.paymentMethodCode
      );
      if (!paymentMethod) throw new Error('Selected payment method is not enabled.');

      if (Boolean(paymentMethod.requires_reference) && !data.paymentReference.trim()) {
        throw new Error('Transaction / payment reference is required for the selected payment method.');
      }

      // 2. Verify products, compute authoritative prices & reserve stock where ready_stock
      let subtotal = 0;
      const resolvedItems: Array<{
        productId: number;
        categoryId: number;
        nameSnapshot: string;
        skuSnapshot: string;
        imageSnapshot: string;
        color: string;
        size: string;
        customNote: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
        availabilityStatus: string;
      }> = [];

      for (const item of data.items) {
        const prod = await db.get<Record<string, unknown>>(
          `SELECT * FROM products WHERE id = ? AND is_active = 1`,
          item.productId
        );
        if (!prod) throw new Error(`Product ID ${item.productId} is no longer available.`);

        if (String(prod.availability_status) === 'ready_stock') {
          const inv = await db.get<{ available_qty: number }>(
            `SELECT available_qty FROM inventory WHERE product_id = ?`,
            item.productId
          );
          const avail = inv ? Number(inv.available_qty) : Number(prod.stock_quantity);
          if (avail < item.quantity) {
            throw new Error(`Insufficient ready stock for "${prod.name_en}". Available: ${avail}`);
          }
        }

        const unitPrice =
          prod.sale_price !== null && prod.sale_price !== undefined ? Number(prod.sale_price) : Number(prod.price);
        const lineTotal = unitPrice * item.quantity;
        subtotal += lineTotal;

        const imgRow = await db.get<{ image_url: string }>(
          `SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_main DESC, sort_order ASC LIMIT 1`,
          item.productId
        );

        resolvedItems.push({
          productId: item.productId,
          categoryId: Number(prod.category_id),
          nameSnapshot: String(prod.name_en),
          skuSnapshot: String(prod.sku),
          imageSnapshot: imgRow?.image_url || '',
          color: item.selectedColor,
          size: item.selectedSize,
          customNote: item.customNote,
          unitPrice,
          quantity: item.quantity,
          lineTotal,
          availabilityStatus: String(prod.availability_status),
        });
      }

      // 3. Delivery & Coupon calculation
      let deliveryCharge = Number(zone.charge);
      if (zone.free_threshold !== null && zone.free_threshold !== undefined && subtotal >= Number(zone.free_threshold)) {
        deliveryCharge = 0;
      }

      let discountAmount = 0;
      let appliedCouponId: number | undefined;
      let appliedCouponCode: string | null = null;

      if (data.couponCode.trim()) {
        const check = await evaluateCoupon(
          data.couponCode,
          subtotal,
          data.phone,
          resolvedItems.map((i) => ({ productId: i.productId, categoryId: i.categoryId }))
        );
        if (!check.valid) {
          throw new Error(check.reason || 'Invalid coupon');
        }
        discountAmount = check.discountAmount;
        if (check.freeDelivery) deliveryCharge = 0;
        appliedCouponId = check.couponId;
        appliedCouponCode = data.couponCode.trim().toUpperCase();
      }

      const totalAmount = Math.max(0, subtotal + deliveryCharge - discountAmount);

      // 4. Upsert customer & address
      let customer = await db.get<{ id: number }>(`SELECT id FROM customers WHERE phone = ?`, data.phone);

      if (!customer) {
        const customerId = await db.insertId(
          `INSERT INTO customers (full_name, phone, email) VALUES (?, ?, ?)`,
          data.fullName,
          data.phone,
          data.email
        );
        customer = { id: customerId };
      } else {
        await db.run(
          `UPDATE customers SET full_name = ?, email = COALESCE(NULLIF(?, ''), email), updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          data.fullName,
          data.email,
          customer.id
        );
      }

      await db.run(
        `INSERT INTO customer_addresses (customer_id, district, area, address_line, is_default) VALUES (?, ?, ?, ?, 1)`,
        customer.id,
        data.district,
        data.area,
        data.address
      );

      // 5. Generate Order Number
      const generalRow = await db.get<{ value_json: string }>(
        `SELECT value_json FROM business_settings WHERE key = 'general'`
      );
      const prefix = parseJsonSafe<{ orderIdPrefix?: string }>(generalRow?.value_json, {}).orderIdPrefix || 'CT-';
      const countRow = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders`);
      const orderNumber = `${prefix}${String(1001 + Number(countRow?.c ?? 0)).padStart(4, '0')}`;

      const paymentStatus = data.paymentReference.trim() ? 'pending_verification' : 'unpaid';

      const orderId = await db.insertId(
        `INSERT INTO orders
         (order_number, customer_id, customer_name, customer_phone, customer_email, district, area, delivery_address,
          customer_notes, subtotal, delivery_charge, discount_amount, coupon_code, total_amount,
          payment_method_code, payment_status, order_status, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', 'storefront')`,
        orderNumber,
        customer.id,
        data.fullName,
        data.phone,
        data.email,
        data.district,
        data.area,
        data.address,
        data.instructions,
        subtotal,
        deliveryCharge,
        discountAmount,
        appliedCouponCode,
        totalAmount,
        data.paymentMethodCode,
        paymentStatus
      );

      // 6. Insert Immutable Order Item Snapshots & Reserve Ready Stock
      for (const item of resolvedItems) {
        await db.run(
          `INSERT INTO order_items
           (order_id, product_id, product_name_snapshot, sku_snapshot, image_snapshot, color_snapshot, size_snapshot, custom_note, unit_price, quantity, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          orderId,
          item.productId,
          item.nameSnapshot,
          item.skuSnapshot,
          item.imageSnapshot,
          item.color,
          item.size,
          item.customNote,
          item.unitPrice,
          item.quantity,
          item.lineTotal
        );

        if (item.availabilityStatus === 'ready_stock') {
          const inv = await db.get<{ available_qty: number }>(
            `SELECT available_qty FROM inventory WHERE product_id = ?`,
            item.productId
          );
          const prevQty = inv ? Number(inv.available_qty) : 0;
          const newQty = Math.max(0, prevQty - item.quantity);

          await db.run(
            `UPDATE inventory SET available_qty = ?, reserved_qty = reserved_qty + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?`,
            newQty,
            item.quantity,
            item.productId
          );
          await db.run(
            `UPDATE products SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            newQty,
            item.productId
          );
          await db.run(
            `INSERT INTO inventory_movements (product_id, change_type, quantity_delta, previous_qty, new_qty, reason, reference_type, reference_id)
             VALUES (?, 'order_reserve', ?, ?, ?, ?, 'order', ?)`,
            item.productId,
            -item.quantity,
            prevQty,
            newQty,
            `Reserved for order ${orderNumber}`,
            orderNumber
          );
        }
      }

      // 7. History, Payment record, Shipment placeholder, Coupon usage, Notification
      await db.run(
        `INSERT INTO order_status_history (order_id, previous_status, new_status, note, updated_by_name)
         VALUES (?, '', 'new', 'Order placed from storefront checkout', 'Customer')`,
        orderId
      );

      await db.run(
        `INSERT INTO payments (order_id, payment_method_code, amount, transaction_id, status)
         VALUES (?, ?, ?, ?, ?)`,
        orderId,
        data.paymentMethodCode,
        totalAmount,
        data.paymentReference.trim(),
        paymentStatus
      );

      await db.run(
        `INSERT INTO shipments (order_id, shipment_status, shipping_charge) VALUES (?, 'pending', ?)`,
        orderId,
        deliveryCharge
      );

      if (appliedCouponId) {
        await db.run(`UPDATE coupons SET used_count = used_count + 1 WHERE id = ?`, appliedCouponId);
        await db.run(
          `INSERT INTO coupon_usage (coupon_id, order_id, customer_phone, discount_applied) VALUES (?, ?, ?, ?)`,
          appliedCouponId,
          orderId,
          data.phone,
          discountAmount
        );
      }

      await createAdminNotification({
        type: 'new_order',
        title: `New Order ${orderNumber}`,
        message: `${data.fullName} placed an order for ৳${totalAmount}.`,
        linkUrl: `/admin/orders/${orderId}`,
      });

      return { orderId, orderNumber, subtotal, deliveryCharge, discountAmount, totalAmount };
    });

    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to place order' });
  }
});

// POST /api/storefront/custom-orders
storefrontRouter.post('/custom-orders', imageUpload.single('referenceImage'), async (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(120),
    phone: z.string().min(7).max(30),
    email: z.string().max(160).optional().default(''),
    category: z.string().min(1).max(80),
    preferredProduct: z.string().min(2).max(180),
    colorPreference: z.string().max(120).optional().default(''),
    sizePreference: z.string().max(120).optional().default(''),
    budgetRange: z.string().max(80).optional().default(''),
    quantity: z.coerce.number().int().min(1).max(500).default(1),
    details: z.string().max(1500).optional().default(''),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please fill in all required custom order fields.' });
    return;
  }

  const d = parsed.data;
  const imageUrl = req.file ? await persistUploadedFile(req.file, 'custom-orders') : '';

  const created = await withTransaction(async () => {
    let customer = await db.get<{ id: number }>(`SELECT id FROM customers WHERE phone = ?`, d.phone);

    if (!customer) {
      const custId = await db.insertId(
        `INSERT INTO customers (full_name, phone, email) VALUES (?, ?, ?)`,
        d.name,
        d.phone,
        d.email
      );
      customer = { id: custId };
    }

    const cntRow = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM custom_order_requests`);
    const requestNumber = `CR-${String(1001 + Number(cntRow?.c ?? 0)).padStart(4, '0')}`;

    const reqId = await db.insertId(
      `INSERT INTO custom_order_requests
       (request_number, customer_id, customer_name, customer_phone, customer_email, category_slug,
        preferred_product, preferred_color, preferred_size, quantity, budget_range, reference_image_url, special_instructions, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`,
      requestNumber,
      customer.id,
      d.name,
      d.phone,
      d.email,
      d.category,
      d.preferredProduct,
      d.colorPreference,
      d.sizePreference,
      d.quantity,
      d.budgetRange,
      imageUrl,
      d.details
    );

    await createAdminNotification({
      type: 'custom_order',
      title: `New Custom Request ${requestNumber}`,
      message: `${d.name} requested: ${d.preferredProduct}`,
      linkUrl: `/admin/custom-orders`,
    });

    return { id: reqId, requestNumber, referenceImageUrl: imageUrl };
  });

  res.status(201).json(created);
});

// POST /api/storefront/reviews
storefrontRouter.post('/reviews', async (req, res) => {
  const schema = z.object({
    productId: z.coerce.number().int().positive().optional(),
    customerName: z.string().min(2).max(100),
    rating: z.coerce.number().int().min(1).max(5),
    reviewText: z.string().min(5).max(1000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete your name, rating (1-5), and review text.' });
    return;
  }

  await db.run(
    `INSERT INTO reviews (product_id, customer_name, rating, review_text, status)
     VALUES (?, ?, ?, ?, 'pending')`,
    parsed.data.productId ?? null,
    parsed.data.customerName,
    parsed.data.rating,
    parsed.data.reviewText
  );

  await createAdminNotification({
    type: 'new_review',
    title: 'New Review Pending Moderation',
    message: `${parsed.data.customerName} submitted a ${parsed.data.rating}-star review.`,
    linkUrl: '/admin/reviews',
  });

  res.status(201).json({ message: 'Thank you! Your review has been submitted for moderation.' });
});

// POST /api/storefront/newsletter
storefrontRouter.post('/newsletter', async (req, res) => {
  const schema = z.object({
    email: z.string().email().max(160),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  await db.run(
    `INSERT INTO newsletter_subscribers (email, status, consent_given)
     VALUES (?, 'active', 1)
     ON CONFLICT(email) DO UPDATE SET status = 'active', consent_given = 1, updated_at = CURRENT_TIMESTAMP`,
    parsed.data.email.toLowerCase().trim()
  );

  res.status(201).json({ message: 'You have been subscribed to Croch3t Things updates!' });
});

// POST /api/storefront/contact
storefrontRouter.post('/contact', async (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(120),
    contactInfo: z.string().min(3).max(160),
    message: z.string().min(5).max(1500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please fill in all contact fields.' });
    return;
  }

  await db.run(
    `INSERT INTO contact_messages (name, contact_info, message) VALUES (?, ?, ?)`,
    parsed.data.name,
    parsed.data.contactInfo,
    parsed.data.message
  );

  await createAdminNotification({
    type: 'contact_message',
    title: 'New Contact Message',
    message: `Message from ${parsed.data.name}`,
    linkUrl: '/admin',
  });

  res.status(201).json({ message: 'Your message has been received.' });
});
