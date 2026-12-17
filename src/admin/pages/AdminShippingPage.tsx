import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStorefront } from '../../context/StorefrontContext';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

export const AdminShippingPage: React.FC = () => {
  const { refresh: refreshStorefront } = useStorefront();
  const [zones, setZones] = useState<Array<Record<string, unknown>>>([]);
  const [shipments, setShipments] = useState<Array<Record<string, unknown>>>([]);

  const [code, setCode] = useState('');
  const [labelEn, setLabelEn] = useState('');
  const [charge, setCharge] = useState('100');
  const [freeThreshold, setFreeThreshold] = useState('');
  const [estDays, setEstDays] = useState('3-5 days');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await adminFetch<{
      zones: Array<Record<string, unknown>>;
      shipments: Array<Record<string, unknown>>;
    }>('/api/admin/shipping');
    setZones(res.zones);
    setShipments(res.shipments);
  };

  useEffect(() => {
    void load();
  }, []);

  const addZone = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch('/api/admin/shipping/zones', {
      method: 'POST',
      body: JSON.stringify({
        code,
        labelEn,
        charge: Number(charge || 0),
        freeThreshold: freeThreshold ? Number(freeThreshold) : null,
        estimatedDays: estDays,
        isActive: true,
      }),
    });
    setCode('');
    setLabelEn('');
    setMsg('Shipping zone added and synced to storefront checkout.');
    await load();
    await refreshStorefront();
  };

  const updateZoneCharge = async (z: Record<string, unknown>, newCharge: number) => {
    await adminFetch(`/api/admin/shipping/zones/${z.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        labelEn: z.label_en,
        labelBn: z.label_bn,
        district: z.district,
        area: z.area,
        charge: newCharge,
        freeThreshold: z.free_threshold,
        estimatedDays: z.estimated_days,
        isActive: Boolean(z.is_active),
      }),
    });
    setMsg('Delivery charge updated on live storefront.');
    await load();
    await refreshStorefront();
  };

  const deleteZone = async (id: number) => {
    await adminFetch(`/api/admin/shipping/zones/${id}`, { method: 'DELETE' });
    await load();
    await refreshStorefront();
  };

  return (
    <AdminLayout title="Shipping & Delivery">
      {msg && (
        <div className="mb-4 rounded-xl bg-[#F2E0D0] border border-[#DEC1A7] px-4 py-2.5 text-xs text-[#48270F]">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <form onSubmit={addZone} className="lg:col-span-4 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 space-y-3 h-fit boutique-shadow">
          <h2 className="font-display text-xl font-semibold text-[#48270F]">Add Delivery Zone</h2>
          <input required placeholder="Zone Code (e.g. dhaka-metro)" value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <input required placeholder="Display Label (EN)" value={labelEn} onChange={(e) => setLabelEn(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" required placeholder="Charge (৳)" value={charge} onChange={(e) => setCharge(e.target.value)} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
            <input type="number" placeholder="Free Threshold (৳)" value={freeThreshold} onChange={(e) => setFreeThreshold(e.target.value)} className="rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          </div>
          <input placeholder="Estimated Time (e.g. 2-3 days)" value={estDays} onChange={(e) => setEstDays(e.target.value)} className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs" />
          <button type="submit" className="w-full rounded-full bg-[#713B13] text-[#FFFCF8] py-2.5 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add Zone
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F8EDE3] text-[#48270F]">
              <tr>
                <th className="p-3">Delivery Zone</th>
                <th className="p-3">Charge (৳)</th>
                <th className="p-3">Free Over</th>
                <th className="p-3">Est. Time</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAD2BD]">
              {zones.map((z) => (
                <tr key={String(z.id)}>
                  <td className="p-3">
                    <p className="font-semibold text-[#48270F]">{String(z.label_en)}</p>
                    <p className="text-[11px] font-mono text-[#493426]/70">{String(z.code)}</p>
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      defaultValue={Number(z.charge)}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (val !== Number(z.charge)) void updateZoneCharge(z, val);
                      }}
                      className="w-24 rounded border border-[#DFC2A9] bg-[#F8EDE3]/50 px-2 py-1 text-xs font-semibold"
                    />
                  </td>
                  <td className="p-3">{z.free_threshold ? formatBDT(Number(z.free_threshold)) : '—'}</td>
                  <td className="p-3">{String(z.estimated_days || '—')}</td>
                  <td className="p-3 text-right">
                    <button type="button" onClick={() => void deleteZone(Number(z.id))} className="text-red-700 p-1 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
        <div className="p-4 border-b border-[#E2CBB6] font-display text-xl font-semibold text-[#48270F]">
          Shipments & Courier Tracking
        </div>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F8EDE3]">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Customer & Destination</th>
              <th className="p-3">Courier</th>
              <th className="p-3">Tracking #</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {shipments.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-xs text-[#493426]/70">No shipments yet.</td></tr>
            ) : (
              shipments.map((s) => (
                <tr key={String(s.id)}>
                  <td className="p-3 font-semibold">{String(s.order_number)}</td>
                  <td className="p-3">{String(s.customer_name)} — {String(s.area)}, {String(s.district)}</td>
                  <td className="p-3">{String(s.courier_name || 'Not assigned')}</td>
                  <td className="p-3 font-mono text-xs">{String(s.tracking_number || '—')}</td>
                  <td className="p-3 capitalize">{String(s.shipment_status).replace(/_/g, ' ')}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};
