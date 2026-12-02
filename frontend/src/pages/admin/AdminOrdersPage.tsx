import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import {
  useAdminOrderDetail,
  useAdminOrders,
  useUpdateAdminOrderStatus,
  type FulfillmentStatus,
  type PaymentStatus,
} from '../../api/cart';
import { useVerifyAdminChain, type ChainVerificationResult } from '../../api/adminLedger';
import { extractErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { LedgerProofPanel } from '../../components/admin/LedgerProofPanel';
import { LedgerChainModal } from '../../components/admin/LedgerChainModal';
import { formatEGP } from '../../lib/format';

type OrderTab = 'all' | FulfillmentStatus;

const TABS: { id: OrderTab; label: string }[] = [
  { id: 'all', label: 'All orders' },
  { id: 'unfulfilled', label: 'Unfulfilled' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

const NEXT_FULFILLMENT_STEP: Partial<
  Record<FulfillmentStatus, { status: FulfillmentStatus; label: string }>
> = {
  unfulfilled: { status: 'processing', label: 'Mark as processing' },
  processing: { status: 'shipped', label: 'Mark as shipped' },
  shipped: { status: 'delivered', label: 'Mark as delivered' },
};

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function AdminOrdersPage() {
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') ?? '';
  const [statusTab, setStatusTab] = useState<OrderTab>('all');
  const [search, setSearch] = useState(urlSearch);
  const [page, setPage] = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [chainModalOpen, setChainModalOpen] = useState(false);
  const [chainResult, setChainResult] = useState<ChainVerificationResult | null>(null);
  const [chainError, setChainError] = useState<string | null>(null);

  const verifyChainMutation = useVerifyAdminChain();

  useEffect(() => {
    if (urlSearch) {
      setSearch(urlSearch);
      setPage(1);
    }
  }, [urlSearch]);

  const { data, isLoading, isError, error, refetch } = useAdminOrders({
    status: statusTab,
    search,
    page,
    limit: 20,
  });

  const { data: orderDetail, isLoading: isLoadingDetail } = useAdminOrderDetail(selectedOrderId);
  const updateStatusMutation = useUpdateAdminOrderStatus();

  const orders = data?.data ?? [];
  const counts = data?.counts ?? {
    total: 0,
    to_fulfill: 0,
    processing: 0,
    on_the_way: 0,
    delivered: 0,
    cancelled: 0,
  };

  const handleExportCSV = () => {
    const headers = ['Order Number', 'Customer', 'Email', 'Date', 'Payment', 'Fulfillment', 'Total (EGP)'];
    const csvRows = orders.map((o) => [
      `"#${o.order_number}"`,
      `"${o.customer_name.replace(/"/g, '""')}"`,
      `"${o.customer_email.replace(/"/g, '""')}"`,
      `"${o.created_at}"`,
      o.payment_status,
      o.fulfillment_status,
      (o.total_minor / 100).toFixed(2),
    ]);
    const csv = [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vayro-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleStatusUpdate = async (params: {
    fulfillmentStatus?: FulfillmentStatus;
    paymentStatus?: PaymentStatus;
    note?: string;
  }) => {
    if (!selectedOrderId) return;
    setActionError(null);
    try {
      await updateStatusMutation.mutateAsync({
        orderId: selectedOrderId,
        ...params,
      });
    } catch (err) {
      setActionError(extractErrorMessage(err));
    }
  };

  const handleVerifyChain = async () => {
    setChainModalOpen(true);
    setChainError(null);
    try {
      const res = await verifyChainMutation.mutateAsync();
      setChainResult(res);
    } catch (err) {
      setChainError(extractErrorMessage(err));
    }
  };

  return (
    <AdminLayout
      breadcrumb="Orders"
      onGlobalSearch={(q) => {
        setSearch(q);
        setPage(1);
      }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
            From your store to their door
          </p>
          <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight text-[#141414]">
            Orders
          </h1>
          <p className="text-[12.5px] text-[#73706A] mt-1">
            Keep every order moving, one detail at a time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleVerifyChain()}
            disabled={verifyChainMutation.isPending}
            className="h-9 px-3.5 bg-white border border-[#E2DFD8] hover:border-[#3B4FE4] hover:text-[#3B4FE4] disabled:opacity-50 rounded-md text-[12px] font-medium text-[#141414] inline-flex items-center gap-2 transition-colors w-fit cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#3B4FE4]" strokeWidth={1.7} />
            <span>{verifyChainMutation.isPending ? 'Verifying chain…' : 'Verify Chain'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={orders.length === 0}
            className="h-9 px-3.5 bg-white border border-[#E2DFD8] hover:border-[#141414] disabled:opacity-50 rounded-md text-[12px] font-medium text-[#141414] inline-flex items-center gap-2 transition-colors w-fit cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Export orders</span>
          </button>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="mt-6 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => {
            setStatusTab('unfulfilled');
            setPage(1);
          }}
          className="bg-white border border-[#E6E3DC] hover:border-[#141414] rounded-xl px-5 py-5 flex items-center justify-between text-left transition-colors cursor-pointer"
        >
          <span className="text-[12.5px] text-[#5C5954]">To fulfill</span>
          <span className="text-[28px] font-semibold tracking-[-0.03em] text-[#141414] tabular-nums">
            {padTwo(counts.to_fulfill)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusTab('processing');
            setPage(1);
          }}
          className="bg-white border border-[#E6E3DC] hover:border-[#141414] rounded-xl px-5 py-5 flex items-center justify-between text-left transition-colors cursor-pointer"
        >
          <span className="text-[12.5px] text-[#5C5954]">Processing</span>
          <span className="text-[28px] font-semibold tracking-[-0.03em] text-[#141414] tabular-nums">
            {padTwo(counts.processing)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusTab('shipped');
            setPage(1);
          }}
          className="bg-white border border-[#E6E3DC] hover:border-[#141414] rounded-xl px-5 py-5 flex items-center justify-between text-left transition-colors cursor-pointer"
        >
          <span className="text-[12.5px] text-[#5C5954]">On the way</span>
          <span className="text-[28px] font-semibold tracking-[-0.03em] text-[#141414] tabular-nums">
            {padTwo(counts.on_the_way)}
          </span>
        </button>
      </div>

      {/* Main Orders White Card */}
      <section className="bg-white border border-[#E6E3DC] rounded-xl overflow-hidden">
        {/* Status Tabs */}
        <div className="px-5 border-b border-[#EFECE6] flex items-center gap-6 overflow-x-auto">
          {TABS.map((tab) => {
            const active = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusTab(tab.id);
                  setPage(1);
                }}
                className={`py-3.5 text-[12px] whitespace-nowrap border-b-2 -mb-px transition-colors cursor-pointer ${
                  active
                    ? 'border-[#141414] text-[#141414] font-medium'
                    : 'border-transparent text-[#73706A] hover:text-[#141414]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Toolbar */}
        <div className="px-5 py-3.5 border-b border-[#EFECE6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="w-3.5 h-3.5 text-[#8A857C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by order number or customer..."
              className="w-full h-9 pl-9 pr-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none"
            />
          </div>

          <span className="text-[12px] text-[#73706A] tabular-nums">
            {data?.pagination.total ?? 0}{' '}
            {(data?.pagination.total ?? 0) === 1 ? 'order' : 'orders'}
          </span>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          {isError ? (
            <div className="p-10 text-center">
              <p className="text-[13px] font-medium text-[#141414]">Could not load orders</p>
              <p className="text-[12px] text-[#73706A] mt-1">{extractErrorMessage(error)}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 px-4 py-2 bg-[#141414] text-[#F5F3EE] rounded-md text-[12px] cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFECE6] bg-[#FAF9F6] text-[11px] font-medium text-[#73706A]">
                  <th className="py-3 pl-5 pr-3">Order</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-3">Fulfillment</th>
                  <th className="py-3 pl-3 pr-5 text-right">Total</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F1EFEA] text-[12.5px]">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-4 pl-5 pr-3">
                        <div className="h-3.5 w-20 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 px-3">
                        <div className="h-3.5 w-28 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 px-3">
                        <div className="h-3.5 w-24 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 px-3">
                        <div className="h-5 w-16 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 px-3">
                        <div className="h-5 w-20 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 pl-3 pr-5 text-right">
                        <div className="h-3.5 w-16 bg-[#EFECE6] rounded ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 px-6 text-center">
                      <Package className="w-7 h-7 text-[#8A857C] mx-auto mb-2.5" strokeWidth={1.4} />
                      <p className="text-[13.5px] font-medium text-[#141414]">No orders yet.</p>
                      <p className="text-[12px] text-[#73706A] mt-1">
                        Orders placed from the VAYRO storefront will appear here in real time.
                      </p>
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => {
                        setActionError(null);
                        setSelectedOrderId(order.id);
                      }}
                      className="hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <td className="py-4 pl-5 pr-3 font-mono font-semibold text-[#141414]">
                        #{order.order_number}
                      </td>
                      <td className="py-4 px-3 text-[#141414]">{order.customer_name}</td>
                      <td className="py-4 px-3 text-[#73706A] tabular-nums">
                        {formatOrderDate(order.created_at)}
                      </td>
                      <td className="py-4 px-3">
                        <PaymentBadge status={order.payment_status} />
                      </td>
                      <td className="py-4 px-3">
                        <FulfillmentBadge status={order.fulfillment_status} />
                      </td>
                      <td className="py-4 pl-3 pr-5 text-right font-semibold text-[#141414] tabular-nums">
                        {formatEGP(order.total_minor)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Order Detail Slide-Over Drawer */}
      {selectedOrderId && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Order details"
        >
          <div
            className="fixed inset-0 bg-[#141414]/40"
            onClick={() => setSelectedOrderId(null)}
          />

          <aside className="relative z-10 w-full max-w-lg bg-[#FAF9F6] h-full flex flex-col border-l border-[#E2DFD8] shadow-2xl">
            {/* Drawer Header */}
            <div className="px-6 py-5 border-b border-[#E8E5DE] flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A]">
                  Order detail
                </p>
                <h2 className="text-[19px] font-semibold font-mono text-[#141414] mt-0.5">
                  {orderDetail ? `#${orderDetail.order_number}` : 'Loading…'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="p-1.5 text-[#73706A] hover:text-[#141414] cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" strokeWidth={1.7} />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {actionError && (
                <div className="border border-[#141414] bg-[#E8E5DE] px-4 py-3 text-[12px] text-[#141414]">
                  {actionError}
                </div>
              )}

              {isLoadingDetail || !orderDetail ? (
                <div className="space-y-4 animate-pulse">
                  <div className="h-20 bg-[#EFECE6] rounded-lg" />
                  <div className="h-32 bg-[#EFECE6] rounded-lg" />
                </div>
              ) : (
                <>
                  {/* Status Pills + Action Controls */}
                  <div className="bg-white border border-[#E6E3DC] rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <PaymentBadge status={orderDetail.payment_status} />
                        <FulfillmentBadge status={orderDetail.fulfillment_status} />
                      </div>
                      <span className="text-[11px] uppercase tracking-[0.1em] text-[#73706A]">
                        {orderDetail.payment_method === 'cod' ? 'Cash on delivery' : 'Card'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {NEXT_FULFILLMENT_STEP[orderDetail.fulfillment_status] && (
                        <button
                          type="button"
                          disabled={updateStatusMutation.isPending}
                          onClick={() =>
                            void handleStatusUpdate({
                              fulfillmentStatus:
                                NEXT_FULFILLMENT_STEP[orderDetail.fulfillment_status]!.status,
                            })
                          }
                          className="h-9 px-3.5 bg-[#141414] hover:bg-[#262626] disabled:opacity-60 text-[#F5F3EE] rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" strokeWidth={1.6} />
                          <span>
                            {NEXT_FULFILLMENT_STEP[orderDetail.fulfillment_status]!.label}
                          </span>
                        </button>
                      )}

                      {orderDetail.payment_status === 'pending' &&
                        orderDetail.fulfillment_status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={updateStatusMutation.isPending}
                            onClick={() =>
                              void handleStatusUpdate({
                                paymentStatus: 'paid',
                                note: 'COD payment collected and confirmed by staff',
                              })
                            }
                            className="h-9 px-3.5 bg-white border border-[#E2DFD8] hover:border-[#141414] text-[#141414] rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" strokeWidth={1.6} />
                            <span>Mark paid</span>
                          </button>
                        )}

                      {orderDetail.fulfillment_status !== 'cancelled' &&
                        orderDetail.fulfillment_status !== 'delivered' && (
                          <button
                            type="button"
                            disabled={updateStatusMutation.isPending}
                            onClick={() =>
                              void handleStatusUpdate({
                                fulfillmentStatus: 'cancelled',
                                paymentStatus:
                                  orderDetail.payment_status === 'paid' ? 'refunded' : undefined,
                                note: 'Order cancelled by staff; inventory restored.',
                              })
                            }
                            className="h-9 px-3.5 bg-white border border-[#E2DFD8] hover:border-rose-700 text-rose-700 rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" strokeWidth={1.6} />
                            <span>Cancel &amp; restock</span>
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Cryptographic Order Ledger Verification */}
                  <LedgerProofPanel orderId={orderDetail.id} />

                  {/* Customer & Address */}
                  <div className="bg-white border border-[#E6E3DC] rounded-lg p-4 space-y-2 text-[12px]">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.6} />
                      <span>Customer &amp; delivery</span>
                    </p>
                    <p className="font-medium text-[#141414]">{orderDetail.customer_name}</p>
                    <p className="text-[#5C5954]">
                      {orderDetail.customer_email} &middot; {orderDetail.customer_phone}
                    </p>
                    {orderDetail.address && (
                      <p className="text-[#5C5954] pt-1">
                        {orderDetail.address.address_line1}
                        {orderDetail.address.address_line2
                          ? `, ${orderDetail.address.address_line2}`
                          : ''}
                        , {orderDetail.address.city}
                        {orderDetail.address.postal_code
                          ? ` ${orderDetail.address.postal_code}`
                          : ''}
                        , {orderDetail.address.country}
                      </p>
                    )}
                  </div>

                  {/* Items Snapshot */}
                  <div className="bg-white border border-[#E6E3DC] rounded-lg p-4">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium mb-3">
                      Line items ({orderDetail.items.length})
                    </p>
                    <ul className="divide-y divide-[#F1EFEA] text-[12px]">
                      {orderDetail.items.map((item) => (
                        <li key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <p className="font-medium text-[#141414]">{item.product_name}</p>
                            <p className="text-[11px] text-[#73706A] font-mono">
                              {item.sku} &middot; {[item.color, item.size].filter(Boolean).join(' / ')}{' '}
                              &times; {item.quantity}
                            </p>
                          </div>
                          <span className="font-medium text-[#141414] tabular-nums">
                            {formatEGP(item.line_total_minor)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 pt-3 border-t border-[#EFECE6] space-y-1.5 text-[12px]">
                      <div className="flex justify-between text-[#5C5954]">
                        <span>Subtotal</span>
                        <span className="tabular-nums">{formatEGP(orderDetail.subtotal_minor)}</span>
                      </div>
                      {orderDetail.discount_minor > 0 && (
                        <div className="flex justify-between text-emerald-700">
                          <span>Discount ({orderDetail.discount_code})</span>
                          <span className="tabular-nums">
                            −{formatEGP(orderDetail.discount_minor)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-[#5C5954]">
                        <span>Shipping</span>
                        <span className="tabular-nums">
                          {orderDetail.shipping_minor === 0
                            ? 'On us'
                            : formatEGP(orderDetail.shipping_minor)}
                        </span>
                      </div>
                      <div className="flex justify-between font-semibold text-[#141414] text-[13px] pt-1.5 border-t border-[#EFECE6]">
                        <span>Total</span>
                        <span className="tabular-nums">{formatEGP(orderDetail.total_minor)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Timeline Events */}
                  <div className="bg-white border border-[#E6E3DC] rounded-lg p-4">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium mb-3 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.6} />
                      <span>Timeline</span>
                    </p>
                    <ul className="space-y-3 text-[12px]">
                      {orderDetail.events.map((ev) => (
                        <li key={ev.id} className="flex items-start gap-2.5">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#5C5954] mt-0.5 shrink-0"
                            strokeWidth={1.6}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[#141414]">{ev.note || ev.event_type}</p>
                            <p className="text-[10.5px] text-[#8A857C]">
                              {formatOrderDate(ev.created_at)}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      <LedgerChainModal
        open={chainModalOpen}
        isLoading={verifyChainMutation.isPending}
        errorText={chainError}
        result={chainResult}
        onClose={() => setChainModalOpen(false)}
        onRerun={() => void handleVerifyChain()}
        onInspectOrder={(orderId) => {
          setChainModalOpen(false);
          setSelectedOrderId(orderId);
          setActionError(null);
        }}
      />
    </AdminLayout>
  );
}

function PaymentBadge({ status }: { status: PaymentStatus }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
        Paid
      </span>
    );
  }
  if (status === 'refunded') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[11px] font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
        Refunded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      Pending
    </span>
  );
}

function FulfillmentBadge({ status }: { status: FulfillmentStatus }) {
  switch (status) {
    case 'unfulfilled':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Unfulfilled
        </span>
      );
    case 'processing':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
          Processing
        </span>
      );
    case 'shipped':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
          Shipped
        </span>
      );
    case 'delivered':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          Delivered
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#EFECE6] text-[#73706A] text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-[#9A958C]" />
          Cancelled
        </span>
      );
  }
}
