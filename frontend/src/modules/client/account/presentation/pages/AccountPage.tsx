import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  LogOut,
  MapPin,
  Package,
  Trash2,
} from 'lucide-react';
import { useCustomerAuth } from '@/modules/client/auth';
import { useBag } from '@/modules/client/cart';
import { useAccountOrders } from '../hooks/useAccountOrders';
import { useStorefrontProducts } from '@/modules/client/catalog';
import { formatEGP } from '@/core/utils';
import { getProductPresentation } from '@/modules/client/catalog';
import { EGYPT_CITIES, type SavedAddress } from '../../domain/entities';
import { savedAddressRepository } from '../../di';

type AccountTab = 'orders' | 'saved' | 'address';

export function AccountPage() {
  const { customer, isLoadingCustomer, logoutCustomer } = useCustomerAuth();
  const { wishlistIds, toggleWishlist } = useBag();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AccountTab>('orders');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const [addressForm, setAddressForm] = useState<SavedAddress>({
    first_name: '',
    last_name: '',
    address_line1: '',
    address_line2: '',
    city: 'Cairo',
    postal_code: '',
    phone: '',
  });
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressSaved, setAddressSaved] = useState(false);

  const { data: orders = [], isLoading: isLoadingOrders } = useAccountOrders(Boolean(customer));
  const { data: catalogData } = useStorefrontProducts();

  // Hydrate saved address (falling back to customer name or most recent order address)
  useEffect(() => {
    if (!customer) return;
    const saved = savedAddressRepository.read(customer.id);
    if (saved) {
      setAddressForm(saved);
      return;
    }
    const parts = customer.full_name.trim().split(/\s+/);
    setAddressForm((prev) => ({
      ...prev,
      first_name: prev.first_name || parts[0] || '',
      last_name: prev.last_name || parts.slice(1).join(' ') || '',
    }));
  }, [customer]);

  const savedProducts = useMemo(() => {
    const allProducts = catalogData?.data ?? [];
    if (wishlistIds.length === 0) return [];
    const byId = new Map(allProducts.map((p) => [p.id, p]));
    return wishlistIds
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [catalogData, wishlistIds]);

  if (isLoadingCustomer) {
    return (
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-16 animate-pulse">
        <div className="h-3 w-32 bg-[#E8E5DE] mb-4" />
        <div className="h-10 w-64 bg-[#E8E5DE] mb-8" />
        <div className="h-44 w-full bg-[#E8E5DE]" />
      </div>
    );
  }

  if (!customer) {
    return <Navigate to="/login" replace />;
  }

  const firstName = customer.full_name.trim().split(/\s+/)[0] || customer.full_name;
  const memberSince = new Date(customer.created_at).toLocaleDateString('en-EG', {
    month: 'long',
    year: 'numeric',
  });

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutCustomer();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError(null);
    setAddressSaved(false);

    if (!addressForm.first_name.trim() || !addressForm.last_name.trim()) {
      setAddressError('Please enter both first and last name.');
      return;
    }
    if (!addressForm.address_line1.trim()) {
      setAddressError('Please enter your street address.');
      return;
    }
    if (!addressForm.phone.trim()) {
      setAddressError('Please enter a valid Egypt phone number for courier delivery.');
      return;
    }

    savedAddressRepository.write(
      {
        first_name: addressForm.first_name.trim(),
        last_name: addressForm.last_name.trim(),
        address_line1: addressForm.address_line1.trim(),
        address_line2: addressForm.address_line2.trim(),
        city: addressForm.city || 'Cairo',
        postal_code: addressForm.postal_code.trim(),
        phone: addressForm.phone.trim(),
      },
      customer.id
    );
    setAddressSaved(true);
    window.setTimeout(() => setAddressSaved(false), 3500);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="pb-8 text-[11px] text-[#73706A]">
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/" className="hover:text-[#141414] transition-colors">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[#141414]">Account</li>
        </ol>
      </nav>

      {/* Editorial Account Header */}
      <div className="pb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2.5">
            Customer account
          </p>
          <h1 className="text-[34px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#141414]">
            Hello, {firstName}.
          </h1>
          <p className="text-[12.5px] text-[#73706A] mt-2">
            {customer.email} &middot; Member since {memberSince}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex items-center gap-2 px-4 h-10 border border-[#D8D4CC] hover:border-[#141414] text-[12px] font-medium text-[#141414] transition-colors w-fit cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
          <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
        </button>
      </div>

      {/* Section Tabs */}
      <div
        role="tablist"
        aria-label="Account sections"
        className="border-y border-[#E2DFD8] flex items-center gap-7 overflow-x-auto no-scrollbar"
      >
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'saved', label: `Saved pieces (${savedProducts.length})`, icon: Heart },
            { id: 'address', label: 'Saved address', icon: MapPin },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap py-3.5 text-[12px] border-b-[1.5px] -mb-px transition-colors cursor-pointer ${
                active
                  ? 'text-[#141414] font-medium border-[#141414]'
                  : 'text-[#73706A] hover:text-[#141414] border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div className="py-10">
        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <>
            {isLoadingOrders ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-24 bg-[#E8E5DE]" />
                <div className="h-24 bg-[#E8E5DE]" />
              </div>
            ) : orders.length === 0 ? (
              <div className="border border-[#E2DFD8] bg-[#E8E5DE]/45 px-6 py-14 text-center">
                <Package className="w-6 h-6 text-[#73706A] mx-auto mb-3" strokeWidth={1.4} />
                <p className="text-[14px] font-medium text-[#141414]">No orders yet.</p>
                <p className="text-[12px] text-[#73706A] mt-1.5 max-w-md mx-auto">
                  Your VAYRO order history and live delivery status will appear here after your
                  first order.
                </p>
                <Link
                  to="/shop"
                  className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] text-[#F5F3EE] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#262626] transition-colors"
                >
                  <span>Explore the everyday edit</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  const pieceCount = order.items.reduce((s, it) => s + it.quantity, 0);

                  return (
                    <div key={order.id} className="border border-[#E2DFD8] bg-[#FAF8F4]">
                      <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono font-semibold text-[14px] text-[#141414]">
                              #{order.order_number}
                            </span>
                            <span className="text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 bg-[#E8E5DE] text-[#141414] font-medium">
                              {order.fulfillment_status}
                            </span>
                            <span className="text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 border border-[#D8D4CC] text-[#5C5954]">
                              {order.payment_status}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#73706A]">
                            {new Date(order.created_at).toLocaleDateString('en-EG', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}{' '}
                            &middot; {pieceCount} {pieceCount === 1 ? 'piece' : 'pieces'} &middot;{' '}
                            {order.payment_method === 'cod' ? 'Cash on delivery' : 'Card'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-5">
                          <span className="text-[14px] font-semibold text-[#141414] tabular-nums">
                            {formatEGP(order.total_minor)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1 text-[12px] text-[#5C5954] hover:text-[#141414] transition-colors cursor-pointer"
                          >
                            <span>{isExpanded ? 'Hide details' : 'Details'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.6} />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.6} />
                            )}
                          </button>
                          <Link
                            to={`/checkout/success/${encodeURIComponent(order.order_number)}`}
                            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#141414] hover:opacity-70"
                          >
                            <span>Receipt</span>
                            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                          </Link>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="border-t border-[#E2DFD8] bg-[#F5F3EE] px-5 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
                          {/* Item Breakdown */}
                          <div className="lg:col-span-8">
                            <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium mb-3">
                              Items
                            </p>
                            <div className="divide-y divide-[#E2DFD8] border-y border-[#E2DFD8]">
                              {order.items.map((item) => (
                                <div
                                  key={item.id}
                                  className="py-3 flex items-center justify-between gap-4 text-[12.5px]"
                                >
                                  <div className="min-w-0">
                                    <p className="font-medium text-[#141414] truncate">
                                      {item.product_name}
                                    </p>
                                    <p className="text-[11px] text-[#73706A]">
                                      {[item.color, item.size ? `Size ${item.size}` : null]
                                        .filter(Boolean)
                                        .join(' / ')}{' '}
                                      &middot; Qty {item.quantity} &middot;{' '}
                                      <span className="font-mono">{item.sku}</span>
                                    </p>
                                  </div>
                                  <span className="font-medium text-[#141414] tabular-nums shrink-0">
                                    {formatEGP(item.line_total_minor)}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="mt-3 space-y-1 text-[12px] text-[#73706A]">
                              <div className="flex justify-between">
                                <span>Subtotal</span>
                                <span className="tabular-nums text-[#141414]">
                                  {formatEGP(order.subtotal_minor)}
                                </span>
                              </div>
                              {order.discount_minor > 0 && (
                                <div className="flex justify-between text-[#2F6A4A]">
                                  <span>
                                    Discount{order.discount_code ? ` (${order.discount_code})` : ''}
                                  </span>
                                  <span className="tabular-nums">
                                    &minus;{formatEGP(order.discount_minor)}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between">
                                <span>Shipping</span>
                                <span className="tabular-nums text-[#141414]">
                                  {order.shipping_minor === 0
                                    ? 'On us'
                                    : formatEGP(order.shipping_minor)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Delivery Address */}
                          <div className="lg:col-span-4 lg:border-l lg:border-[#E2DFD8] lg:pl-6">
                            <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium mb-3">
                              Delivery address
                            </p>
                            {order.address ? (
                              <div className="text-[12.5px] leading-relaxed text-[#5A5751] space-y-0.5">
                                <p className="font-medium text-[#141414]">
                                  {order.address.first_name} {order.address.last_name}
                                </p>
                                <p>{order.address.address_line1}</p>
                                {order.address.address_line2 && (
                                  <p>{order.address.address_line2}</p>
                                )}
                                <p>
                                  {order.address.city}
                                  {order.address.postal_code ? `, ${order.address.postal_code}` : ''}
                                  , {order.address.country}
                                </p>
                                <p className="pt-1 text-[#73706A]">{order.address.phone}</p>
                              </div>
                            ) : (
                              <p className="text-[12px] text-[#73706A]">
                                {order.customer_name} &middot; {order.customer_phone}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 2: SAVED PIECES (WISHLIST) */}
        {activeTab === 'saved' && (
          <>
            {savedProducts.length === 0 ? (
              <div className="border border-[#E2DFD8] bg-[#E8E5DE]/45 px-6 py-14 text-center">
                <Heart className="w-6 h-6 text-[#73706A] mx-auto mb-3" strokeWidth={1.4} />
                <p className="text-[14px] font-medium text-[#141414]">No saved pieces yet.</p>
                <p className="text-[12px] text-[#73706A] mt-1.5 max-w-md mx-auto">
                  Tap the heart icon on any VAYRO garment to bookmark it here for later.
                </p>
                <Link
                  to="/shop"
                  className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] text-[#F5F3EE] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#262626] transition-colors"
                >
                  <span>Browse the edit</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {savedProducts.map((product) => {
                  const presentation = getProductPresentation(product);
                  return (
                    <article
                      key={product.id}
                      className="border border-[#E2DFD8] bg-[#FAF8F4] flex flex-col"
                    >
                      <Link
                        to={`/products/${product.slug}`}
                        className="block aspect-[3/4] bg-[#DCDAD5] overflow-hidden"
                      >
                        <img
                          src={presentation.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover object-center hover:scale-[1.03] transition-transform duration-500"
                        />
                      </Link>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <Link
                              to={`/products/${product.slug}`}
                              className="text-[13px] font-medium text-[#141414] hover:underline truncate"
                            >
                              {product.name}
                            </Link>
                            <span className="text-[12.5px] font-medium text-[#141414] tabular-nums shrink-0">
                              {formatEGP(product.price_minor)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#73706A] mt-0.5 truncate">
                            {presentation.subtitle}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E2DFD8]">
                          <Link
                            to={`/products/${product.slug}`}
                            className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#141414] hover:opacity-70 transition-opacity"
                          >
                            <span>View piece</span>
                            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            className="inline-flex items-center gap-1 text-[11px] text-[#73706A] hover:text-[#991B1B] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" strokeWidth={1.6} />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 3: SAVED ADDRESS */}
        {activeTab === 'address' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-3">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium">
                Default Egypt address
              </p>
              <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-[#141414]">
                Faster checkout, every time.
              </h2>
              <p className="text-[13px] leading-relaxed text-[#73706A]">
                Save your preferred Cairo or Egypt delivery address here. We&rsquo;ll automatically
                prefill these details when you head to checkout.
              </p>
            </div>

            <form
              onSubmit={handleSaveAddress}
              noValidate
              className="lg:col-span-8 border border-[#E2DFD8] bg-[#FAF8F4] p-6 sm:p-8 space-y-5"
            >
              {addressError && (
                <div
                  role="alert"
                  className="border border-[#141414] bg-[#E8E5DE] px-4 py-3 text-[12px] text-[#141414]"
                >
                  {addressError}
                </div>
              )}

              {addressSaved && (
                <div
                  role="status"
                  className="border border-[#2F6A4A]/40 bg-[#EDF3EE] px-4 py-3 text-[12px] text-[#2F6A4A] flex items-center gap-2"
                >
                  <Check className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                  <span>Default delivery address saved. It will auto-fill at checkout.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="addr-first" className="block text-[11px] text-[#5C5954] mb-1.5">
                    First name
                  </label>
                  <input
                    id="addr-first"
                    type="text"
                    value={addressForm.first_name}
                    onChange={(e) =>
                      setAddressForm((prev) => ({ ...prev, first_name: e.target.value }))
                    }
                    placeholder="Nour"
                    className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="addr-last" className="block text-[11px] text-[#5C5954] mb-1.5">
                    Last name
                  </label>
                  <input
                    id="addr-last"
                    type="text"
                    value={addressForm.last_name}
                    onChange={(e) =>
                      setAddressForm((prev) => ({ ...prev, last_name: e.target.value }))
                    }
                    placeholder="Ahmed"
                    className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="addr-line1" className="block text-[11px] text-[#5C5954] mb-1.5">
                  Street address
                </label>
                <input
                  id="addr-line1"
                  type="text"
                  value={addressForm.address_line1}
                  onChange={(e) =>
                    setAddressForm((prev) => ({ ...prev, address_line1: e.target.value }))
                  }
                  placeholder="24 Sample Street, Maadi"
                  className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="addr-line2" className="block text-[11px] text-[#5C5954] mb-1.5">
                  Apartment, floor, etc. <span className="text-[#8A857C]">(optional)</span>
                </label>
                <input
                  id="addr-line2"
                  type="text"
                  value={addressForm.address_line2}
                  onChange={(e) =>
                    setAddressForm((prev) => ({ ...prev, address_line2: e.target.value }))
                  }
                  placeholder="Building 4, Apt 12"
                  className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="addr-city" className="block text-[11px] text-[#5C5954] mb-1.5">
                    City
                  </label>
                  <select
                    id="addr-city"
                    value={addressForm.city}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] focus:outline-none cursor-pointer"
                  >
                    {EGYPT_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="addr-postal" className="block text-[11px] text-[#5C5954] mb-1.5">
                    Postal code <span className="text-[#8A857C]">(optional)</span>
                  </label>
                  <input
                    id="addr-postal"
                    type="text"
                    value={addressForm.postal_code}
                    onChange={(e) =>
                      setAddressForm((prev) => ({ ...prev, postal_code: e.target.value }))
                    }
                    placeholder="11728"
                    className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="addr-phone" className="block text-[11px] text-[#5C5954] mb-1.5">
                  Phone number
                </label>
                <input
                  id="addr-phone"
                  type="tel"
                  value={addressForm.phone}
                  onChange={(e) => setAddressForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="010 0000 0000"
                  className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] focus:outline-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-4 h-11 px-6 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium transition-colors cursor-pointer"
                >
                  <span>Save default address</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
