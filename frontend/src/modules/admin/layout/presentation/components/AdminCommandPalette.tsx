import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Box,
  LayoutGrid,
  Search,
  Settings,
  Shirt,
  ShoppingBag,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import { useAdminProducts } from '@/modules/admin/products';
import { useAdminOrders } from '@/modules/admin/orders';
import { useAdminCustomers } from '@/modules/admin/customers';
import { formatEGP } from '@/core/utils';

interface AdminCommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const WORKSPACE_SHORTCUTS = [
  { label: 'Overview', subtitle: 'KPIs & revenue analytics', to: '/admin', icon: LayoutGrid },
  { label: 'Products', subtitle: 'Manage catalog & variants', to: '/admin/products', icon: Shirt },
  { label: 'Orders', subtitle: 'Fulfill & track customer orders', to: '/admin/orders', icon: ShoppingBag },
  { label: 'Inventory', subtitle: 'Stock levels & low-stock alerts', to: '/admin/inventory', icon: Box },
  { label: 'Customers', subtitle: 'Customer directory & lifetime value', to: '/admin/customers', icon: Users },
  { label: 'Discounts', subtitle: 'Promo codes & usage caps', to: '/admin/discounts', icon: TicketPercent },
  { label: 'Store settings', subtitle: 'Shipping, currency & toggles', to: '/admin/settings', icon: Settings },
];

export function AdminCommandPalette({ open, onClose }: AdminCommandPaletteProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');

  const trimmed = query.trim();

  const { data: productsData, isFetching: loadingProducts } = useAdminProducts(
    { status: 'all', search: trimmed, sort: 'newest', page: 1, limit: 5 },
    open && trimmed.length > 0
  );
  const { data: ordersData, isFetching: loadingOrders } = useAdminOrders(
    { status: 'all', search: trimmed, page: 1, limit: 5 },
    open && trimmed.length > 0
  );
  const { data: customersData, isFetching: loadingCustomers } = useAdminCustomers(
    trimmed,
    open && trimmed.length > 0
  );

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const products = productsData?.data ?? [];
  const orders = ordersData?.data ?? [];
  const customers = (customersData?.data ?? []).slice(0, 5);
  const isSearching = loadingProducts || loadingOrders || loadingCustomers;
  const hasAnyResults = products.length > 0 || orders.length > 0 || customers.length > 0;

  const jumpTo = (to: string) => {
    onClose();
    navigate(to);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search your store"
    >
      <div className="fixed inset-0 bg-[#141414]/35 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative z-10 w-full max-w-[600px] bg-[#FAF8F4] border border-[#E2DFD8] shadow-[0_20px_50px_rgba(20,20,20,0.14)] overflow-hidden">
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 h-13 border-b border-[#E2DFD8] bg-[#F5F3EE]">
          <Search className="w-4 h-4 text-[#73706A] shrink-0" strokeWidth={1.6} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, #VY orders, or customers..."
            className="flex-1 bg-transparent text-[13.5px] text-[#141414] placeholder:text-[#8A857C] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-[#73706A] hover:text-[#141414] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
          )}
          <kbd className="text-[10px] text-[#73706A] bg-[#EAE7E0] px-1.5 py-0.5 rounded font-sans">
            ESC
          </kbd>
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#EFECE6]">
          {!trimmed ? (
            <div className="p-3">
              <p className="px-2.5 pt-1 pb-2 text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium">
                Jump to workspace
              </p>
              <div className="space-y-0.5">
                {WORKSPACE_SHORTCUTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => jumpTo(item.to)}
                      className="w-full px-2.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#EFECE6]/80 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 text-[#5C5954] shrink-0" strokeWidth={1.6} />
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-medium text-[#141414]">{item.label}</p>
                          <p className="text-[11px] text-[#73706A] truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8A857C] shrink-0" strokeWidth={1.6} />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Products Group */}
              {products.length > 0 && (
                <div className="p-3">
                  <p className="px-2.5 pt-1 pb-2 text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium">
                    Products
                  </p>
                  <div className="space-y-0.5">
                    {products.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() =>
                          jumpTo(`/admin/products?search=${encodeURIComponent(product.primary_sku || product.name)}`)
                        }
                        className="w-full px-2.5 py-2 flex items-center justify-between gap-3 text-left hover:bg-[#EFECE6]/80 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Shirt className="w-3.5 h-3.5 text-[#5C5954] shrink-0" strokeWidth={1.6} />
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-medium text-[#141414] truncate">
                              {product.name}
                            </p>
                            <p className="text-[11px] text-[#73706A] font-mono truncate">
                              {product.primary_sku || product.slug} &middot; {product.available_stock} in stock
                            </p>
                          </div>
                        </div>
                        <span className="text-[12px] font-medium text-[#141414] tabular-nums shrink-0">
                          {formatEGP(product.price_minor)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Orders Group */}
              {orders.length > 0 && (
                <div className="p-3">
                  <p className="px-2.5 pt-1 pb-2 text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium">
                    Orders
                  </p>
                  <div className="space-y-0.5">
                    {orders.map((order) => (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() =>
                          jumpTo(`/admin/orders?search=${encodeURIComponent(order.order_number)}`)
                        }
                        className="w-full px-2.5 py-2 flex items-center justify-between gap-3 text-left hover:bg-[#EFECE6]/80 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ShoppingBag className="w-3.5 h-3.5 text-[#5C5954] shrink-0" strokeWidth={1.6} />
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-medium text-[#141414] truncate">
                              <span className="font-mono">#{order.order_number}</span> &middot;{' '}
                              {order.customer_name}
                            </p>
                            <p className="text-[11px] text-[#73706A] truncate">
                              {order.customer_email} &middot; {order.fulfillment_status}
                            </p>
                          </div>
                        </div>
                        <span className="text-[12px] font-medium text-[#141414] tabular-nums shrink-0">
                          {formatEGP(order.total_minor)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Customers Group */}
              {customers.length > 0 && (
                <div className="p-3">
                  <p className="px-2.5 pt-1 pb-2 text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium">
                    Customers
                  </p>
                  <div className="space-y-0.5">
                    {customers.map((customer) => (
                      <button
                        key={customer.id}
                        type="button"
                        onClick={() =>
                          jumpTo(`/admin/customers?search=${encodeURIComponent(customer.email)}`)
                        }
                        className="w-full px-2.5 py-2 flex items-center justify-between gap-3 text-left hover:bg-[#EFECE6]/80 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Users className="w-3.5 h-3.5 text-[#5C5954] shrink-0" strokeWidth={1.6} />
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-medium text-[#141414] truncate">
                              {customer.full_name}
                            </p>
                            <p className="text-[11px] text-[#73706A] truncate">
                              {customer.email} &middot; {customer.orders_count}{' '}
                              {customer.orders_count === 1 ? 'order' : 'orders'}
                            </p>
                          </div>
                        </div>
                        <span className="text-[12px] font-medium text-[#141414] tabular-nums shrink-0">
                          {formatEGP(customer.total_spent_minor)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty / Loading State */}
              {!hasAnyResults && (
                <div className="px-6 py-10 text-center text-[12.5px] text-[#73706A]">
                  {isSearching
                    ? `Searching store for "${trimmed}"…`
                    : `No products, orders, or customers matched "${trimmed}".`}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2.5 border-t border-[#E2DFD8] bg-[#F5F3EE] flex items-center justify-between text-[10.5px] text-[#73706A]">
          <span>Live search across Products, Orders &amp; Customers</span>
          <span>Press &#8984;K / Ctrl+K anytime</span>
        </div>
      </div>
    </div>
  );
}
