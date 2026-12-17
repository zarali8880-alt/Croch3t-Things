import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Package,
  ShoppingCart,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatBDT } from '../../utils/formatters';
import { adminFetch } from '../api/adminFetch';
import { AdminLayout } from '../components/AdminLayout';
import { CategoryBreakdownChart, RevenueBarChart } from '../components/SimpleCharts';

interface DashboardResponse {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    todaysOrders: number;
    pendingOrders: number;
    confirmedOrders: number;
    completedOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockProducts: number;
    customRequests: number;
  };
  charts: {
    salesTrend: Array<{ date: string; orders: number; revenue: number }>;
    categoryPerformance: Array<{ category: string; unitsSold: number; revenue: number }>;
    bestSellingProducts: Array<{ name: string; unitsSold: number; revenue: number }>;
  };
  widgets: {
    recentOrders: Array<Record<string, unknown>>;
    recentCustomRequests: Array<Record<string, unknown>>;
    lowStockAlerts: Array<Record<string, unknown>>;
    pendingPayments: Array<Record<string, unknown>>;
    latestReviews: Array<Record<string, unknown>>;
  };
}

export const AdminDashboardPage: React.FC = () => {
  const [range, setRange] = useState('30d');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ range });
      if (range === 'custom' && fromDate && toDate) {
        qs.set('from', fromDate);
        qs.set('to', toDate);
      }
      const res = await adminFetch<DashboardResponse>(`/api/admin/dashboard?${qs.toString()}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (range === 'custom' && (!fromDate || !toDate)) return;
    void load();
  }, [range, fromDate, toDate]);

  const k = data?.kpis;

  const kpiCards = [
    { label: 'Net Revenue', value: formatBDT(k?.totalRevenue ?? 0), icon: Banknote },
    { label: 'Total Orders', value: k?.totalOrders ?? 0, icon: ShoppingCart },
    { label: "Today's Orders", value: k?.todaysOrders ?? 0, icon: Clock },
    { label: 'Pending Orders', value: k?.pendingOrders ?? 0, icon: AlertTriangle },
    { label: 'Confirmed Orders', value: k?.confirmedOrders ?? 0, icon: CheckCircle2 },
    { label: 'Completed Orders', value: k?.completedOrders ?? 0, icon: CheckCircle2 },
    { label: 'Total Customers', value: k?.totalCustomers ?? 0, icon: Users },
    { label: 'Total Products', value: k?.totalProducts ?? 0, icon: Package },
    { label: 'Low Stock Products', value: k?.lowStockProducts ?? 0, icon: AlertTriangle },
    { label: 'Custom Requests', value: k?.customRequests ?? 0, icon: Sparkles },
  ];

  return (
    <AdminLayout title="Dashboard">
      {/* Date Filter Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[#493426]/80">
          Real-time metrics calculated directly from database orders, inventory, and inquiries.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Date range"
            className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-3 py-2 text-xs font-medium text-[#48270F]"
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="custom">Custom Range</option>
          </select>

          {range === 'custom' && (
            <>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-2.5 py-1.5 text-xs"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-xl bg-[#FFFCF8] border border-[#DFC2A9] px-2.5 py-1.5 text-xs"
              />
            </>
          )}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 mb-6">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-4 boutique-shadow"
            >
              <div className="flex items-center justify-between text-[#713B13] mb-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#493426]/75">
                  {card.label}
                </span>
                <Icon className="w-4 h-4 opacity-80" />
              </div>
              <p className="font-display text-2xl font-bold text-[#48270F]">
                {loading ? '—' : card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
        <div className="lg:col-span-7 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 boutique-shadow">
          <h2 className="font-display text-xl font-semibold text-[#48270F] mb-3">
            Revenue & Order Trends
          </h2>
          <RevenueBarChart data={data?.charts.salesTrend || []} />
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 boutique-shadow">
          <h2 className="font-display text-xl font-semibold text-[#48270F] mb-3">
            Category Performance
          </h2>
          <CategoryBreakdownChart data={data?.charts.categoryPerformance || []} />
        </div>
      </div>

      {/* Operational Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Orders */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 boutique-shadow">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-medium text-[#713B13] hover:underline">
              View All
            </Link>
          </div>
          {!data?.widgets.recentOrders.length ? (
            <p className="text-xs text-[#493426]/70 py-6 text-center">No customer orders yet.</p>
          ) : (
            <div className="space-y-2">
              {data.widgets.recentOrders.map((o) => (
                <Link
                  key={String(o.id)}
                  to={`/admin/orders/${o.id}`}
                  className="flex items-center justify-between rounded-xl bg-[#F8EDE3]/60 hover:bg-[#EAD2BD]/45 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#48270F]">
                      {String(o.order_number)} — {String(o.customer_name)}
                    </p>
                    <p className="text-[#493426]/75">{String(o.customer_phone)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#713B13]">{formatBDT(Number(o.total_amount))}</p>
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#FFFCF8] border border-[#DFC2A9] text-[10px] capitalize">
                      {String(o.order_status)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Custom Requests */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 boutique-shadow">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">
              Recent Custom Order Requests
            </h2>
            <Link to="/admin/custom-orders" className="text-xs font-medium text-[#713B13] hover:underline">
              Manage
            </Link>
          </div>
          {!data?.widgets.recentCustomRequests.length ? (
            <p className="text-xs text-[#493426]/70 py-6 text-center">
              No custom crochet requests submitted yet.
            </p>
          ) : (
            <div className="space-y-2">
              {data.widgets.recentCustomRequests.map((r) => (
                <Link
                  key={String(r.id)}
                  to="/admin/custom-orders"
                  className="flex items-center justify-between rounded-xl bg-[#F8EDE3]/60 hover:bg-[#EAD2BD]/45 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-[#48270F] truncate">
                      {String(r.request_number)} — {String(r.preferred_product)}
                    </p>
                    <p className="text-[#493426]/75">{String(r.customer_name)}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#FFFCF8] border border-[#DFC2A9] text-[10px] capitalize shrink-0">
                    {String(r.status).replace(/_/g, ' ')}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 boutique-shadow">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl font-semibold text-[#48270F]">Low Stock Alerts</h2>
            <Link to="/admin/inventory" className="text-xs font-medium text-[#713B13] hover:underline">
              Inventory
            </Link>
          </div>
          {!data?.widgets.lowStockAlerts.length ? (
            <p className="text-xs text-[#493426]/70 py-6 text-center">
              All products are above low stock thresholds.
            </p>
          ) : (
            <div className="space-y-2">
              {data.widgets.lowStockAlerts.map((item) => (
                <div
                  key={String(item.id)}
                  className="flex items-center justify-between rounded-xl bg-amber-50/70 border border-amber-200 px-3.5 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#48270F]">{String(item.name)}</p>
                    <p className="text-[#493426]/75">SKU: {String(item.sku)}</p>
                  </div>
                  <span className="font-bold text-amber-900">
                    {String(item.available_qty)} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Payments & Best Sellers */}
        <div className="rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] p-5 boutique-shadow space-y-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-xl font-semibold text-[#48270F] inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#713B13]" />
                <span>Pending Payment Verifications</span>
              </h2>
              <Link to="/admin/payments" className="text-xs font-medium text-[#713B13] hover:underline">
                Verify
              </Link>
            </div>
            {!data?.widgets.pendingPayments.length ? (
              <p className="text-xs text-[#493426]/70 py-2">No pending manual verifications.</p>
            ) : (
              <div className="space-y-1.5">
                {data.widgets.pendingPayments.map((p) => (
                  <div key={String(p.id)} className="flex justify-between text-xs bg-[#F8EDE3] px-3 py-2 rounded-lg">
                    <span>
                      {String(p.order_number)} • {String(p.transaction_id || p.payment_method_code)}
                    </span>
                    <span className="font-bold text-[#713B13]">{formatBDT(Number(p.amount))}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[#EAD2BD] pt-4">
            <h3 className="font-display text-lg font-semibold text-[#48270F] mb-2">
              Best Selling Products
            </h3>
            {!data?.charts.bestSellingProducts.length ? (
              <p className="text-xs text-[#493426]/70">No completed sales recorded yet.</p>
            ) : (
              <div className="space-y-1.5">
                {data.charts.bestSellingProducts.map((bp, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="font-medium text-[#48270F]">{bp.name}</span>
                    <span className="text-[#713B13]">
                      {bp.unitsSold} units • {formatBDT(bp.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
