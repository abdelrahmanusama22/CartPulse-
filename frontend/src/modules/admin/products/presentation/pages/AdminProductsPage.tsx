import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useAdminCategories, useAdminProducts } from '../../api/adminCatalog';
import { extractErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  GarmentIllustration,
  inferGarmentKind,
} from '../../components/admin/GarmentIllustration';
import { ProductFormModal } from '../../components/admin/ProductFormModal';
import { formatEGP } from '../../lib/format';
import type { AdminProduct } from '../../types/catalog';

type StatusTab = 'all' | 'active' | 'draft' | 'archived';
type AdminSort = 'newest' | 'price_asc' | 'price_desc';

const PAGE_LIMIT = 8;

const COLOR_DOT_MAP: Record<string, string> = {
  chalk: '#EAE6DF',
  black: '#232323',
  ink: '#232323',
  charcoal: '#444444',
  olive: '#6B6E57',
  stone: '#A79B8C',
  cobalt: '#3346B0',
  sand: '#BEB19E',
};

export function AdminProductsPage() {
  const [searchParams] = useSearchParams();
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const [sort, setSort] = useState<AdminSort>('newest');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);

  const { data, isLoading, isError, error, refetch } = useAdminProducts({
    status: statusTab,
    search,
    sort,
    page,
    limit: PAGE_LIMIT,
  });
  const { data: categories = [] } = useAdminCategories();

  const counts = data?.counts ?? { total: 0, active: 0, draft: 0, archived: 0 };
  const pagination = data?.pagination ?? {
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    total_pages: 1,
    has_more: false,
  };

  const rows = useMemo(() => {
    const items = data?.data ?? [];
    if (categoryFilter === 'all') return items;
    return items.filter((p) => p.category_id === categoryFilter);
  }, [data, categoryFilter]);

  const allSelected = rows.length > 0 && rows.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(rows.map((r) => r.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditModal = (product: AdminProduct) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleExportCSV = () => {
    const headers = ['Name', 'SKU', 'Status', 'Available Stock', 'Category', 'Price (EGP)'];
    const csvRows = rows.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      `"${(p.primary_sku || '').replace(/"/g, '""')}"`,
      p.status,
      String(p.available_stock),
      `"${p.category_name.replace(/"/g, '""')}"`,
      (p.price_minor / 100).toFixed(2),
    ]);
    const csv = [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vayro-products.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <AdminLayout
      breadcrumb="Products"
      onGlobalSearch={(q) => {
        setSearch(q);
        setPage(1);
      }}
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
            Your catalog, considered
          </p>
          <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight text-[#141414]">
            Products
          </h1>
          <p className="text-[12.5px] text-[#73706A] mt-1">
            Good pieces. Every detail in its place.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={rows.length === 0}
            className="h-9 px-3.5 bg-white border border-[#E2DFD8] hover:border-[#141414] disabled:opacity-50 rounded-md text-[12px] font-medium text-[#141414] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="h-9 px-4 bg-[#141414] hover:bg-[#262626] rounded-md text-[12px] font-medium text-[#F5F3EE] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Add product</span>
          </button>
        </div>
      </div>

      {/* Summary Stats Strip */}
      <div className="mt-5 mb-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[#73706A]">
        <span>
          <strong className="font-semibold text-[#141414] tabular-nums">{counts.total}</strong> total
          products
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          <strong className="font-semibold text-[#141414] tabular-nums">{counts.active}</strong>{' '}
          active
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#73706A]" />
          <strong className="font-semibold text-[#141414] tabular-nums">{counts.draft}</strong>{' '}
          drafts
        </span>
      </div>

      {/* Main White Card Container */}
      <section className="bg-white border border-[#E6E3DC] rounded-xl overflow-hidden">
        {/* Status Tabs */}
        <div className="px-5 border-b border-[#EFECE6] flex items-center gap-6 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All products', count: counts.total },
              { id: 'active', label: 'Active', count: counts.active },
              { id: 'draft', label: 'Draft', count: counts.draft },
              { id: 'archived', label: 'Archived', count: counts.archived },
            ] as const
          ).map((tab) => {
            const active = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusTab(tab.id);
                  setPage(1);
                }}
                className={`py-3.5 text-[12px] inline-flex items-center gap-2 whitespace-nowrap border-b-2 -mb-px transition-colors cursor-pointer ${
                  active
                    ? 'border-[#141414] text-[#141414] font-medium'
                    : 'border-transparent text-[#73706A] hover:text-[#141414]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="px-1.5 py-0.5 text-[10px] rounded bg-[#F1EFEA] text-[#5C5954] tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search, Filter & Sort Toolbar */}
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
              placeholder="Search by product name or SKU..."
              className="w-full h-9 pl-9 pr-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`h-9 px-3 border rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                filtersOpen || categoryFilter !== 'all'
                  ? 'border-[#141414] bg-[#F5F3EE] text-[#141414]'
                  : 'border-[#E2DFD8] bg-white text-[#141414] hover:border-[#B5B0A6]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Filters</span>
            </button>

            <div className="relative">
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as AdminSort);
                  setPage(1);
                }}
                aria-label="Sort products"
                className="appearance-none h-9 pl-3 pr-8 bg-white border border-[#E2DFD8] hover:border-[#B5B0A6] focus:border-[#141414] rounded-md text-[12px] text-[#141414] focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest first</option>
                <option value="price_asc">Price: Low to high</option>
                <option value="price_desc">Price: High to low</option>
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#73706A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.6}
              />
            </div>
          </div>
        </div>

        {/* Optional Category Filter Bar */}
        {filtersOpen && (
          <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#EFECE6] flex flex-wrap items-center gap-2 text-[11.5px]">
            <span className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] mr-1">
              Category
            </span>
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-[#141414] text-[#F5F3EE] border-[#141414]'
                  : 'bg-white border-[#E2DFD8] text-[#141414] hover:border-[#141414]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#141414] text-[#F5F3EE] border-[#141414]'
                    : 'bg-white border-[#E2DFD8] text-[#141414] hover:border-[#141414]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          {isError ? (
            <div className="p-10 text-center">
              <p className="text-[13px] font-medium text-[#141414]">Could not load products</p>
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
                  <th className="py-3 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all products"
                      className="w-3.5 h-3.5 rounded border-[#D4D0C8] accent-[#141414] cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Product</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Inventory</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3 text-right">Price</th>
                  <th className="py-3 pl-2 pr-5 w-12" aria-label="Actions" />
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F1EFEA] text-[12.5px]">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-4 pl-5 pr-2">
                        <div className="w-3.5 h-3.5 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-[#EFECE6] rounded-md" />
                          <div className="space-y-1.5">
                            <div className="h-3.5 w-36 bg-[#EFECE6] rounded" />
                            <div className="h-2.5 w-20 bg-[#EFECE6] rounded" />
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        <div className="h-5 w-16 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 px-3">
                        <div className="h-3.5 w-20 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 px-3">
                        <div className="h-3.5 w-20 bg-[#EFECE6] rounded" />
                      </td>
                      <td className="py-4 px-3 text-right">
                        <div className="h-3.5 w-16 bg-[#EFECE6] rounded ml-auto" />
                      </td>
                      <td className="py-4 pl-2 pr-5" />
                    </tr>
                  ))
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 px-6 text-center">
                      <p className="text-[13.5px] font-medium text-[#141414]">
                        No products found.
                      </p>
                      <p className="text-[12px] text-[#73706A] mt-1">
                        Try clearing filters or add your first VAYRO piece.
                      </p>
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="mt-4 h-9 px-4 bg-[#141414] text-[#F5F3EE] rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add product</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  rows.map((product) => {
                    const checked = selectedIds.includes(product.id);
                    const colorName = product.variants[0]?.color?.toLowerCase() ?? 'stone';
                    const colorHex = COLOR_DOT_MAP[colorName] ?? '#A79B8C';
                    const isRealImage =
                      Boolean(product.primary_image_url) &&
                      !product.primary_image_url.startsWith('illustration:');

                    return (
                      <tr
                        key={product.id}
                        className="hover:bg-[#FAF9F6] transition-colors group"
                      >
                        <td className="py-3.5 pl-5 pr-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRow(product.id)}
                            aria-label={`Select ${product.name}`}
                            className="w-3.5 h-3.5 rounded border-[#D4D0C8] accent-[#141414] cursor-pointer"
                          />
                        </td>

                        {/* Product Thumb + Name + SKU */}
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded-md bg-[#EFECE6] overflow-hidden shrink-0 flex items-center justify-center">
                              {isRealImage ? (
                                <img
                                  src={product.primary_image_url}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <GarmentIllustration
                                  kind={
                                    product.primary_image_url.startsWith('illustration:')
                                      ? (product.primary_image_url.replace(
                                          'illustration:',
                                          ''
                                        ) as ReturnType<typeof inferGarmentKind>)
                                      : inferGarmentKind(
                                          `${product.name} ${product.category_name}`
                                        )
                                  }
                                  colorHex={colorHex}
                                  className="w-7 h-7"
                                />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="font-medium text-[#141414] truncate">{product.name}</p>
                              <p className="text-[11px] text-[#8A857C] mt-0.5 font-mono">
                                {product.primary_sku || 'NO-SKU'}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Status Pill */}
                        <td className="py-3.5 px-3">
                          <StatusBadge status={product.status} />
                        </td>

                        {/* Inventory */}
                        <td className="py-3.5 px-3">
                          <InventoryIndicator stock={product.available_stock} />
                        </td>

                        {/* Category */}
                        <td className="py-3.5 px-3 text-[#5C5954]">{product.category_name}</td>

                        {/* Price */}
                        <td className="py-3.5 px-3 text-right font-semibold text-[#141414] tabular-nums">
                          {formatEGP(product.price_minor)}
                        </td>

                        {/* Edit Button */}
                        <td className="py-3.5 pl-2 pr-5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.name}`}
                            className="p-1.5 rounded text-[#5C5954] hover:text-[#141414] hover:bg-[#EFECE6] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.7} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 border-t border-[#EFECE6] flex items-center justify-between text-[11.5px] text-[#73706A]">
          <p className="tabular-nums">
            {pagination.total === 0
              ? '0 results'
              : `${rangeStart}–${rangeEnd} of ${pagination.total} results`}
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="w-7 h-7 rounded flex items-center justify-center text-[#5C5954] hover:bg-[#F1EFEA] disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>

            {Array.from({ length: pagination.total_pages }).map((_, idx) => {
              const pageNum = idx + 1;
              const current = pageNum === pagination.page;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  className={`w-7 h-7 rounded text-[11.5px] font-medium tabular-nums cursor-pointer ${
                    current
                      ? 'bg-[#EFECE6] text-[#141414]'
                      : 'text-[#73706A] hover:bg-[#F5F3EE] hover:text-[#141414]'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              disabled={!pagination.has_more}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
              className="w-7 h-7 rounded flex items-center justify-center text-[#5C5954] hover:bg-[#F1EFEA] disabled:opacity-35 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Micro Encouragement Strip matching Figma */}
      <div className="py-7 flex items-center justify-center gap-2 text-[11.5px] text-[#8A857C]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
        <span>
          Your next bestseller starts here. Add clear images, thoughtful descriptions, and every
          size.
        </span>
      </div>

      {/* Add / Edit Product Modal */}
      <ProductFormModal
        open={modalOpen}
        product={editingProduct}
        onClose={() => {
          setModalOpen(false);
          setEditingProduct(null);
        }}
      />
    </AdminLayout>
  );
}

function StatusBadge({ status }: { status: AdminProduct['status'] }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
        Active
      </span>
    );
  }
  if (status === 'draft') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#F1EFEA] text-[#5C5954] text-[11px] font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-[#8A857C]" />
        Draft
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#EFECE6] text-[#73706A] text-[11px] font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-[#9A958C]" />
      Archived
    </span>
  );
}

function InventoryIndicator({ stock }: { stock: number }) {
  if (stock <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-rose-700 font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
        Out of stock
      </span>
    );
  }
  if (stock <= 10) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-amber-700 font-medium tabular-nums">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        {stock} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-emerald-700 font-medium tabular-nums">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
      {stock} in stock
    </span>
  );
}
