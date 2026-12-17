import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

export const AdminCouponsPage: React.FC = () => {
  const [coupons, setCoupons] = useState<Array<Record<string, unknown>>>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await adminFetch<{ coupons: Array<Record<string, unknown>> }>('/api/admin/coupons');
    setCoupons(res.coupons);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await adminFetch('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code,
          name,
          discountType,
          discountValue: Number(discountValue || 0),
          minOrderAmount: Number(minOrderAmount || 0),
          maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
          expiryDate,
          usageLimit: usageLimit ? Number(usageLimit) : null,
          isActive: true,
        }),
      });
      setCode('');
      setName('');
      setMsg('Coupon created.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to create coupon');
    }
  };

  const toggleActive = async (id: number, current: number) => {
    await adminFetch(`/api/admin/coupons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !current }),
    });
    await load();
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this coupon?')) return;
    await adminFetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <AdminLayout title="Coupons & Discounts">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleCreate} className="lg:col-span-4 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3 h-fit boutique-shadow">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Create Coupon</h2>
          {msg && <p className="text-xs text-[#713B13] bg-[#F8EDE3] p-2 rounded-lg">{msg}</p>}
          <input required placeholder="Code (e.g. LOVE10) *" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm uppercase" />
          <input required placeholder="Campaign Name *" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm" />
          <select value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-sm">
            <option value="percentage">Percentage Discount (%)</option>
            <option value="fixed">Fixed Amount Discount (৳)</option>
            <option value="free_delivery">Free Delivery</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" placeholder="Value" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <input type="number" placeholder="Min Order (৳)" value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <input type="number" placeholder="Max Discount Cap" value={maxDiscountAmount} onChange={(e) => setMaxDiscountAmount(e.target.value)} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <input type="number" placeholder="Usage Limit" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Expiry Date (Optional)</label>
            <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          </div>
          <button type="submit" className="w-full rounded-full bg-[#713B13] text-[#FFFCF8] py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Create Coupon
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F8EDE3] text-[#48270F]">
              <tr>
                <th className="p-3">Code</th>
                <th className="p-3">Rule</th>
                <th className="p-3">Min Order</th>
                <th className="p-3">Used</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAD2BD]">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-xs text-[#493426]/70">No coupons created yet.</td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={String(c.id)}>
                    <td className="p-3 font-mono font-bold text-[#48270F]">
                      {String(c.code)}
                      <span className="block font-sans font-normal text-[11px] text-[#493426]/75">{String(c.name)}</span>
                    </td>
                    <td className="p-3 capitalize">
                      {c.discount_type === 'percentage'
                        ? `${c.discount_value}%`
                        : c.discount_type === 'free_delivery'
                        ? 'Free Delivery'
                        : formatBDT(Number(c.discount_value))}
                    </td>
                    <td className="p-3">{formatBDT(Number(c.min_order_amount))}</td>
                    <td className="p-3">
                      {String(c.used_count)}
                      {c.usage_limit ? ` / ${c.usage_limit}` : ''}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => void toggleActive(Number(c.id), Number(c.is_active))}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] cursor-pointer ${
                          c.is_active ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200'
                        }`}
                      >
                        {c.is_active ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      <button type="button" onClick={() => void remove(Number(c.id))} className="text-red-700 p-1 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};
