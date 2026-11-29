import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Calendar,
  ChevronDown,
  Download,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  useAdminOverview,
  type CategorySales,
  type DailyRevenuePoint,
} from '../../api/adminInsights';
import { extractErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  GarmentIllustration,
  inferGarmentKind,
} from '../../components/admin/GarmentIllustration';
import { formatEGP } from '../../lib/format';

const DONUT_COLORS = ['#3B4FE4', '#8692E8', '#B8BFE9', '#DDD9D0', '#A5A096'];

export function AdminDashboardPage() {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const { data, isLoading, isError, error, refetch } = useAdminOverview(days);

  const handleExportReport = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ['Window (Days)', String(data.days)],
      ['Total Revenue (EGP)', (data.kpis.total_revenue_minor / 100).toFixed(2)],
      ['Orders', String(data.kpis.orders_count)],
      ['Average Order Value (EGP)', (data.kpis.average_order_value_minor / 100).toFixed(2)],
      ['Returning Customers (%)', String(data.kpis.returning_customers_pct)],
      ['Unfulfilled Orders', String(data.unfulfilled_orders_count)],
      ['Low Stock Active Products', String(data.low_stock_products_count)],
      [],
      ['Date', 'Revenue (EGP)', 'Previous Period (EGP)'],
      ...data.daily_revenue.map((pt) => [
        pt.day,
        (pt.revenue_minor / 100).toFixed(2),
        (pt.previous_revenue_minor / 100).toFixed(2),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vayro-overview-${data.days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = data?.kpis;
  const sparkValues = (data?.daily_revenue ?? []).map((p) => p.revenue_minor);

  return (
    <AdminLayout breadcrumb="Overview">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
            Your store, at a glance
          </p>
          <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight text-[#141414]">
            Overview
          </h1>
          <p className="text-[12.5px] text-[#73706A] mt-1">
            A little perspective. A clear next move.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Calendar
              className="w-3.5 h-3.5 text-[#73706A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value) as 7 | 30 | 90)}
              aria-label="Analytics time range"
              className="appearance-none h-9 pl-8 pr-8 bg-white border border-[#E2DFD8] hover:border-[#141414] rounded-md text-[12px] font-medium text-[#141414] focus:outline-none cursor-pointer"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <ChevronDown
              className="w-3.5 h-3.5 text-[#73706A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
          </div>

          <button
            type="button"
            onClick={handleExportReport}
            disabled={!data}
            className="h-9 px-3.5 bg-white border border-[#E2DFD8] hover:border-[#141414] disabled:opacity-50 rounded-md text-[12px] font-medium text-[#141414] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Export report</span>
          </button>
        </div>
      </div>

      {isError ? (
        <div className="mt-6 bg-white border border-[#E6E3DC] rounded-xl p-10 text-center">
          <p className="text-[14px] font-medium text-[#141414]">Could not load analytics overview</p>
          <p className="text-[12px] text-[#73706A] mt-1">{extractErrorMessage(error)}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 h-9 px-4 bg-[#141414] text-[#F5F3EE] rounded-md text-[12px] cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* Status Callout Bar */}
          <div className="bg-[#ECEEE7] border border-[#DCE0D5] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-2.5 text-[#2F4A36]">
              <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
              <span>
                <strong className="font-semibold text-[#141414]">
                  Your store is making moves.
                </strong>{' '}
                <span className="text-[#5C5954]">
                  {data?.unfulfilled_orders_count ?? 0}{' '}
                  {(data?.unfulfilled_orders_count ?? 0) === 1 ? 'order is' : 'orders are'} ready
                  for your attention.
                </span>
              </span>
            </div>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1.5 font-medium text-[#141414] hover:opacity-70 shrink-0"
            >
              <span>View orders</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
            </Link>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total revenue"
              value={isLoading ? '—' : formatEGP(kpis?.total_revenue_minor ?? 0)}
              delta={kpis?.revenue_delta_pct ?? null}
              sparkData={sparkValues}
              to="/admin/orders"
            />
            <KpiCard
              label="Orders"
              value={isLoading ? '—' : String(kpis?.orders_count ?? 0)}
              delta={kpis?.orders_delta_pct ?? null}
              sparkData={sparkValues}
              to="/admin/orders"
            />
            <KpiCard
              label="Average order value"
              value={isLoading ? '—' : formatEGP(kpis?.average_order_value_minor ?? 0)}
              delta={kpis?.aov_delta_pct ?? null}
              sparkData={sparkValues}
              to="/admin/orders"
            />
            <KpiCard
              label="Returning customers"
              value={isLoading ? '—' : `${(kpis?.returning_customers_pct ?? 0).toFixed(1)}%`}
              delta={kpis?.returning_delta_pct ?? null}
              sparkData={sparkValues}
              to="/admin/customers"
            />
          </div>

          {/* Middle 2-Column Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Revenue Over Time (2/3) */}
            <div className="lg:col-span-8 bg-white border border-[#E6E3DC] rounded-xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#141414]">Revenue over time</h2>
                  <p className="text-[11.5px] text-[#8A857C] mt-0.5">
                    Last {days} days &middot; compared to the previous period
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-[#73706A]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#3B4FE4]" />
                    Revenue
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#D0CCC3]" />
                    Previous
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2.5">
                <span className="text-[22px] font-semibold tracking-[-0.025em] text-[#141414] tabular-nums">
                  {formatEGP(kpis?.total_revenue_minor ?? 0)}
                </span>
                {kpis?.revenue_delta_pct !== null && kpis?.revenue_delta_pct !== undefined && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10.5px] font-medium tabular-nums">
                    {kpis.revenue_delta_pct >= 0 ? '↗' : '↘'} {Math.abs(kpis.revenue_delta_pct)}%
                  </span>
                )}
              </div>

              <div className="mt-5">
                <RevenueLineChart points={data?.daily_revenue ?? []} />
              </div>
            </div>

            {/* Sales by Category Donut (1/3) */}
            <div className="lg:col-span-4 bg-white border border-[#E6E3DC] rounded-xl p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#141414]">Sales by category</h2>
                  <p className="text-[11.5px] text-[#8A857C] mt-0.5">
                    What your customers are reaching for.
                  </p>
                </div>
                <Link
                  to="/admin/products"
                  aria-label="Open products"
                  className="text-[#8A857C] hover:text-[#141414]"
                >
                  <ArrowUpRight className="w-4 h-4" strokeWidth={1.6} />
                </Link>
              </div>

              <CategoryDonut categories={data?.sales_by_category ?? []} />
            </div>
          </div>

          {/* Bottom 2-Column Tables Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Recent Orders (2/3) */}
            <div className="lg:col-span-8 bg-white border border-[#E6E3DC] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#EFECE6] flex items-center justify-between">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#141414]">Recent orders</h2>
                  <p className="text-[11.5px] text-[#8A857C]">The latest from your storefront.</p>
                </div>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#141414] hover:opacity-70"
                >
                  <span>View all orders</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[#EFECE6] bg-[#FAF9F6] text-[11px] font-medium text-[#8A857C]">
                      <th className="py-2.5 pl-6 pr-3">Order</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Payment</th>
                      <th className="py-2.5 px-3">Fulfillment</th>
                      <th className="py-2.5 pl-3 pr-6 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFEA]">
                    {(data?.recent_orders ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-[#73706A] text-[12px]">
                          No orders placed yet. Place a test order from the storefront to populate
                          live analytics.
                        </td>
                      </tr>
                    ) : (
                      (data?.recent_orders ?? []).map((order) => (
                        <tr key={order.id} className="hover:bg-[#FAF9F6]">
                          <td className="py-3.5 pl-6 pr-3 font-mono font-semibold text-[#141414]">
                            #{order.order_number}
                          </td>
                          <td className="py-3.5 px-3 text-[#141414]">{order.customer_name}</td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium capitalize ${
                                order.payment_status === 'paid'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : order.payment_status === 'refunded'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  order.payment_status === 'paid'
                                    ? 'bg-emerald-600'
                                    : order.payment_status === 'refunded'
                                      ? 'bg-rose-600'
                                      : 'bg-amber-500'
                                }`}
                              />
                              {order.payment_status}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium capitalize ${
                                order.fulfillment_status === 'delivered'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : order.fulfillment_status === 'unfulfilled'
                                    ? 'bg-amber-50 text-amber-800'
                                    : order.fulfillment_status === 'cancelled'
                                      ? 'bg-[#EFECE6] text-[#73706A]'
                                      : 'bg-indigo-50 text-indigo-700'
                              }`}
                            >
                              {order.fulfillment_status}
                            </span>
                          </td>
                          <td className="py-3.5 pl-3 pr-6 text-right font-semibold text-[#141414] tabular-nums">
                            {formatEGP(order.total_minor)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* The Bestsellers (1/3) */}
            <div className="lg:col-span-4 bg-white border border-[#E6E3DC] rounded-xl p-6">
              <div className="flex items-start justify-between pb-4 border-b border-[#EFECE6]">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#141414]">The bestsellers</h2>
                  <p className="text-[11.5px] text-[#8A857C]">Pieces on repeat.</p>
                </div>
                <Link
                  to="/admin/products"
                  aria-label="Open products"
                  className="text-[#8A857C] hover:text-[#141414]"
                >
                  <ArrowUpRight className="w-4 h-4" strokeWidth={1.6} />
                </Link>
              </div>

              {(data?.bestsellers ?? []).length === 0 ? (
                <p className="py-10 text-center text-[12px] text-[#73706A]">
                  Bestsellers will appear here as orders are completed.
                </p>
              ) : (
                <ul className="divide-y divide-[#F1EFEA] mt-2">
                  {(data?.bestsellers ?? []).map((item, idx) => {
                    const isRealImg =
                      Boolean(item.primary_image_url) &&
                      !item.primary_image_url.startsWith('illustration:') &&
                      !item.primary_image_url.includes('placehold.co');
                    return (
                      <li key={item.product_id} className="py-3.5 flex items-center gap-3">
                        <span className="text-[11px] font-mono text-[#A5A096] w-5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="w-9 h-9 rounded-md bg-[#EFECE6] overflow-hidden shrink-0 flex items-center justify-center">
                          {isRealImg ? (
                            <img
                              src={item.primary_image_url}
                              alt={item.product_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <GarmentIllustration
                              kind={inferGarmentKind(item.product_name)}
                              className="w-6 h-6"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12.5px] font-medium text-[#141414] truncate">
                            {item.product_name}
                          </p>
                          <p className="text-[11px] text-[#8A857C]">{item.units_sold} sold</p>
                        </div>
                        <span className="text-[12px] font-semibold text-[#141414] tabular-nums shrink-0">
                          {formatEGP(item.revenue_minor)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Bottom Stock Check Alert Banner */}
          <div className="bg-[#EFECE6] border border-[#E2DFD8] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#E5E2DB] flex items-center justify-center text-[#5C5954] shrink-0">
                <Box className="w-4 h-4" strokeWidth={1.6} />
              </div>
              <div className="text-[12.5px]">
                <p className="font-semibold text-[#141414]">A quick stock check.</p>
                <p className="text-[#73706A]">
                  {data?.low_stock_products_count ?? 0} active{' '}
                  {(data?.low_stock_products_count ?? 0) === 1 ? 'product has' : 'products have'}{' '}
                  fewer than 10 units left. Keep the good things coming.
                </p>
              </div>
            </div>

            <Link
              to="/admin/inventory"
              className="h-9 px-4 bg-white border border-[#E2DFD8] hover:border-[#141414] rounded-md text-[12px] font-medium text-[#141414] inline-flex items-center gap-2 transition-colors w-fit shrink-0"
            >
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>Manage inventory</span>
            </Link>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function KpiCard({
  label,
  value,
  delta,
  sparkData,
  to,
}: {
  label: string;
  value: string;
  delta: number | null;
  sparkData: number[];
  to: string;
}) {
  const positive = delta === null || delta >= 0;
  return (
    <Link
      to={to}
      className="bg-white border border-[#E6E3DC] hover:border-[#141414] rounded-xl p-5 flex flex-col justify-between transition-colors"
    >
      <div className="flex items-center justify-between text-[11.5px] text-[#73706A]">
        <span>{label}</span>
        <ArrowUpRight className="w-3.5 h-3.5 text-[#A5A096]" strokeWidth={1.6} />
      </div>

      <p className="text-[26px] font-semibold tracking-[-0.03em] text-[#141414] mt-3 tabular-nums">
        {value}
      </p>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="text-[11px] flex items-center gap-1">
          {delta !== null ? (
            <>
              {positive ? (
                <TrendingUp className="w-3 h-3 text-emerald-600" strokeWidth={1.8} />
              ) : (
                <TrendingDown className="w-3 h-3 text-rose-600" strokeWidth={1.8} />
              )}
              <span className={positive ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                {Math.abs(delta)}%
              </span>
              <span className="text-[#8A857C]">vs. previous</span>
            </>
          ) : (
            <span className="text-[#8A857C]">Baseline period</span>
          )}
        </div>

        <MiniSparkline values={sparkData} />
      </div>
    </Link>
  );
}

function MiniSparkline({ values }: { values: number[] }) {
  const pts = values.length >= 2 ? values.slice(-12) : [0, 0, 0, 0];
  const maxVal = Math.max(...pts, 1);
  const w = 54;
  const h = 18;
  const path = pts
    .map((v, i) => {
      const x = (i / Math.max(pts.length - 1, 1)) * w;
      const y = h - (v / maxVal) * (h - 3) - 1.5;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" className="shrink-0">
      <path d={path} stroke="#6E8276" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RevenueLineChart({ points }: { points: DailyRevenuePoint[] }) {
  const safePoints =
    points.length > 0
      ? points
      : [
          { day: '—', revenue_minor: 0, previous_revenue_minor: 0 },
          { day: '—', revenue_minor: 0, previous_revenue_minor: 0 },
        ];

  const width = 620;
  const height = 190;
  const padL = 56;
  const padR = 14;
  const padT = 12;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxMinor = Math.max(
    ...safePoints.map((p) => Math.max(p.revenue_minor, p.previous_revenue_minor)),
    100000
  );

  const toX = (i: number) => padL + (i / Math.max(safePoints.length - 1, 1)) * plotW;
  const toY = (v: number) => padT + plotH - (v / maxMinor) * plotH;

  const curLine = safePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(p.revenue_minor).toFixed(1)}`)
    .join(' ');
  const prevLine = safePoints
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(p.previous_revenue_minor).toFixed(1)}`
    )
    .join(' ');
  const curArea = `${curLine} L${toX(safePoints.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${padL},${(padT + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.33, 0.66, 1].map((f) => Math.round((maxMinor * f) / 100));
  const labelStep = Math.max(1, Math.floor(safePoints.length / 5));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Revenue over time chart">
      <defs>
        <linearGradient id="vayroRevFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B4FE4" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#3B4FE4" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {yTicks.map((egp, idx) => {
        const y = toY(egp * 100);
        return (
          <g key={idx}>
            <line
              x1={padL}
              y1={y}
              x2={width - padR}
              y2={y}
              stroke="#EFECE6"
              strokeWidth="1"
            />
            <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="9.5" fill="#9A958C">
              {egp === 0 ? '0' : `EGP ${egp >= 1000 ? `${Math.round(egp / 1000)}k` : egp}`}
            </text>
          </g>
        );
      })}

      <path d={curArea} fill="url(#vayroRevFill)" />
      <path d={prevLine} fill="none" stroke="#C8C4BC" strokeWidth="1.3" strokeDasharray="3 3" />
      <path d={curLine} fill="none" stroke="#3B4FE4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {safePoints.map((pt, idx) => {
        if (idx % labelStep !== 0 && idx !== safePoints.length - 1) return null;
        const label = pt.day.length === 10 ? pt.day.slice(5) : pt.day;
        return (
          <text
            key={idx}
            x={toX(idx)}
            y={height - 6}
            textAnchor="middle"
            fontSize="9.5"
            fill="#9A958C"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

function CategoryDonut({ categories }: { categories: CategorySales[] }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="pt-4 flex-1 flex flex-col justify-between">
      <div className="relative w-36 h-36 mx-auto my-2 flex items-center justify-center">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#EFECE6" strokeWidth="16" />
          {categories.map((cat, idx) => {
            const len = (cat.percentage / 100) * circumference;
            const seg = (
              <circle
                key={cat.category_name}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                strokeWidth="16"
                strokeDasharray={`${Math.max(len - 2, 0)} ${circumference}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return seg;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[22px] font-semibold text-[#141414] leading-none tabular-nums">
            {categories.length}
          </span>
          <span className="text-[10px] text-[#8A857C] mt-1">categories</span>
        </div>
      </div>

      {categories.length === 0 ? (
        <p className="text-center text-[11.5px] text-[#8A857C] mt-3">No category sales yet.</p>
      ) : (
        <ul className="space-y-2 mt-4 text-[12px]">
          {categories.map((cat, idx) => (
            <li key={cat.category_name} className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[#5C5954]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                />
                <span>{cat.category_name}</span>
              </span>
              <span className="font-semibold text-[#141414] tabular-nums">
                {Math.round(cat.percentage)}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
