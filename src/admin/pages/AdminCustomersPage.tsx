import React, { useEffect, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';
import { useAdminAuth } from '../context/AdminAuthContext';

export const AdminCustomersPage: React.FC = () => {
  const { hasPermission } = useAdminAuth();
  const [customers, setCustomers] = useState<Array<Record<string, unknown>>>([]);
  const [q, setQ] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<{
    customer: Record<string, unknown>;
    addresses: Array<Record<string, unknown>>;
    orders: Array<Record<string, unknown>>;
    customOrders: Array<Record<string, unknown>>;
  } | null>(null);
  const [notes, setNotes] = useState('');

  const load = async () => {
    const res = await adminFetch<{ customers: Array<Record<string, unknown>> }>(
      `/api/admin/customers?q=${encodeURIComponent(q)}`
    );
    setCustomers(res.customers);
  };

  useEffect(() => {
    void load();
  }, [q]);

  const openProfile = async (id: number) => {
    const res = await adminFetch<typeof selectedProfile>(`/api/admin/customers/${id}`);
    setSelectedProfile(res);
    setNotes(String(res?.customer.internal_notes || ''));
  };

  const saveNotes = async () => {
    if (!selectedProfile) return;
    await adminFetch(`/api/admin/customers/${selectedProfile.customer.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ internalNotes: notes }),
    });
    await load();
  };

  const handleExport = () => {
    const headers = ['ID', 'Name', 'Phone', 'Email', 'Orders', 'TotalSpent', 'Status'];
    const rows = customers.map((c) =>
      [c.id, `"${String(c.full_name).replace(/"/g, '""')}"`, c.phone, c.email, c.total_orders, c.total_spent, c.status].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `croch3t-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="Customers">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#713B13] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, phone, email..."
            className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] pl-9 pr-3 py-2 text-xs sm:text-sm"
          />
        </div>

        {hasPermission('customers.export') && (
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3.5 py-2 text-xs font-medium text-[#48270F] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Customers</span>
          </button>
        )}
      </div>

      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F8EDE3] text-[#48270F] border-b border-[#E2CBB6]">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Orders</th>
              <th className="p-3">Total Purchases</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-xs text-[#493426]/70">
                  No customers recorded yet.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={String(c.id)}>
                  <td className="p-3 font-semibold text-[#48270F]">
                    {String(c.full_name)}
                    {Number(c.total_orders) > 1 && (
                      <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-[#EAD2BD] text-[#713B13]">
                        Repeat
                      </span>
                    )}
                  </td>
                  <td className="p-3">{String(c.phone)}</td>
                  <td className="p-3">{String(c.total_orders)}</td>
                  <td className="p-3 font-semibold text-[#713B13]">{formatBDT(Number(c.total_spent))}</td>
                  <td className="p-3 capitalize">{String(c.status)}</td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => void openProfile(Number(c.id))}
                      className="rounded-lg bg-[#713B13] text-[#FFFCF8] px-3 py-1 text-xs cursor-pointer"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedProfile && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#342014]/50">
          <div className="w-full max-w-lg bg-[#FFFCF8] h-full overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EAD2BD] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#48270F]">
                {String(selectedProfile.customer.full_name)}
              </h2>
              <button type="button" onClick={() => setSelectedProfile(null)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1">
              <p><strong>Phone:</strong> {String(selectedProfile.customer.phone)}</p>
              <p><strong>Email:</strong> {String(selectedProfile.customer.email || '—')}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-[#713B13] mb-1.5">Saved Addresses</h3>
              {selectedProfile.addresses.map((a) => (
                <p key={String(a.id)} className="text-xs bg-[#F8EDE3] rounded-lg p-2 mb-1">
                  {String(a.address_line)}, {String(a.area)}, {String(a.district)}
                </p>
              ))}
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-[#713B13] mb-1.5">
                Orders ({selectedProfile.orders.length})
              </h3>
              {selectedProfile.orders.map((o) => (
                <div key={String(o.id)} className="flex justify-between text-xs bg-[#F8EDE3]/60 rounded-lg p-2 mb-1">
                  <span>{String(o.order_number)} • {String(o.order_status)}</span>
                  <span className="font-bold">{formatBDT(Number(o.total_amount))}</span>
                </div>
              ))}
            </div>
            {hasPermission('customers.edit') && (
              <div className="space-y-2 pt-2 border-t border-[#EAD2BD]">
                <label className="block text-xs font-semibold">Internal Customer Notes</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg bg-[#F8EDE3]/50 border border-[#DFC2A9] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => void saveNotes()}
                  className="rounded-full bg-[#48270F] text-[#FFFCF8] px-4 py-1.5 text-xs cursor-pointer"
                >
                  Save Notes
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
