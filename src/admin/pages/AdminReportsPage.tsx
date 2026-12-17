import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';

export const AdminReportsPage: React.FC = () => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<{
    summary: Record<string, number>;
    ordersByStatus: Array<{ status: string; count: number }>;
    productSales: Array<{ name: string; sku: string; unitsSold: number; revenue: number }>;
    topCustomers: Array<{ full_name: string; phone: string; ordersCount: number; lifetimeValue: number }>;
  } | null>(null);

  const load = async () => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const res = await adminFetch<typeof report>(`/api/admin/reports?${qs.toString()}`);
    setReport(res);
  };

  useEffect(() => {
    void load();
  }, [from, to]);

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      'Section,Label,Metric,Amount',
      `Summary,Total Orders,${report.summary.totalOrders},`,
      `Summary,Gross Sales,,${report.summary.grossSales}`,
      `Summary,Discounts,,${report.summary.discounts}`,
      `Summary,Delivery Charges,,${report.summary.deliveryCharges}`,
      `Summary,Recorded Refunds,,${report.summary.refundedAmount}`,
      `Summary,Net Revenue (Excl. Cancelled/Refunded),,${report.summary.netRevenue}`,
      ...report.productSales.map((p) => `Product,"${p.name}",${p.unitsSold},${p.revenue}`),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `croch3t-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="Reports & Analytics">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>From:</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-1.5" />
          <span>To:</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-1.5" />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3.5 py-2 text-xs font-medium cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export CSV / Excel
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#48270F] text-[#FFFCF8] px-3.5 py-2 text-xs font-medium cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> Print Report
          </button>
        </div>
      </div>

      <p className="text-xs text-[#713B13] mb-4">
        Reporting Rule: Net Revenue and Gross Sales strictly exclude cancelled, returned, and refunded orders.
      </p>

      {report && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              ['Total Orders', report.summary.totalOrders],
              ['Gross Sales', formatBDT(report.summary.grossSales)],
              ['Discounts', formatBDT(report.summary.discounts)],
              ['Delivery Charges', formatBDT(report.summary.deliveryCharges)],
              ['Refunds', formatBDT(report.summary.refundedAmount)],
              ['Net Revenue', formatBDT(report.summary.netRevenue)],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-4">
                <p className="text-[11px] uppercase text-[#493426]/75">{label}</p>
                <p className="font-display text-xl font-bold text-[#48270F] mt-1">{val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5">
              <h2 className="font-display text-xl font-semibold text-[#48270F] mb-3">Product Sales Performance</h2>
              {report.productSales.length === 0 ? (
                <p className="text-xs text-[#493426]/70">No completed product sales in range.</p>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#EAD2BD]">
                    <tr>
                      <th className="py-2">Product</th>
                      <th className="py-2">Sold</th>
                      <th className="py-2 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAD2BD]">
                    {report.productSales.map((p, i) => (
                      <tr key={i}>
                        <td className="py-2 font-medium">{p.name}</td>
                        <td className="py-2">{p.unitsSold}</td>
                        <td className="py-2 text-right font-semibold">{formatBDT(p.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5">
              <h2 className="font-display text-xl font-semibold text-[#48270F] mb-3">Top Customers</h2>
              {report.topCustomers.length === 0 ? (
                <p className="text-xs text-[#493426]/70">No customer order history yet.</p>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#EAD2BD]">
                    <tr>
                      <th className="py-2">Customer</th>
                      <th className="py-2">Orders</th>
                      <th className="py-2 text-right">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAD2BD]">
                    {report.topCustomers.map((c, i) => (
                      <tr key={i}>
                        <td className="py-2 font-medium">{c.full_name} ({c.phone})</td>
                        <td className="py-2">{c.ordersCount}</td>
                        <td className="py-2 text-right font-semibold">{formatBDT(c.lifetimeValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
