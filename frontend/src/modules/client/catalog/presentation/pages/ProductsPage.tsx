import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronDown, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { useStorefrontProducts } from '../hooks/useCatalog';
import { extractErrorMessage } from '@/core/network';
import { ProductCard } from '../components/ProductCard';
import { getProductPresentation, inferCategoryTab } from '../../domain/productPresentation';
import type { CategoryTab, SortOption } from '../../domain/entities';

const CATEGORY_TABS: CategoryTab[] = [
  'All pieces',
  'T-shirts',
  'Hoodies',
  'Trousers',
  'Shirts',
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price_asc', label: 'Price: Low to high' },
  { value: 'price_desc', label: 'Price: High to low' },
  { value: 'newest', label: 'Newest' },
];

function parseCategoryParam(raw: string | null): CategoryTab {
  if (!raw) return 'All pieces';
  const normalized = raw.trim().toLowerCase();
  const match = CATEGORY_TABS.find((tab) => tab.toLowerCase() === normalized);
  return match ?? 'All pieces';
}

function parseSortParam(raw: string | null): SortOption {
  if (!raw) return 'featured';
  const normalized = raw.trim().toLowerCase();
  const match = SORT_OPTIONS.find((opt) => opt.value === normalized);
  return match?.value ?? 'featured';
}

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<CategoryTab>(() =>
    parseCategoryParam(searchParams.get('category'))
  );
  const [sortBy, setSortBy] = useState<SortOption>(() => parseSortParam(searchParams.get('sort')));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [maxPriceEgp, setMaxPriceEgp] = useState<number | null>(null);

  const categoryParam = searchParams.get('category');
  const sortParam = searchParams.get('sort');
  const collectionParam = searchParams.get('collection')?.trim().toLowerCase() ?? '';
  const searchQuery = searchParams.get('q')?.trim() ?? '';

  useEffect(() => {
    setActiveTab(parseCategoryParam(categoryParam));
  }, [categoryParam]);

  useEffect(() => {
    setSortBy(parseSortParam(sortParam));
  }, [sortParam]);

  const { data, isLoading, isError, error, refetch } = useStorefrontProducts();

  const products = data?.data ?? [];

  const handleTabChange = (tab: CategoryTab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'All pieces') {
      next.delete('category');
    } else {
      next.set('category', tab);
    }
    setSearchParams(next, { replace: true });
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSortBy(nextSort);
    const next = new URLSearchParams(searchParams);
    if (nextSort === 'featured') {
      next.delete('sort');
    } else {
      next.set('sort', nextSort);
    }
    setSearchParams(next, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const queryLower = searchQuery.toLowerCase();

    let basePool = products;
    if (collectionParam === 'essentials') {
      const essentialsMatches = products.filter((product) => {
        const badge = getProductPresentation(product).badge.toLowerCase();
        const text = `${product.name} ${product.slug} ${product.description ?? ''} ${badge}`.toLowerCase();
        return text.includes('essential') || text.includes('everyday');
      });
      // Guarantee The Essentials view never lands on an empty screen when catalog products exist
      if (essentialsMatches.length > 0) {
        basePool = essentialsMatches;
      }
    }

    const filtered = basePool.filter((product) => {
      if (activeTab !== 'All pieces' && inferCategoryTab(product) !== activeTab) {
        return false;
      }
      if (maxPriceEgp !== null && product.price_minor / 100 > maxPriceEgp) {
        return false;
      }
      if (queryLower) {
        const text = `${product.name} ${product.slug} ${product.description ?? ''}`.toLowerCase();
        if (!text.includes(queryLower)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price_minor - b.price_minor);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price_minor - a.price_minor);
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return sorted;
  }, [products, activeTab, collectionParam, maxPriceEgp, searchQuery, sortBy]);

  const hasActiveFilters =
    activeTab !== 'All pieces' ||
    maxPriceEgp !== null ||
    Boolean(searchQuery) ||
    Boolean(collectionParam);

  const resetAllFilters = () => {
    setActiveTab('All pieces');
    setMaxPriceEgp(null);
    setSortBy('featured');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  return (
    <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="pt-6 pb-8 text-[11px] text-[#73706A]">
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/" className="hover:text-[#141414] transition-colors">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[#141414]">The everyday edit</li>
        </ol>
      </nav>

      {/* Editorial Hero Header */}
      <section className="pb-10 sm:pb-12">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
          Collection 01 &middot; The everyday edit
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h1 className="text-[38px] sm:text-[50px] lg:text-[58px] font-semibold tracking-[-0.035em] leading-[1.03] text-[#141414]">
            Good pieces.
            <br />
            Great everyday.
          </h1>
          <p className="text-[12.5px] leading-[1.65] text-[#73706A] max-w-[265px]">
            The layers you live in. The shapes you make your own. Meet the pieces that belong in
            your everyday.
          </p>
        </div>
      </section>

      {/* Filter & Sort Bar */}
      <section className="border-t border-b border-[#E2DFD8]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Tabs */}
          <div
            role="tablist"
            aria-label="Product categories"
            className="flex items-center gap-6 sm:gap-7 overflow-x-auto no-scrollbar"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(tab)}
                  className={`whitespace-nowrap py-3.5 text-[12px] tracking-[0.01em] transition-colors border-b-[1.5px] -mb-px cursor-pointer ${
                    active
                      ? 'text-[#141414] font-medium border-[#141414]'
                      : 'text-[#73706A] hover:text-[#141414] border-transparent'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Count, Filters, Sort */}
          <div className="flex items-center justify-between lg:justify-end gap-5 py-2.5 lg:py-0 text-[11.5px] text-[#73706A]">
            <span className="tabular-nums">
              {isLoading
                ? 'Loading…'
                : `${filteredProducts.length} ${filteredProducts.length === 1 ? 'piece' : 'pieces'}`}
            </span>

            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                filtersOpen || maxPriceEgp !== null
                  ? 'text-[#141414] font-medium'
                  : 'text-[#141414] hover:opacity-70'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Filters</span>
            </button>

            <label className="inline-flex items-center gap-1.5 relative">
              <span className="text-[#73706A]">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value as SortOption)}
                aria-label="Sort pieces"
                className="appearance-none bg-transparent text-[#141414] font-medium pr-5 py-1 focus:outline-none cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#F5F3EE] text-[#141414]">
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#141414] pointer-events-none absolute right-0"
                strokeWidth={1.6}
              />
            </label>
          </div>
        </div>

        {/* Optional Collapsible Filter Drawer Strip */}
        {filtersOpen && (
          <div className="border-t border-[#E2DFD8] py-4 flex flex-wrap items-center justify-between gap-4 text-[12px]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] mr-1">
                Max price
              </span>
              {[null, 1000, 1500, 2000].map((cap) => {
                const selected = maxPriceEgp === cap;
                return (
                  <button
                    key={cap ?? 'any'}
                    type="button"
                    onClick={() => setMaxPriceEgp(cap)}
                    className={`px-3 py-1.5 text-[11px] border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#141414] text-[#F5F3EE] border-[#141414]'
                        : 'border-[#D8D4CC] text-[#141414] hover:border-[#141414]'
                    }`}
                  >
                    {cap === null ? 'Any price' : `Under EGP ${cap.toLocaleString('en-EG')}`}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-[11px] text-[#73706A] hover:text-[#141414] cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Reset all</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Active Search Indicator */}
      {searchQuery && (
        <div className="pt-5 flex items-center justify-between text-[12px] text-[#73706A]">
          <p>
            Showing results for <span className="text-[#141414] font-medium">&ldquo;{searchQuery}&rdquo;</span>
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-[#141414] underline underline-offset-4 hover:opacity-70 cursor-pointer"
          >
            Clear search
          </button>
        </div>
      )}

      {/* Product Grid / States */}
      <section className="pt-8">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="animate-pulse">
                <div className="aspect-[3/4] w-full bg-[#E8E5DE]" />
                <div className="mt-3 flex justify-between gap-4">
                  <div className="h-3.5 w-2/3 bg-[#E8E5DE]" />
                  <div className="h-3.5 w-16 bg-[#E8E5DE]" />
                </div>
                <div className="mt-2 h-3 w-1/2 bg-[#E8E5DE]" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="border border-[#E2DFD8] bg-[#E8E5DE]/60 px-6 py-12 text-center">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] mb-2">
              Connection issue
            </p>
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#141414]">
              Could not load the everyday edit
            </h2>
            <p className="text-[12.5px] text-[#73706A] mt-2 max-w-md mx-auto">
              {extractErrorMessage(error)}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] text-[#F5F3EE] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#2A2A2A] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="border border-[#E2DFD8] px-6 py-16 text-center">
            <p className="text-[14px] font-medium text-[#141414]">
              No pieces match the current selection.
            </p>
            <p className="text-[12px] text-[#73706A] mt-1.5">
              Try switching category tabs or clearing your active filters.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-6 px-5 py-2.5 bg-[#141414] text-[#F5F3EE] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#2A2A2A] transition-colors cursor-pointer"
            >
              Show all pieces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* End-of-Edit Progress & Brand Link */}
      {!isLoading && !isError && filteredProducts.length > 0 && (
        <section className="py-14 sm:py-16 text-center">
          <p className="text-[11px] text-[#73706A]">
            You&apos;ve seen all {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'piece' : 'pieces'} in the edit.
          </p>
          <div className="w-24 h-px bg-[#141414]/25 mx-auto my-3.5" />
          <Link
            to="/our-story"
            className="inline-flex items-center gap-2 text-[12px] font-medium text-[#141414] hover:opacity-70 transition-opacity"
          >
            <span>A little more about Vayro</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
          </Link>
        </section>
      )}

      {/* Editorial Story Banner ("Make it your own.") */}
      <section id="our-story" className="pb-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 bg-[#E8E5DE] overflow-hidden">
          <div className="aspect-[4/3] lg:aspect-auto lg:min-h-[380px] bg-[#DCDAD5] overflow-hidden">
            <img
              src="/images/editorial-story-banner.jpg"
              alt="VAYRO everyday essentials worn in natural Cairo sunlight"
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
              One uniform, endless ways
            </p>
            <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#141414]">
              Make it your own.
            </h2>
            <p className="text-[12.5px] text-[#73706A] leading-relaxed mt-3 max-w-sm">
              Heavyweight fabrics, calm neutral tones, and relaxed proportions cut in Cairo for
              every day of the week.
            </p>
            <Link
              to="/our-story"
              className="mt-6 inline-flex items-center gap-2 text-[12px] font-medium text-[#141414] hover:opacity-70 transition-opacity w-fit"
            >
              <span>The Vayro story</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
