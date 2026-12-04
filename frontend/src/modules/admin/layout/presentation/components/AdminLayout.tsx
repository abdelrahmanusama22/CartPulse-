import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Box,
  CheckCircle2,
  ChevronRight,
  LayoutGrid,
  LogOut,
  Search,
  Settings,
  Shirt,
  ShoppingBag,
  TicketPercent,
  Users,
} from 'lucide-react';
import { useStaffAuth } from '@/modules/admin/auth';
import { useAdminOrders } from '@/modules/admin/orders';
import { useAdminOverview } from '@/modules/admin/dashboard';
import { AdminCommandPalette } from './AdminCommandPalette';

interface AdminLayoutProps {
  breadcrumb: string;
  children: ReactNode;
  onGlobalSearch?: (query: string) => void;
}

const RAIL_ITEMS = [
  { id: 'overview', label: 'Overview', to: '/admin', icon: LayoutGrid },
  { id: 'products', label: 'Products', to: '/admin/products', icon: Shirt },
  { id: 'orders', label: 'Orders', to: '/admin/orders', icon: ShoppingBag },
  { id: 'inventory', label: 'Inventory', to: '/admin/inventory', icon: Box },
  { id: 'customers', label: 'Customers', to: '/admin/customers', icon: Users },
  { id: 'discounts', label: 'Discounts', to: '/admin/discounts', icon: TicketPercent },
];

export function AdminLayout({ breadcrumb, children, onGlobalSearch }: AdminLayoutProps) {
  const { staff, isLoadingStaff, logoutStaff } = useStaffAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const { data: orderSummaryData } = useAdminOrders(
    { status: 'all', search: '', page: 1, limit: 1 },
    Boolean(staff)
  );
  const { data: overviewData } = useAdminOverview(30, Boolean(staff));

  const unfulfilledCount =
    overviewData?.unfulfilled_orders_count ?? orderSummaryData?.counts.to_fulfill ?? 0;
  const lowStockCount = overviewData?.low_stock_products_count ?? 0;
  const alertCount = (unfulfilledCount > 0 ? 1 : 0) + (lowStockCount > 0 ? 1 : 0);

  // Global Cmd+K / Ctrl+K shortcut for Admin Command Search
  useEffect(() => {
    if (!staff) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNotificationsOpen(false);
        setMenuOpen(false);
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [staff]);

  // Keep prop signature used cleanly for pages that still pass onGlobalSearch
  void onGlobalSearch;

  if (isLoadingStaff) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] flex items-center justify-center text-[11px] uppercase tracking-[0.16em] text-[#73706A]">
        Verifying staff session…
      </div>
    );
  }

  if (!staff) {
    return <Navigate to="/admin/login" replace />;
  }

  const initials = staff.user.full_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'VA';

  const isActiveItem = (id: string) => {
    const tab = new URLSearchParams(location.search).get('tab');
    if (id === 'products') return location.pathname.startsWith('/admin/products');
    if (id === 'orders') return location.pathname.startsWith('/admin/orders');
    if (id === 'inventory') return location.pathname.startsWith('/admin/inventory');
    if (id === 'customers') return location.pathname.startsWith('/admin/customers');
    if (id === 'discounts') return location.pathname.startsWith('/admin/discounts');
    if (id === 'settings') return location.pathname.startsWith('/admin/settings');
    if (id === 'overview') return location.pathname === '/admin' && !tab;
    return location.pathname === '/admin' && tab === id;
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutStaff();
      navigate('/admin/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F5F3EE] text-[#141414]">
      {/* Slim Left Icon Rail */}
      <aside className="w-[68px] shrink-0 bg-[#EFECE6] border-r border-[#E2DFD8] flex flex-col items-center justify-between py-4 select-none">
        <div className="flex flex-col items-center w-full">
          {/* Top Monogram */}
          <Link
            to="/admin"
            aria-label="VAYRO Store Admin"
            className="w-10 h-10 flex items-center justify-center font-bold text-[22px] tracking-[-0.06em] text-[#141414] mb-6"
          >
            V
          </Link>

          {/* Main Navigation Icons */}
          <nav aria-label="Admin workspace navigation" className="flex flex-col items-center gap-2 w-full px-2">
            {RAIL_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActiveItem(item.id);
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  title={item.label}
                  aria-label={item.label}
                  className={`relative w-12 h-11 rounded-lg flex items-center justify-center transition-all ${
                    active
                      ? 'bg-white text-[#2B44B8] shadow-[0_1px_2px_rgba(20,20,20,0.06)]'
                      : 'text-[#5C5954] hover:bg-[#E5E2DB] hover:text-[#141414]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.7} />
                  {item.id === 'orders' && unfulfilledCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#141414] text-[#F5F3EE] text-[9px] font-semibold flex items-center justify-center tabular-nums">
                      {unfulfilledCount}
                    </span>
                  )}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 w-1 h-1 rounded-full bg-[#2B44B8]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Settings Icon */}
        <div className="w-full px-2 pt-4 border-t border-[#E2DFD8] flex flex-col items-center">
          <Link
            to="/admin/settings"
            title="Store settings"
            aria-label="Store settings"
            className={`relative w-12 h-11 rounded-lg flex items-center justify-center transition-colors ${
              isActiveItem('settings')
                ? 'bg-white text-[#2B44B8] shadow-[0_1px_2px_rgba(20,20,20,0.06)]'
                : 'text-[#5C5954] hover:bg-[#E5E2DB] hover:text-[#141414]'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" strokeWidth={1.65} />
            {isActiveItem('settings') && (
              <span
                aria-hidden="true"
                className="absolute right-1.5 w-1 h-1 rounded-full bg-[#2B44B8]"
              />
            )}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Header Bar */}
        <header className="h-14 px-6 sm:px-8 border-b border-[#E2DFD8] bg-[#F5F3EE] flex items-center justify-between gap-4">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-[12px]">
            <Link to="/admin" className="text-[#73706A] hover:text-[#141414] transition-colors">
              Workspace
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#A5A096]" strokeWidth={1.6} />
            <span className="font-medium text-[#141414]">{breadcrumb}</span>
          </div>

          {/* Right Controls: Command Search, Live Notifications, Staff Avatar */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen(false);
                setMenuOpen(false);
                setCommandOpen(true);
              }}
              aria-label="Search your store"
              className="hidden md:flex items-center justify-between gap-3 w-56 h-8 px-2.5 bg-transparent border border-[#E2DFD8]/80 hover:border-[#C9C5BC] hover:bg-white/70 rounded-md text-[12px] text-[#8A857C] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[#73706A] shrink-0" strokeWidth={1.6} />
                <span>Search your store...</span>
              </span>
              <kbd className="text-[10px] text-[#8A857C] bg-[#EAE7E0] px-1.5 py-0.5 rounded font-sans shrink-0">
                &#8984;K
              </kbd>
            </button>

            {/* Live Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setNotificationsOpen((v) => !v);
                }}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                className="relative p-1.5 text-[#5C5954] hover:text-[#141414] transition-colors cursor-pointer"
              >
                <Bell className="w-[17px] h-[17px]" strokeWidth={1.6} />
                {alertCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#2B44B8]"
                  />
                )}
              </button>

              {notificationsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setNotificationsOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 z-30 bg-white border border-[#E2DFD8] rounded-lg shadow-[0_8px_24px_rgba(20,20,20,0.08)] overflow-hidden text-[12px]">
                    <div className="px-4 py-3 border-b border-[#EFECE6] flex items-center justify-between">
                      <span className="font-semibold text-[#141414]">Notifications</span>
                      <span className="text-[10px] uppercase tracking-[0.12em] text-[#73706A]">
                        {alertCount} active
                      </span>
                    </div>

                    {alertCount === 0 ? (
                      <div className="px-4 py-6 text-center text-[#73706A]">
                        <CheckCircle2
                          className="w-5 h-5 text-[#2F6A4A] mx-auto mb-2"
                          strokeWidth={1.6}
                        />
                        <p className="text-[12px] font-medium text-[#141414]">All caught up</p>
                        <p className="text-[11px] mt-0.5">
                          No unfulfilled orders or low-stock alerts right now.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#EFECE6]">
                        {unfulfilledCount > 0 && (
                          <Link
                            to="/admin/orders"
                            onClick={() => setNotificationsOpen(false)}
                            className="px-4 py-3.5 flex items-start justify-between gap-3 hover:bg-[#F5F3EE] transition-colors"
                          >
                            <div className="flex items-start gap-2.5">
                              <ShoppingBag
                                className="w-4 h-4 text-[#2B44B8] mt-0.5 shrink-0"
                                strokeWidth={1.6}
                              />
                              <div>
                                <p className="font-medium text-[#141414]">
                                  {unfulfilledCount}{' '}
                                  {unfulfilledCount === 1
                                    ? 'unfulfilled order waiting'
                                    : 'unfulfilled orders waiting'}
                                </p>
                                <p className="text-[11px] text-[#73706A] mt-0.5">
                                  Review and mark ready for dispatch.
                                </p>
                              </div>
                            </div>
                            <ArrowRight
                              className="w-3.5 h-3.5 text-[#8A857C] mt-1 shrink-0"
                              strokeWidth={1.6}
                            />
                          </Link>
                        )}

                        {lowStockCount > 0 && (
                          <Link
                            to="/admin/inventory"
                            onClick={() => setNotificationsOpen(false)}
                            className="px-4 py-3.5 flex items-start justify-between gap-3 hover:bg-[#F5F3EE] transition-colors"
                          >
                            <div className="flex items-start gap-2.5">
                              <AlertTriangle
                                className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0"
                                strokeWidth={1.6}
                              />
                              <div>
                                <p className="font-medium text-[#141414]">
                                  {lowStockCount}{' '}
                                  {lowStockCount === 1 ? 'low-stock item' : 'low-stock items'}
                                </p>
                                <p className="text-[11px] text-[#73706A] mt-0.5">
                                  Restock variants before they sell out.
                                </p>
                              </div>
                            </div>
                            <ArrowRight
                              className="w-3.5 h-3.5 text-[#8A857C] mt-1 shrink-0"
                              strokeWidth={1.6}
                            />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <span className="h-4 w-px bg-[#DFDCD4]" />

            {/* Staff Initials Avatar & Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Staff account menu"
                aria-expanded={menuOpen}
                className="w-8 h-8 rounded-full bg-[#DDD9D0] hover:bg-[#D2CEC3] text-[#5A5751] text-[11px] font-semibold flex items-center justify-center transition-colors cursor-pointer"
              >
                {initials}
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 z-30 bg-white border border-[#E2DFD8] rounded-lg shadow-[0_8px_24px_rgba(20,20,20,0.08)] py-1.5 text-[12px]">
                    <div className="px-3.5 py-2.5 border-b border-[#EFECE6]">
                      <p className="font-medium text-[#141414] truncate">{staff.user.full_name}</p>
                      <p className="text-[11px] text-[#73706A] truncate mt-0.5">{staff.user.email}</p>
                      <span className="inline-block mt-1.5 text-[9px] uppercase tracking-[0.14em] font-medium px-2 py-0.5 bg-[#EFECE6] text-[#141414] rounded">
                        {staff.role}
                      </span>
                    </div>

                    <Link
                      to="/"
                      onClick={() => setMenuOpen(false)}
                      className="px-3.5 py-2 flex items-center justify-between text-[#5A5751] hover:bg-[#F5F3EE] hover:text-[#141414]"
                    >
                      <span>View storefront</span>
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                    </Link>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="w-full px-3.5 py-2 flex items-center gap-2 text-left text-[#991B1B] hover:bg-[#F5F3EE] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
                      <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-6 sm:px-8 lg:px-10 py-7 max-w-[1260px] w-full mx-auto">
          {children}
        </main>

        {/* Bottom Admin Footer Strip */}
        <footer className="px-6 sm:px-8 lg:px-10 py-4 border-t border-[#E2DFD8] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#73706A] max-w-[1260px] w-full mx-auto">
          <div className="flex items-center gap-2">
            <span className="font-semibold tracking-[0.06em] text-[#141414]">VAYRO</span>
            <span>/</span>
            <span>Store admin</span>
          </div>
          <p>Made for your next chapter.</p>
        </footer>
      </div>

      <AdminCommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  );
}
