import React, { useEffect, useState } from 'react';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

export const AdminActivityLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<Array<Record<string, unknown>>>([]);
  const [moduleFilter, setModuleFilter] = useState('all');

  useEffect(() => {
    void adminFetch<{ logs: Array<Record<string, unknown>> }>(
      `/api/admin/logs?module=${encodeURIComponent(moduleFilter)}`
    ).then((res) => setLogs(res.logs));
  }, [moduleFilter]);

  return (
    <AdminLayout title="Activity Logs (Read-Only)">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-[#493426]/80">
          Immutable audit trail of admin logins, product/price updates, stock adjustments, orders, and security changes.
        </p>
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-1.5 text-xs"
        >
          <option value="all">All Modules</option>
          {['Security', 'Products', 'Categories', 'Inventory', 'Orders', 'Custom Orders', 'Payments', 'Shipping', 'Coupons', 'Website', 'Settings', 'Backups'].map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8EDE3] text-[#48270F]">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Admin</th>
              <th className="p-3">Module</th>
              <th className="p-3">Action</th>
              <th className="p-3">Record</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {logs.map((l) => (
              <tr key={String(l.id)}>
                <td className="p-3 whitespace-nowrap">{String(l.created_at)}</td>
                <td className="p-3">{String(l.admin_email || 'System')}</td>
                <td className="p-3 font-medium">{String(l.module)}</td>
                <td className="p-3 font-mono">{String(l.action_type)}</td>
                <td className="p-3">{String(l.record_id || '—')}</td>
                <td className="p-3 max-w-sm truncate">{String(l.updated_value || l.previous_value || '—')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};
