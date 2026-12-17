import React, { useEffect, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

const STATUS_TABS = [
  'all',
  'new',
  'pending',
  'confirmed',
  'processing',
  'ready_to_ship',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
];

export const AdminOrdersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [status, setStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [q, setQ] = useState(searchParams.get('q') || '');

  const load = async () => {
    const qs = new URLSearchParams({ status, paymentStatus, q });
    const res = await adminFetch<{ orders: Array<Record<string, unknown>> }>(
      `/api/admin/orders?${qs.toString()}`
    );
    setOrders(res.orders);
  };

  useEffect(() => {
    void load();
  }, [status, paymentStatus, q]);

  const handleExportCsv = () => {
    const headers = ['OrderNumber', 'Customer', 'Phone', 'District', 'Total', 'PaymentStatus', 'OrderStatus', 'Date'];
    const rows = orders.map((o) =>
      [
        o.order_number,
        `"${String(o.customer_name).replace(/"/g, '""')}"`,
        o.customer_phone,
        o.district,
        o.total_amount,
        o.payment_status,
        o.order_status,
        o.created_at,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `croch3t-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="Orders">
      <div className="mb-4 flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatus(tab)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize cursor-pointer transition-colors ${
              status === tab
                ? 'bg-[#713B13] text-[#FFFCF8]'
                : 'bg-[#FFFCF8] border border-[#DFC2A9] text-[#48270F] hover:bg-[#EAD2BD]/40'
            }`}
          >
            {tab.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#713B13] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Order #, customer, phone..."
              className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] pl-9 pr-3 py-2 text-xs sm:text-sm"
            />
          </div>

          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-xs sm:text-sm"
          >
            <option value="all">All Payment Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3.5 py-2 text-xs font-medium text-[#48270F] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] overflow-x-auto boutique-shadow">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F8EDE3] text-[#48270F] border-b border-[#E2CBB6]">
            <tr>
              <th className="p-3">Order ID</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Products</th>
              <th className="p-3">Qty</th>
              <th className="p-3">Total</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Order Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAD2BD]">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-xs text-[#493426]/70">
                  No orders found matching these criteria.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={String(o.id)} className="hover:bg-[#F8EDE3]/40">
                  <td className="p-3 font-semibold text-[#48270F]">
                    {String(o.order_number)}
                    <span className="block text-[10px] font-normal text-[#493426]/70">
                      {String(o.created_at).slice(0, 10)}
                    </span>
                  </td>
                  <td className="p-3">
                    <p className="font-medium text-[#48270F]">{String(o.customer_name)}</p>
                    <p className="text-[11px] text-[#493426]/75">{String(o.customer_phone)}</p>
                  </td>
                  <td className="p-3 max-w-[200px] truncate text-xs">{String(o.product_summary || '')}</td>
                  <td className="p-3">{String(o.total_items || 0)}</td>
                  <td className="p-3 font-bold text-[#713B13]">{formatBDT(Number(o.total_amount))}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#F8EDE3] border border-[#DFC2A9] capitalize">
                      {String(o.payment_status).replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#EAD2BD]/70 text-[#48270F] font-medium capitalize">
                      {String(o.order_status).replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <Link
                      to={`/admin/orders/${o.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#713B13] text-[#FFFCF8] px-3 py-1.5 text-xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
};
