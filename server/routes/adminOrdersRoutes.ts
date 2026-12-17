import express from 'express';
import { z } from 'zod';
import { db, withTransaction } from '../db/database.js';
import { requireAdminAuth, requirePermission } from '../middleware/auth.js';
import { logAdminActivity } from '../utils/audit.js';

export const adminOrdersRouter = express.Router();
adminOrdersRouter.use(requireAdminAuth);

// ========================
// ORDERS MANAGEMENT
// ========================
adminOrdersRouter.get('/orders', requirePermission('orders.view'), async (req, res) => {
  const status = String(req.query.status || 'all');
  const paymentStatus = String(req.query.paymentStatus || 'all');
  const q = String(req.query.q || '').trim().toLowerCase();

  const aggExpr = db.isPostgres
    ? `STRING_AGG(oi.product_name_snapshot, ', ')`
    : `GROUP_CONCAT(oi.product_name_snapshot, ', ')`;

  let rows = await db.all<Record<string, unknown>>(
    `SELECT o.*,
            (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS total_items,
            (SELECT ${aggExpr} FROM order_items oi WHERE oi.order_id = o.id) AS product_summary
     FROM orders o
     ORDER BY o.id DESC`
  );

  if (status !== 'all') rows = rows.filter((r) => r.order_status === status);
  if (paymentStatus !== 'all') rows = rows.filter((r) => r.payment_status === paymentStatus);
  if (q) {
    rows = rows.filter(
      (r) =>
        String(r.order_number).toLowerCase().includes(q) ||
        String(r.customer_name).toLowerCase().includes(q) ||
        String(r.customer_phone).toLowerCase().includes(q)
    );
  }

  res.json({ orders: rows });
});

adminOrdersRouter.get('/orders/:id', requirePermission('orders.view'), async (req, res) => {
  const id = Number(req.params.id);
  const order = await db.get(`SELECT * FROM orders WHERE id = ?`, id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const [items, history, payments, refunds, shipment, businessSettings] = await Promise.all([
    db.all(`SELECT * FROM order_items WHERE order_id = ?`, id),
    db.all(`SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id DESC`, id),
    db.all(`SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC`, id),
    db.all(`SELECT * FROM refunds WHERE order_id = ? ORDER BY id DESC`, id),
    db.get(`SELECT * FROM shipments WHERE order_id = ?`, id),
    db.all(`SELECT key, value_json FROM business_settings WHERE key IN ('general', 'contact')`),
  ]);

  res.json({ order, items, history, payments, refunds, shipment, businessSettings });
});

adminOrdersRouter.patch('/orders/:id/status', requirePermission('orders.update_status'), async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    orderStatus: z.enum([
      'new',
      'pending',
      'confirmed',
      'processing',
      'ready_to_ship',
      'shipped',
      'delivered',
      'cancelled',
      'returned',
      'refunded',
    ]),
    note: z.string().max(400).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order status' });
    return;
  }

  const existing = await db.get<Record<string, unknown>>(`SELECT * FROM orders WHERE id = ?`, id);
  if (!existing) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const nextStatus = parsed.data.orderStatus;
  if (nextStatus === 'cancelled' && req.admin!.roleSlug !== 'super_admin' && !req.admin!.permissions.includes('orders.cancel')) {
    res.status(403).json({ error: 'Forbidden: orders.cancel permission required' });
    return;
  }

  const prevStatus = String(existing.order_status);

  await withTransaction(async () => {
    await db.run(`UPDATE orders SET order_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, nextStatus, id);

    await db.run(
      `INSERT INTO order_status_history (order_id, previous_status, new_status, note, updated_by_admin_id, updated_by_name)
       VALUES (?, ?, ?, ?, ?, ?)`,
      id,
      prevStatus,
      nextStatus,
      parsed.data.note,
      req.admin!.id,
      req.admin!.fullName
    );

    // Release reserved stock when cancelling an uncancelled order
    if (nextStatus === 'cancelled' && prevStatus !== 'cancelled') {
      const orderItems = await db.all<{ product_id: number | null; quantity: number }>(
        `SELECT product_id, quantity FROM order_items WHERE order_id = ?`,
        id
      );
      for (const item of orderItems) {
        if (!item.product_id) continue;
        const inv = await db.get<{ available_qty: number; reserved_qty: number }>(
          `SELECT available_qty, reserved_qty FROM inventory WHERE product_id = ?`,
          item.product_id
        );
        if (inv && Number(inv.reserved_qty) > 0) {
          const releaseQty = Math.min(Number(inv.reserved_qty), Number(item.quantity));
          const newAvail = Number(inv.available_qty) + releaseQty;
          await db.run(
            `UPDATE inventory SET available_qty = ?, reserved_qty = reserved_qty - ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?`,
            newAvail,
            releaseQty,
            item.product_id
          );
          await db.run(
            `UPDATE products SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            newAvail,
            item.product_id
          );
          await db.run(
            `INSERT INTO inventory_movements (product_id, change_type, quantity_delta, previous_qty, new_qty, reason, reference_type, reference_id, admin_user_id)
             VALUES (?, 'order_cancel_release', ?, ?, ?, ?, 'order', ?, ?)`,
            item.product_id,
            releaseQty,
            inv.available_qty,
            newAvail,
            `Released reserved stock on cancellation of ${existing.order_number}`,
            String(existing.order_number),
            req.admin!.id
          );
        }
      }
    }

    // Release reserved count on delivery (already deducted from available)
    if (nextStatus === 'delivered' && prevStatus !== 'delivered') {
      const orderItems = await db.all<{ product_id: number | null; quantity: number }>(
        `SELECT product_id, quantity FROM order_items WHERE order_id = ?`,
        id
      );
      for (const item of orderItems) {
        if (!item.product_id) continue;
        await db.run(
          `UPDATE inventory SET reserved_qty = CASE WHEN reserved_qty > ? THEN reserved_qty - ? ELSE 0 END, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?`,
          item.quantity,
          item.quantity,
          item.product_id
        );
      }
    }

    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'order_status_updated',
      module: 'Orders',
      recordId: id,
      previousValue: { orderStatus: prevStatus },
      updatedValue: { orderStatus: nextStatus, note: parsed.data.note },
      req,
    });
  });

  res.json({ ok: true });
});

adminOrdersRouter.patch('/orders/:id/notes', requirePermission('orders.update_status'), async (req, res) => {
  const id = Number(req.params.id);
  const internalNotes = String(req.body?.internalNotes || '').slice(0, 2000);
  await db.run(`UPDATE orders SET internal_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, internalNotes, id);
  res.json({ ok: true });
});

adminOrdersRouter.patch('/orders/:id/shipment', requirePermission('shipping.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    courierName: z.string().max(120).optional().default(''),
    trackingNumber: z.string().max(120).optional().default(''),
    shipmentStatus: z.enum(['pending', 'packed', 'in_transit', 'delivered', 'returned']),
    deliveryNotes: z.string().max(400).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid shipment data' });
    return;
  }
  const d = parsed.data;
  await db.run(
    `UPDATE shipments SET
       courier_name = ?, tracking_number = ?, shipment_status = ?, delivery_notes = ?,
       shipped_at = CASE WHEN ? = 'in_transit' AND shipped_at IS NULL THEN CURRENT_TIMESTAMP ELSE shipped_at END,
       delivered_at = CASE WHEN ? = 'delivered' AND delivered_at IS NULL THEN CURRENT_TIMESTAMP ELSE delivered_at END,
       updated_at = CURRENT_TIMESTAMP
     WHERE order_id = ?`,
    d.courierName,
    d.trackingNumber,
    d.shipmentStatus,
    d.deliveryNotes,
    d.shipmentStatus,
    d.shipmentStatus,
    id
  );

  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'shipment_updated',
    module: 'Shipping',
    recordId: id,
    updatedValue: d,
    req,
  });
  res.json({ ok: true });
});

// ========================
// CUSTOM ORDERS MANAGEMENT
// ========================
adminOrdersRouter.get('/custom-orders', requirePermission('custom_orders.view'), async (_req, res) => {
  const [requests, allQuotes] = await Promise.all([
    db.all<Record<string, unknown>>(`SELECT * FROM custom_order_requests ORDER BY id DESC`),
    db.all<Record<string, unknown>>(`SELECT * FROM custom_order_quotes ORDER BY id DESC`),
  ]);

  const quotesByReq = new Map<number, Record<string, unknown>[]>();
  for (const q of allQuotes) {
    const rid = Number(q.custom_request_id);
    const list = quotesByReq.get(rid) || [];
    list.push(q);
    quotesByReq.set(rid, list);
  }

  const enriched = requests.map((r) => ({
    ...r,
    quotes: quotesByReq.get(Number(r.id)) || [],
  }));
  res.json({ requests: enriched });
});

adminOrdersRouter.patch('/custom-orders/:id/status', requirePermission('custom_orders.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum([
      'new',
      'under_review',
      'price_quoted',
      'awaiting_approval',
      'approved',
      'in_production',
      'ready',
      'completed',
      'rejected',
      'cancelled',
      'on_hold',
    ]),
    internalNotes: z.string().max(1500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid custom order status' });
    return;
  }

  await db.run(
    `UPDATE custom_order_requests
     SET status = ?, internal_notes = COALESCE(?, internal_notes), updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    parsed.data.status,
    parsed.data.internalNotes ?? null,
    id
  );

  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'custom_order_status_updated',
    module: 'Custom Orders',
    recordId: id,
    updatedValue: parsed.data,
    req,
  });
  res.json({ ok: true });
});

adminOrdersRouter.post('/custom-orders/:id/quote', requirePermission('custom_orders.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    agreedSpecifications: z.string().min(2).max(1000),
    quotedPrice: z.coerce.number().positive(),
    deliveryCharge: z.coerce.number().nonnegative().default(0),
    quantity: z.coerce.number().int().min(1).default(1),
    estimatedProductionDays: z.string().max(80).optional().default(''),
    estimatedCompletionDate: z.string().max(40).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quotation fields' });
    return;
  }

  const d = parsed.data;
  await withTransaction(async () => {
    await db.run(
      `INSERT INTO custom_order_quotes
       (custom_request_id, agreed_specifications, quoted_price, delivery_charge, quantity, estimated_completion_date, estimated_production_days, created_by_admin_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      d.agreedSpecifications,
      d.quotedPrice,
      d.deliveryCharge,
      d.quantity,
      d.estimatedCompletionDate,
      d.estimatedProductionDays,
      req.admin!.id
    );
    // Do NOT treat a quotation automatically as approved! Set to awaiting_approval.
    await db.run(
      `UPDATE custom_order_requests SET status = 'awaiting_approval', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      id
    );
    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'custom_quote_created',
      module: 'Custom Orders',
      recordId: id,
      updatedValue: d,
      req,
    });
  });
  res.status(201).json({ ok: true });
});

adminOrdersRouter.post('/custom-orders/:id/approve-quote', requirePermission('custom_orders.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const quoteId = Number(req.body?.quoteId);
  if (!quoteId) {
    res.status(400).json({ error: 'quoteId is required' });
    return;
  }
  await withTransaction(async () => {
    await db.run(
      `UPDATE custom_order_quotes SET customer_approved = 1, approved_at = CURRENT_TIMESTAMP WHERE id = ? AND custom_request_id = ?`,
      quoteId,
      id
    );
    await db.run(`UPDATE custom_order_requests SET status = 'approved', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, id);
  });
  res.json({ ok: true });
});

adminOrdersRouter.post('/custom-orders/:id/convert-to-order', requirePermission('custom_orders.manage'), async (req, res) => {
  const id = Number(req.params.id);
  const reqRow = await db.get<Record<string, unknown>>(`SELECT * FROM custom_order_requests WHERE id = ?`, id);
  if (!reqRow) {
    res.status(404).json({ error: 'Custom order request not found' });
    return;
  }
  if (reqRow.converted_order_id) {
    res.status(400).json({ error: 'Already converted to an order.' });
    return;
  }
  const quote = await db.get<Record<string, unknown>>(
    `SELECT * FROM custom_order_quotes WHERE custom_request_id = ? AND customer_approved = 1 ORDER BY id DESC LIMIT 1`,
    id
  );
  if (!quote) {
    res.status(400).json({ error: 'Customer approval must be recorded on a quotation before converting to an order.' });
    return;
  }

  const district = String(req.body?.district || 'Chattogram');
  const area = String(req.body?.area || 'To be confirmed');
  const address = String(req.body?.address || 'Confirmed via customer chat');

  const created = await withTransaction(async () => {
    const cntRow = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM orders`);
    const orderNumber = `CT-${String(1001 + Number(cntRow?.c ?? 0)).padStart(4, '0')}`;
    const subtotal = Number(quote.quoted_price);
    const deliveryCharge = Number(quote.delivery_charge || 0);
    const totalAmount = subtotal + deliveryCharge;

    const orderId = await db.insertId(
      `INSERT INTO orders
       (order_number, customer_id, customer_name, customer_phone, customer_email, district, area, delivery_address,
        customer_notes, subtotal, delivery_charge, discount_amount, total_amount, payment_method_code, payment_status, order_status, source, custom_request_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'confirm-via-message', 'unpaid', 'confirmed', 'custom_conversion', ?)`,
      orderNumber,
      reqRow.customer_id !== null && reqRow.customer_id !== undefined ? Number(reqRow.customer_id) : null,
      String(reqRow.customer_name),
      String(reqRow.customer_phone),
      String(reqRow.customer_email || ''),
      district,
      area,
      address,
      String(quote.agreed_specifications || reqRow.special_instructions || ''),
      subtotal,
      deliveryCharge,
      totalAmount,
      id
    );
    const qty = Math.max(1, Number(quote.quantity || 1));

    await db.run(
      `INSERT INTO order_items (order_id, product_name_snapshot, sku_snapshot, image_snapshot, color_snapshot, size_snapshot, custom_note, unit_price, quantity, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      orderId,
      `Custom: ${reqRow.preferred_product}`,
      String(reqRow.request_number),
      String(reqRow.reference_image_url || ''),
      String(reqRow.preferred_color || ''),
      String(reqRow.preferred_size || ''),
      String(quote.agreed_specifications || ''),
      subtotal / qty,
      qty,
      subtotal
    );

    await db.run(
      `INSERT INTO order_status_history (order_id, previous_status, new_status, note, updated_by_admin_id, updated_by_name)
       VALUES (?, '', 'confirmed', ?, ?, ?)`,
      orderId,
      `Converted from approved custom request ${reqRow.request_number}`,
      req.admin!.id,
      req.admin!.fullName
    );

    await db.run(
      `INSERT INTO payments (order_id, payment_method_code, amount, status) VALUES (?, 'confirm-via-message', ?, 'unpaid')`,
      orderId,
      totalAmount
    );
    await db.run(
      `INSERT INTO shipments (order_id, shipment_status, shipping_charge) VALUES (?, 'pending', ?)`,
      orderId,
      deliveryCharge
    );
    await db.run(
      `UPDATE custom_order_requests SET converted_order_id = ?, status = 'in_production', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      orderId,
      id
    );

    await logAdminActivity({
      adminUserId: req.admin!.id,
      adminEmail: req.admin!.email,
      actionType: 'custom_converted_to_order',
      module: 'Custom Orders',
      recordId: id,
      updatedValue: { orderId, orderNumber },
      req,
    });

    return { orderId, orderNumber };
  });

  res.status(201).json(created);
});

// ========================
// CUSTOMERS MANAGEMENT
// ========================
adminOrdersRouter.get('/customers', requirePermission('customers.view'), async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let rows = await db.all<Record<string, unknown>>(
    `SELECT c.*,
            (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS total_orders,
            (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o WHERE o.customer_id = c.id AND o.order_status NOT IN ('cancelled','returned','refunded')) AS total_spent,
            (SELECT MAX(o.created_at) FROM orders o WHERE o.customer_id = c.id) AS last_order_at
     FROM customers c
     ORDER BY c.id DESC`
  );

  if (q) {
    rows = rows.filter(
      (c) =>
        String(c.full_name).toLowerCase().includes(q) ||
        String(c.phone).toLowerCase().includes(q) ||
        String(c.email).toLowerCase().includes(q)
    );
  }
  res.json({ customers: rows });
});

adminOrdersRouter.get('/customers/:id', requirePermission('customers.view'), async (req, res) => {
  const id = Number(req.params.id);
  const customer = await db.get(`SELECT * FROM customers WHERE id = ?`, id);
  if (!customer) {
    res.status(404).json({ error: 'Customer not found' });
    return;
  }
  const [addresses, orders, customOrders] = await Promise.all([
    db.all(`SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY id DESC`, id),
    db.all(`SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC`, id),
    db.all(`SELECT * FROM custom_order_requests WHERE customer_id = ? ORDER BY id DESC`, id),
  ]);
  res.json({ customer, addresses, orders, customOrders });
});

adminOrdersRouter.patch('/customers/:id', requirePermission('customers.edit'), async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    fullName: z.string().min(2).max(120).optional(),
    email: z.string().max(160).optional(),
    status: z.enum(['active', 'vip', 'blocked']).optional(),
    internalNotes: z.string().max(1500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid customer update' });
    return;
  }
  const d = parsed.data;
  await db.run(
    `UPDATE customers SET
       full_name = COALESCE(?, full_name),
       email = COALESCE(?, email),
       status = COALESCE(?, status),
       internal_notes = COALESCE(?, internal_notes),
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    d.fullName ?? null,
    d.email ?? null,
    d.status ?? null,
    d.internalNotes ?? null,
    id
  );

  await logAdminActivity({
    adminUserId: req.admin!.id,
    adminEmail: req.admin!.email,
    actionType: 'customer_updated',
    module: 'Customers',
    recordId: id,
    updatedValue: d,
    req,
  });
  res.json({ ok: true });
});
