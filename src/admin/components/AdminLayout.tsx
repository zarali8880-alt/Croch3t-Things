import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareHeart,
  Package,
  Palette,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  Sparkles,
  TicketPercent,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { siteConfig } from '../../config/siteConfig';
import { adminFetch } from '../api/adminFetch';
import { useAdminAuth } from '../context/AdminAuthContext';

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  link_url: string;
  is_read: number;
  created_at: string;
}

interface NavGroup {
  label: string;
  items: Array<{
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    perm?: string;
    end?: boolean;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard.view', end: true },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package, perm: 'products.view' },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree, perm: 'products.view' },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes, perm: 'inventory.view' },
    ],
  },
  {
    label: 'Sales & Customers',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingCart, perm: 'orders.view' },
      { to: '/admin/custom-orders', label: 'Custom Orders', icon: Sparkles, perm: 'custom_orders.view' },
      { to: '/admin/customers', label: 'Customers', icon: Users, perm: 'customers.view' },
    ],
  },
  {
    label: 'Marketing & Ops',
    items: [
      { to: '/admin/coupons', label: 'Coupons & Discounts', icon: TicketPercent, perm: 'coupons.manage' },
      { to: '/admin/shipping', label: 'Shipping', icon: Truck, perm: 'shipping.manage' },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard, perm: 'payments.view' },
      { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareHeart, perm: 'reviews.moderate' },
      { to: '/admin/newsletter', label: 'Newsletter', icon: Mail, perm: 'newsletter.view' },
    ],
  },
  {
    label: 'Website & Insights',
    items: [
      { to: '/admin/content', label: 'Website Content', icon: Palette, perm: 'content.edit' },
      { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3, perm: 'reports.view' },
    ],
  },
  {
    label: 'System & Security',
    items: [
      { to: '/admin/users', label: 'Admin Users & Roles', icon: Shield, perm: 'security.manage_users' },
      { to: '/admin/logs', label: 'Activity Logs', icon: Activity, perm: 'security.view_logs' },
      { to: '/admin/settings', label: 'Settings & Backups', icon: Settings, perm: 'settings.manage' },
    ],
  },
];

export const AdminLayout: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => {
  const { admin, hasPermission, logout } = useAdminAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Overview: true,
    Catalog: true,
    'Sales & Customers': true,
    'Marketing & Ops': true,
    'Website & Insights': true,
    'System & Security': true,
  });
  const [globalQuery, setGlobalQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const data = await adminFetch<{ notifications: NotificationItem[]; unreadCount: number }>(
        '/api/admin/notifications'
      );
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // Ignore transient poll errors
    }
  };

  useEffect(() => {
    void loadNotifications();
    const timer = setInterval(() => void loadNotifications(), 20000);
    return () => clearInterval(timer);
  }, []);

  const markAllRead = async () => {
    await adminFetch('/api/admin/notifications/read-all', { method: 'PATCH' });
    void loadNotifications();
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalQuery.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith('CT-')) {
      navigate(`/admin/orders?q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/admin/products?q=${encodeURIComponent(q)}`);
    }
  };

  const SidebarBody = (
    <div className="flex flex-col h-full bg-[#48270F] text-[#EAD2BD]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#713B13]/60 shrink-0">
        <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
          <div className="bg-[#FFFCF8] rounded-lg p-1 shrink-0">
            <img
              src={siteConfig.brand.logoPath}
              alt="Croch3t Things"
              className="h-8 w-auto object-contain"
            />
          </div>
          {!collapsed && (
            <div className="truncate">
              <p className="font-display text-base font-bold text-[#FFFCF8] leading-none">
                Croch3t Things
              </p>
              <p className="text-[10px] uppercase tracking-widest text-[#E9BFA9] mt-0.5">
                Admin Console
              </p>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex p-1.5 rounded-lg hover:bg-[#713B13] text-[#EAD2BD] cursor-pointer"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((i) => !i.perm || hasPermission(i.perm));
          if (visibleItems.length === 0) return null;
          const isOpen = openGroups[group.label] !== false;

          return (
            <div key={group.label}>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() =>
                    setOpenGroups((prev) => ({ ...prev, [group.label]: !isOpen }))
                  }
                  className="w-full px-2.5 pb-1.5 flex items-center justify-between text-[10.5px] uppercase tracking-wider font-semibold text-[#E9BFA9]/75 hover:text-[#FFFCF8] cursor-pointer"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${isOpen ? '' : '-rotate-90'}`}
                  />
                </button>
              )}
              {(isOpen || collapsed) && (
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setMobileOpen(false)}
                        title={item.label}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-[13px] font-medium transition-colors ${
                            isActive
                              ? 'bg-[#713B13] text-[#FFFCF8] shadow-xs'
                              : 'text-[#EAD2BD]/85 hover:bg-[#342014]/60 hover:text-[#FFFCF8]'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#713B13]/60 space-y-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#E9BFA9] hover:bg-[#342014]/60"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          {!collapsed && <span>View Live Storefront</span>}
        </a>
        <button
          type="button"
          onClick={() => void logout().then(() => navigate('/admin/login'))}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#EAD2BD] hover:bg-red-900/40 cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8EDE3] text-[#493426]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{SidebarBody}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#342014]/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 z-20 p-1.5 rounded-lg text-[#FFFCF8]"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarBody}
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#FFFCF8]/95 backdrop-blur-md border-b border-[#E2CBB6] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#48270F] hover:bg-[#EAD2BD]/40 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-[#713B13]/80 hidden sm:block">
                <Link to="/admin" className="hover:underline">
                  Admin
                </Link>{' '}
                / <span>{title}</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#48270F] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <form
              onSubmit={handleGlobalSearch}
              className="hidden md:flex items-center bg-[#F8EDE3] border border-[#DFC2A9] rounded-full px-3 py-1.5 w-52 lg:w-64"
            >
              <Search className="w-3.5 h-3.5 text-[#713B13] mr-2" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search products or CT-..."
                className="w-full bg-transparent text-xs text-[#48270F] focus:outline-none"
              />
            </form>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-full hover:bg-[#F8EDE3] text-[#48270F] cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#713B13] text-[#FFFCF8] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#FFFCF8] border border-[#E2CBB6] shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EAD2BD]">
                    <span className="text-xs font-semibold text-[#48270F]">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] text-[#713B13] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[#493426]/70 py-4 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <Link
                          key={n.id}
                          to={n.link_url || '/admin'}
                          onClick={() => setNotifOpen(false)}
                          className={`block rounded-xl p-2.5 text-xs border ${
                            n.is_read
                              ? 'bg-[#FFFCF8] border-[#EAD2BD]/60'
                              : 'bg-[#F8EDE3] border-[#C99A73]'
                          }`}
                        >
                          <p className="font-semibold text-[#48270F]">{n.title}</p>
                          <p className="text-[#493426]/85 mt-0.5">{n.message}</p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Badge */}
            <Link
              to="/admin/settings"
              className="flex items-center gap-2 rounded-full bg-[#F8EDE3] border border-[#DFC2A9] px-3 py-1.5"
            >
              <div className="w-6 h-6 rounded-full bg-[#713B13] text-[#FFFCF8] text-xs font-bold flex items-center justify-center">
                {admin?.fullName.charAt(0).toUpperCase() || 'A'}
              </div>
              <div className="hidden sm:block text-left leading-none">
                <p className="text-xs font-semibold text-[#48270F]">{admin?.fullName}</p>
                <p className="text-[10px] text-[#713B13] mt-0.5">{admin?.roleName}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
