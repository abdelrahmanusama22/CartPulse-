import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Search, Users } from 'lucide-react';
import { useAdminCustomers } from '../../api/adminInsights';
import { extractErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { formatEGP } from '../../lib/format';

const AVATAR_TONES = [
  'bg-[#E6E2D8] text-[#5C5954]',
  'bg-[#DFE5F2] text-[#4A5B82]',
  'bg-[#E2EAE1] text-[#45634B]',
  'bg-[#EAE4D9] text-[#6B5D4A]',
];

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'VC'
  );
}

export function AdminCustomersPage() {
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') ?? '';
  const [search, setSearch] = useState(urlSearch);
  const { data, isLoading, isError, error } = useAdminCustomers(search);

  useEffect(() => {
    if (urlSearch) {
      setSearch(urlSearch);
    }
  }, [urlSearch]);

  const customers = data?.data ?? [];
  const total = data?.total ?? customers.length;

  const handleExportCSV = () => {
    const headers = ['Full Name', 'Email', 'City', 'Country', 'Orders', 'Total Spent (EGP)'];
    const rows = customers.map((c) => [
      `"${c.full_name.replace(/"/g, '""')}"`,
      `"${c.email.replace(/"/g, '""')}"`,
      `"${c.city.replace(/"/g, '""')}"`,
      `"${c.country.replace(/"/g, '""')}"`,
      String(c.orders_count),
      (c.total_spent_minor / 100).toFixed(2),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vayro-customers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout breadcrumb="Customers" onGlobalSearch={setSearch}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
            The people behind the orders
          </p>
          <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight text-[#141414]">
            Customers
          </h1>
          <p className="text-[12.5px] text-[#73706A] mt-1">Every name, part of your story.</p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          disabled={customers.length === 0}
          className="h-9 px-3.5 bg-white border border-[#E2DFD8] hover:border-[#141414] disabled:opacity-50 rounded-md text-[12px] font-medium text-[#141414] inline-flex items-center gap-2 transition-colors w-fit cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
          <span>Export customers</span>
        </button>
      </div>

      {/* Main White Container */}
      <section className="mt-6 bg-white border border-[#E6E3DC] rounded-xl p-6">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-6">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="w-3.5 h-3.5 text-[#8A857C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers..."
              className="w-full h-9 pl-9 pr-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none"
            />
          </div>

          <span className="text-[12px] text-[#73706A] tabular-nums">
            {total} {total === 1 ? 'customer' : 'customers'}
          </span>
        </div>

        {/* 2-Column Customer Card Grid */}
        {isError ? (
          <div className="py-12 text-center text-[12.5px] text-[#73706A]">
            {extractErrorMessage(error)}
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-48 border border-[#EFECE6] rounded-xl bg-[#FAF9F6]" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="w-7 h-7 text-[#8A857C] mx-auto mb-2.5" strokeWidth={1.4} />
            <p className="text-[13.5px] font-medium text-[#141414]">No customers yet.</p>
            <p className="text-[12px] text-[#73706A] mt-1">
              Registered storefront accounts and checkout buyers will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customers.map((customer, idx) => (
              <article
                key={customer.id}
                className="border border-[#ECEAE3] hover:border-[#D4D0C8] rounded-xl p-6 flex flex-col items-center text-center transition-colors"
              >
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center text-[12.5px] font-semibold ${
                    AVATAR_TONES[idx % AVATAR_TONES.length]
                  }`}
                >
                  {getInitials(customer.full_name)}
                </div>

                <h2 className="text-[14.5px] font-semibold text-[#141414] mt-3.5">
                  {customer.full_name}
                </h2>
                <p className="text-[11.5px] text-[#8A857C] mt-0.5">{customer.email}</p>
                <p className="text-[11px] text-[#9A958C] mt-1">
                  {customer.city}, {customer.country}
                </p>

                <div className="w-full mt-5 pt-4 border-t border-[#F1EFEA] flex items-center justify-between text-[12px]">
                  <span className="text-[#73706A] tabular-nums">
                    {customer.orders_count}{' '}
                    {customer.orders_count === 1 ? 'order' : 'orders'}
                  </span>
                  <span className="font-semibold text-[#141414] tabular-nums">
                    {formatEGP(customer.total_spent_minor)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
