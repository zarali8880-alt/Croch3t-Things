import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';

export const AdminCustomOrdersPage: React.FC = () => {
  const { hasPermission } = useAdminAuth();
  const [requests, setRequests] = useState<Array<Record<string, unknown>>>([]);
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);

  const [specs, setSpecs] = useState('');
  const [quotedPrice, setQuotedPrice] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('70');
  const [qty, setQty] = useState('1');
  const [estDays, setEstDays] = useState('4-5 days');
  const [estDate, setEstDate] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await adminFetch<{ requests: Array<Record<string, unknown>> }>('/api/admin/custom-orders');
    setRequests(res.requests);
    if (selected) {
      const updated = res.requests.find((r) => r.id === selected.id);
      if (updated) setSelected(updated);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const canManage = hasPermission('custom_orders.manage');

  const updateStatus = async (id: number, status: string) => {
    await adminFetch(`/api/admin/custom-orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setMsg(`Status updated to ${status.replace(/_/g, ' ')}.`);
    await load();
  };

  const createQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await adminFetch(`/api/admin/custom-orders/${selected.id}/quote`, {
      method: 'POST',
      body: JSON.stringify({
        agreedSpecifications: specs,
        quotedPrice: Number(quotedPrice),
        deliveryCharge: Number(deliveryCharge || 0),
        quantity: Number(qty || 1),
        estimatedProductionDays: estDays,
        estimatedCompletionDate: estDate,
      }),
    });
    setMsg('Quotation recorded (awaiting customer approval).');
    await load();
  };

  const approveQuote = async (reqId: number, quoteId: number) => {
    await adminFetch(`/api/admin/custom-orders/${reqId}/approve-quote`, {
      method: 'POST',
      body: JSON.stringify({ quoteId }),
    });
    setMsg('Customer approval recorded! Ready to convert to order.');
    await load();
  };

  const convertToOrder = async (reqId: number) => {
    const res = await adminFetch<{ orderId: number; orderNumber: string }>(
      `/api/admin/custom-orders/${reqId}/convert-to-order`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    setMsg(`Converted into Order ${res.orderNumber}!`);
    await load();
  };

  return (
    <AdminLayout title="Custom Orders">
      {msg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-hidden boutique-shadow">
          <div className="p-4 border-b border-[#E2CBB6] font-display text-xl font-semibold text-[#48270F]">
            Custom Requests ({requests.length})
          </div>
          <div className="divide-y divide-[#EAD2BD] max-h-[650px] overflow-y-auto">
            {requests.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#493426]/70">
                No custom order requests yet.
              </p>
            ) : (
              requests.map((r) => (
                <button
                  key={String(r.id)}
                  type="button"
                  onClick={() => {
                    setSelected(r);
                    setSpecs(`${String(r.preferred_product)} (${String(r.preferred_color || 'Custom')})`);
                    setQty(String(r.quantity || 1));
                  }}
                  className={`w-full text-left p-4 hover:bg-[#F8EDE3]/60 cursor-pointer flex items-center justify-between gap-3 ${
                    selected?.id === r.id ? 'bg-[#F8EDE3]' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#48270F] truncate">
                      {String(r.request_number)} — {String(r.preferred_product)}
                    </p>
                    <p className="text-xs text-[#493426]/75">
                      {String(r.customer_name)} • {String(r.customer_phone)}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAD2BD]/70 text-[#48270F] text-[10px] font-medium capitalize shrink-0">
                    {String(r.status).replace(/_/g, ' ')}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          {!selected ? (
            <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-10 text-center text-sm text-[#493426]/75">
              Select a custom order request to review details, reference photo, and prepare a quote.
            </div>
          ) : (
            <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-6 space-y-5 boutique-shadow">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#48270F]">
                    {String(selected.request_number)}: {String(selected.preferred_product)}
                  </h2>
                  <p className="text-xs text-[#713B13] mt-0.5">
                    {String(selected.customer_name)} • {String(selected.customer_phone)}
                  </p>
                </div>
                {canManage && (
                  <select
                    value={String(selected.status)}
                    onChange={(e) => void updateStatus(Number(selected.id), e.target.value)}
                    className="rounded-lg bg-[#F8EDE3] border border-[#DFC2A9] px-2.5 py-1.5 text-xs"
                  >
                    {['new', 'under_review', 'price_quoted', 'awaiting_approval', 'approved', 'in_production', 'ready', 'completed', 'on_hold', 'rejected', 'cancelled'].map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8EDE3]/60 rounded-xl p-3.5">
                <p><strong>Category:</strong> {String(selected.category_slug)}</p>
                <p><strong>Quantity:</strong> {String(selected.quantity)}</p>
                <p><strong>Colors:</strong> {String(selected.preferred_color || 'Not specified')}</p>
                <p><strong>Size:</strong> {String(selected.preferred_size || 'Not specified')}</p>
                <p><strong>Budget:</strong> {String(selected.budget_range || 'Open')}</p>
                <p><strong>Submitted:</strong> {String(selected.created_at).slice(0, 10)}</p>
              </div>

              {Boolean(selected.special_instructions) && (
                <p className="text-xs text-[#493426] bg-[#F8EDE3]/40 p-3 rounded-xl">
                  <strong>Instructions:</strong> {String(selected.special_instructions)}
                </p>
              )}

              {Boolean(selected.reference_image_url) && (
                <div>
                  <p className="text-xs font-semibold text-[#48270F] mb-1.5">Customer Reference Image</p>
                  <img
                    src={String(selected.reference_image_url)}
                    alt="Customer reference"
                    className="w-40 h-40 rounded-xl object-cover border border-[#DFC2A9]"
                  />
                </div>
              )}

              {/* Existing Quotes */}
              {Array.isArray(selected.quotes) && selected.quotes.length > 0 && (
                <div className="space-y-2 border-t border-[#EAD2BD] pt-4">
                  <h3 className="font-display text-lg font-semibold text-[#48270F] inline-flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#713B13]" />
                    <span>Quotations</span>
                  </h3>
                  {(selected.quotes as Array<Record<string, unknown>>).map((q) => (
                    <div key={String(q.id)} className="rounded-xl bg-[#F2E0D0]/60 border border-[#DEC1A7] p-3 text-xs space-y-1.5">
                      <div className="flex justify-between font-semibold text-[#48270F]">
                        <span>Price: {formatBDT(Number(q.quoted_price))} + Delivery {formatBDT(Number(q.delivery_charge))}</span>
                        <span>{q.customer_approved ? 'Customer Approved' : 'Awaiting Approval'}</span>
                      </div>
                      <p>{String(q.agreed_specifications)}</p>
                      {canManage && !q.customer_approved && (
                        <button
                          type="button"
                          onClick={() => void approveQuote(Number(selected.id), Number(q.id))}
                          className="rounded-full bg-[#48270F] text-[#FFFCF8] px-3 py-1 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Record Customer Approval
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Convert Approved Quote -> Normal Order */}
              {selected.converted_order_id ? (
                <Link
                  to={`/admin/orders/${selected.converted_order_id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 text-white px-4 py-2 text-xs font-medium"
                >
                  <span>View Converted Order</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                canManage &&
                selected.status === 'approved' && (
                  <button
                    type="button"
                    onClick={() => void convertToOrder(Number(selected.id))}
                    className="w-full rounded-full bg-emerald-800 hover:bg-emerald-900 text-white py-2.5 text-xs font-medium cursor-pointer"
                  >
                    Convert Approved Quote to Official Order
                  </button>
                )
              )}

              {/* Prepare New Quote Form */}
              {canManage && !selected.converted_order_id && (
                <form onSubmit={createQuote} className="border-t border-[#EAD2BD] pt-4 space-y-3">
                  <h3 className="font-display text-lg font-semibold text-[#48270F]">Prepare Price Quotation</h3>
                  <textarea
                    required
                    rows={2}
                    placeholder="Agreed custom specifications..."
                    value={specs}
                    onChange={(e) => setSpecs(e.target.value)}
                    className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <input
                      type="number"
                      required
                      placeholder="Quote Price (৳)"
                      value={quotedPrice}
                      onChange={(e) => setQuotedPrice(e.target.value)}
                      className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-2.5 py-2 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Delivery (৳)"
                      value={deliveryCharge}
                      onChange={(e) => setDeliveryCharge(e.target.value)}
                      className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-2.5 py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Est. Days"
                      value={estDays}
                      onChange={(e) => setEstDays(e.target.value)}
                      className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-2.5 py-2 text-xs"
                    />
                    <input
                      type="date"
                      value={estDate}
                      onChange={(e) => setEstDate(e.target.value)}
                      className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-2 py-2 text-xs"
                    />
                  </div>
                  <button type="submit" className="rounded-full bg-[#713B13] text-[#FFFCF8] px-5 py-2 text-xs font-medium cursor-pointer">
                    Save & Send Quotation
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
