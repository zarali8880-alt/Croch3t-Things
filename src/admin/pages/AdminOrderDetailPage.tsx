import React, { useEffect, useState } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { siteConfig } from '../../config/siteConfig';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';

export const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAdminAuth();

  const [detail, setDetail] = useState<{
    order: Record<string, unknown>;
    items: Array<Record<string, unknown>>;
    history: Array<Record<string, unknown>>;
    payments: Array<Record<string, unknown>>;
    shipment: Record<string, unknown> | null;
  } | null>(null);

  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shipmentStatus, setShipmentStatus] = useState('pending');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await adminFetch<typeof detail>(`/api/admin/orders/${id}`);
    if (res) {
      setDetail(res);
      setNextStatus(String(res.order.order_status));
      setInternalNotes(String(res.order.internal_notes || ''));
      if (res.shipment) {
        setCourierName(String(res.shipment.courier_name || ''));
        setTrackingNumber(String(res.shipment.tracking_number || ''));
        setShipmentStatus(String(res.shipment.shipment_status || 'pending'));
      }
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  if (!detail) {
    return (
      <AdminLayout title="Order Details">
        <p className="text-sm">Loading order...</p>
      </AdminLayout>
    );
  }

  const { order, items, history, payments } = detail;

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await adminFetch(`/api/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ orderStatus: nextStatus, note: statusNote }),
      });
      setStatusNote('');
      setMsg('Order status updated and logged.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to update status');
    }
  };

  const handleSaveNotes = async () => {
    await adminFetch(`/api/admin/orders/${id}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ internalNotes }),
    });
    setMsg('Internal notes saved.');
  };

  const handleSaveShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch(`/api/admin/orders/${id}/shipment`, {
      method: 'PATCH',
      body: JSON.stringify({ courierName, trackingNumber, shipmentStatus }),
    });
    setMsg('Courier tracking details saved.');
    await load();
  };

  const handleVerifyPayment = async (paymentId: number, status: string) => {
    await adminFetch(`/api/admin/payments/${paymentId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setMsg(`Payment marked as ${status}.`);
    await load();
  };

  return (
    <AdminLayout title={`Order ${String(order.order_number)}`}>
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#713B13] hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Orders</span>
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#48270F] text-[#FFFCF8] px-4 py-2 text-xs font-medium cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Invoice</span>
        </button>
      </div>

      {msg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F] print:hidden">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Printable Invoice & Items Snapshot */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-6 space-y-5 boutique-shadow">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAD2BD] pb-4">
              <div className="flex items-center gap-3">
                <img src={siteConfig.brand.logoPath} alt="Croch3t Things" className="h-12 w-auto mix-blend-multiply" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#48270F]">Croch3t Things</h2>
                  <p className="text-xs text-[#713B13]">Chattogram, Bangladesh • Invoice</p>
                </div>
              </div>
              <div className="text-right text-xs space-y-0.5">
                <p className="font-bold text-base text-[#48270F]">{String(order.order_number)}</p>
                <p>Date: {String(order.created_at)}</p>
                <p className="capitalize">Order Status: <strong>{String(order.order_status).replace(/_/g, ' ')}</strong></p>
                <p className="capitalize">Payment: <strong>{String(order.payment_status).replace(/_/g, ' ')}</strong></p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <h3 className="font-semibold uppercase text-[#713B13] mb-1">Customer & Delivery</h3>
                <p className="font-semibold text-sm text-[#48270F]">{String(order.customer_name)}</p>
                <p>{String(order.customer_phone)}</p>
                {Boolean(order.customer_email) && <p>{String(order.customer_email)}</p>}
                <p className="mt-1">
                  {String(order.delivery_address)}, {String(order.area)}, {String(order.district)}
                </p>
              </div>
              <div>
                <h3 className="font-semibold uppercase text-[#713B13] mb-1">Order Notes & Source</h3>
                <p>Source: {String(order.source)}</p>
                <p>Method: {String(order.payment_method_code)}</p>
                {Boolean(order.customer_notes) && (
                  <p className="mt-1 text-[#48270F]">Note: {String(order.customer_notes)}</p>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-t border-[#EAD2BD]">
                <thead className="bg-[#F8EDE3]">
                  <tr>
                    <th className="p-2.5">Product (Snapshot)</th>
                    <th className="p-2.5">SKU</th>
                    <th className="p-2.5">Unit Price</th>
                    <th className="p-2.5">Qty</th>
                    <th className="p-2.5 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAD2BD]">
                  {items.map((item) => (
                    <tr key={String(item.id)}>
                      <td className="p-2.5">
                        <p className="font-semibold text-[#48270F]">{String(item.product_name_snapshot)}</p>
                        <p className="text-[11px] text-[#493426]/75">
                          {[item.color_snapshot, item.size_snapshot, item.custom_note].filter(Boolean).join(' • ')}
                        </p>
                      </td>
                      <td className="p-2.5 font-mono text-xs">{String(item.sku_snapshot)}</td>
                      <td className="p-2.5">{formatBDT(Number(item.unit_price))}</td>
                      <td className="p-2.5">{String(item.quantity)}</td>
                      <td className="p-2.5 text-right font-semibold">{formatBDT(Number(item.line_total))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#EAD2BD] pt-3 flex flex-col items-end space-y-1 text-xs sm:text-sm">
              <p>Subtotal: <strong>{formatBDT(Number(order.subtotal))}</strong></p>
              <p>Delivery Charge: <strong>{formatBDT(Number(order.delivery_charge))}</strong></p>
              {Number(order.discount_amount) > 0 && (
                <p className="text-emerald-800">
                  Discount ({String(order.coupon_code || '')}): <strong>-{formatBDT(Number(order.discount_amount))}</strong>
                </p>
              )}
              <p className="text-base font-bold text-[#48270F] pt-1">
                Total Amount: {formatBDT(Number(order.total_amount))}
              </p>
            </div>
          </div>

          {/* Status History */}
          <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3 print:hidden">
            <h3 className="font-display text-xl font-semibold text-[#48270F]">Order Status History</h3>
            <div className="space-y-2">
              {history.map((h) => (
                <div key={String(h.id)} className="rounded-xl bg-[#F8EDE3]/60 px-3.5 py-2 text-xs flex justify-between">
                  <div>
                    <span className="font-semibold capitalize text-[#48270F]">
                      {h.previous_status ? `${String(h.previous_status)} → ` : ''}
                      {String(h.new_status).replace(/_/g, ' ')}
                    </span>
                    {Boolean(h.note) && <p className="text-[#493426]/80 mt-0.5">{String(h.note)}</p>}
                  </div>
                  <div className="text-right text-[11px] text-[#493426]/70">
                    <p>{String(h.updated_by_name)}</p>
                    <p>{String(h.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Management Sidebar */}
        <div className="lg:col-span-4 space-y-5 print:hidden">
          {hasPermission('orders.update_status') && (
            <form onSubmit={handleStatusUpdate} className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
              <h3 className="font-display text-xl font-semibold text-[#48270F]">Update Order Status</h3>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm"
              >
                {['new', 'pending', 'confirmed', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'cancelled', 'returned', 'refunded'].map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                placeholder="Optional note..."
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs"
              />
              <button type="submit" className="w-full rounded-full bg-[#713B13] hover:bg-[#48270F] text-[#FFFCF8] py-2 text-xs font-medium cursor-pointer">
                Update Status
              </button>
            </form>
          )}

          {hasPermission('shipping.manage') && (
            <form onSubmit={handleSaveShipment} className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
              <h3 className="font-display text-xl font-semibold text-[#48270F]">Courier & Tracking</h3>
              <input
                placeholder="Courier name (e.g. Steadfast / Pathao)"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs"
              />
              <input
                placeholder="Tracking number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs"
              />
              <select
                value={shipmentStatus}
                onChange={(e) => setShipmentStatus(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs"
              >
                <option value="pending">Pending</option>
                <option value="packed">Packed</option>
                <option value="in_transit">In Transit</option>
                <option value="delivered">Delivered</option>
                <option value="returned">Returned</option>
              </select>
              <button type="submit" className="w-full rounded-full bg-[#48270F] text-[#FFFCF8] py-2 text-xs font-medium cursor-pointer">
                Save Shipment
              </button>
            </form>
          )}

          {hasPermission('payments.verify') && payments.length > 0 && (
            <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3">
              <h3 className="font-display text-xl font-semibold text-[#48270F]">Payment Verification</h3>
              {payments.map((p) => (
                <div key={String(p.id)} className="rounded-xl bg-[#F8EDE3]/60 p-3 text-xs space-y-2">
                  <p>Method: <strong>{String(p.payment_method_code)}</strong></p>
                  <p>Amount: <strong>{formatBDT(Number(p.amount))}</strong></p>
                  {Boolean(p.transaction_id) && <p>TrxID: <code>{String(p.transaction_id)}</code></p>}
                  <p>Status: <strong className="capitalize">{String(p.status).replace(/_/g, ' ')}</strong></p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleVerifyPayment(Number(p.id), 'paid')}
                      className="flex-1 rounded-lg bg-emerald-700 text-white py-1.5 text-[11px] cursor-pointer"
                    >
                      Mark Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleVerifyPayment(Number(p.id), 'failed')}
                      className="flex-1 rounded-lg bg-red-700 text-white py-1.5 text-[11px] cursor-pointer"
                    >
                      Mark Failed
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {hasPermission('orders.update_status') && (
            <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-2.5">
              <h3 className="font-display text-xl font-semibold text-[#48270F]">Internal Notes</h3>
              <textarea
                rows={3}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => void handleSaveNotes()}
                className="rounded-full border border-[#713B13] text-[#713B13] px-4 py-1.5 text-xs font-medium cursor-pointer"
              >
                Save Notes
              </button>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
