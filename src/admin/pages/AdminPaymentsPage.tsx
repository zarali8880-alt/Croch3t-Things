import React, { useEffect, useState } from 'react';
import { useStorefront } from '../../context/StorefrontContext';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';

export const AdminPaymentsPage: React.FC = () => {
  const { hasPermission } = useAdminAuth();
  const { refresh: refreshStorefront } = useStorefront();
  const [methods, setMethods] = useState<Array<Record<string, unknown>>>([]);
  const [transactions, setTransactions] = useState<Array<Record<string, unknown>>>([]);
  const [refunds, setRefunds] = useState<Array<Record<string, unknown>>>([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await adminFetch<{
      methods: Array<Record<string, unknown>>;
      transactions: Array<Record<string, unknown>>;
      refunds: Array<Record<string, unknown>>;
    }>('/api/admin/payments');
    setMethods(res.methods);
    setTransactions(res.transactions);
    setRefunds(res.refunds);
  };

  useEffect(() => {
    void load();
  }, []);

  const canVerify = hasPermission('payments.verify');
  const canRefund = hasPermission('payments.refund');

  const saveMethod = async (m: Record<string, unknown>, isEnabled: boolean, instructions: string) => {
    await adminFetch(`/api/admin/payments/methods/${m.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        isEnabled,
        instructions,
        requiresReference: Boolean(m.requires_reference),
      }),
    });
    setMsg(`Updated "${String(m.label_en)}" and synced with live checkout.`);
    await load();
    await refreshStorefront();
  };

  const verifyPayment = async (id: number, status: string) => {
    await adminFetch(`/api/admin/payments/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setMsg(`Payment #${id} updated to ${status}.`);
    await load();
  };

  const recordRefund = async (orderId: number, maxAmount: number) => {
    const reason = window.prompt('Enter refund reason:');
    if (!reason) return;
    await adminFetch(`/api/admin/payments/${orderId}/refund`, {
      method: 'POST',
      body: JSON.stringify({ amount: maxAmount, reason, fullRefund: true }),
    });
    setMsg('Refund recorded.');
    await load();
  };

  return (
    <AdminLayout title="Payments & Transactions">
      {msg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {msg}
        </div>
      )}

      {/* Configurable Payment Methods */}
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3 mb-6 boutique-shadow">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">
            Configurable Payment Methods
          </h2>
          <span className="text-xs text-[#713B13]">
            Online gateways require server credentials; manual methods (bKash/Nagad/Bank/COD) verify here.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {methods.map((m) => (
            <div key={String(m.id)} className="rounded-xl bg-[#F8EDE3]/60 border border-[#DFC2A9] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-[#48270F]">{String(m.label_en)}</span>
                {canVerify && (
                  <button
                    type="button"
                    onClick={() => void saveMethod(m, !m.is_enabled, String(m.instructions || ''))}
                    className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                      m.is_enabled ? 'bg-emerald-800 text-white' : 'bg-stone-300 text-stone-800'
                    }`}
                  >
                    {m.is_enabled ? 'Enabled' : 'Disabled'}
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                defaultValue={String(m.instructions || '')}
                disabled={!canVerify}
                onBlur={(e) => {
                  if (e.target.value !== String(m.instructions || '')) {
                    void saveMethod(m, Boolean(m.is_enabled), e.target.value);
                  }
                }}
                className="w-full rounded-lg bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto mb-6 boutique-shadow">
        <div className="p-4 border-b border-[#E2CBB6] font-display text-xl font-semibold text-[#48270F]">
          Payment Transactions
        </div>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F8EDE3]">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Method</th>
              <th className="p-3">TrxID / Ref</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
              {canVerify && <th className="p-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {transactions.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-xs text-[#493426]/70">No payment records yet.</td></tr>
            ) : (
              transactions.map((t) => (
                <tr key={String(t.id)}>
                  <td className="p-3 font-semibold">{String(t.order_number)}</td>
                  <td className="p-3">{String(t.customer_name)}</td>
                  <td className="p-3">{String(t.payment_method_code)}</td>
                  <td className="p-3 font-mono text-xs">{String(t.transaction_id || '—')}</td>
                  <td className="p-3 font-bold text-[#713B13]">{formatBDT(Number(t.amount))}</td>
                  <td className="p-3 capitalize">{String(t.status).replace(/_/g, ' ')}</td>
                  {canVerify && (
                    <td className="p-3 text-right space-x-1.5">
                      {t.status !== 'paid' && (
                        <button
                          type="button"
                          onClick={() => void verifyPayment(Number(t.id), 'paid')}
                          className="rounded-lg bg-emerald-700 text-white px-2.5 py-1 text-[11px] cursor-pointer"
                        >
                          Verify Paid
                        </button>
                      )}
                      {canRefund && t.status === 'paid' && (
                        <button
                          type="button"
                          onClick={() => void recordRefund(Number(t.order_id), Number(t.amount))}
                          className="rounded-lg bg-amber-800 text-white px-2.5 py-1 text-[11px] cursor-pointer"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {refunds.length > 0 && (
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5">
          <h3 className="font-display text-lg font-semibold text-[#48270F] mb-2">Recorded Refunds</h3>
          <div className="space-y-1.5 text-xs">
            {refunds.map((r) => (
              <div key={String(r.id)} className="flex justify-between bg-[#F8EDE3] px-3 py-2 rounded-lg">
                <span>{String(r.order_number)} — {String(r.reason)}</span>
                <span className="font-bold text-red-800">-{formatBDT(Number(r.amount))}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
