import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, RotateCcw, Truck } from 'lucide-react';
import { useStorefrontProducts } from '@/modules/client/catalog';
import { extractErrorMessage } from '@/core/network';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';
import { ProductCard } from '@/modules/client/catalog';
import { formatEGP } from '@/core/utils';

const CATEGORY_CARDS = [
  {
    title: 'T-shirts',
    subtitle: 'The everyday tee',
    image: '/images/essential-boxy-tee.jpg',
    to: '/shop?category=T-shirts',
  },
  {
    title: 'Hoodies',
    subtitle: 'Heavyweight fleece',
    image: '/images/everyday-heavyweight-hoodie.jpg',
    to: '/shop?category=Hoodies',
  },
  {
    title: 'Trousers',
    subtitle: 'Relaxed cotton twill',
    image: '/images/relaxed-cargo-trouser.jpg',
    to: '/shop?category=Trousers',
  },
] as const;

const BRAND_PILLARS = [
  {
    kicker: '01 · THE FABRIC',
    title: 'Considered fabrics.',
    description: '280 GSM combed cotton. Built to soften, never lose shape.',
  },
  {
    kicker: '02 · THE SILHOUETTE',
    title: 'Room to be you.',
    description: 'Easy, relaxed proportions. Cut for movement, not trends.',
  },
  {
    kicker: '03 · THE LONGEVITY',
    title: 'Built for everyday.',
    description: 'Monochrome shades. Made to outlive seasons.',
  },
] as const;

export function HomePage() {
  const { data: catalogData, isLoading, isError, error, refetch } = useStorefrontProducts();
  const { data: storeConfig } = useStorefrontConfig();

  const freeShippingThresholdMinor =
    storeConfig?.free_shipping_threshold_minor ??
    DEFAULT_STOREFRONT_CONFIG.free_shipping_threshold_minor;

  const featuredProducts = (catalogData?.data ?? []).slice(0, 4);

  return (
    <div className="bg-[#F5F3EE] text-[#141414]">
      {/* 1. Split Editorial Hero */}
      <section className="w-full border-b border-[#E2DFD8]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-2">
          {/* Left Panel */}
          <div className="bg-[#F5F3EE] px-5 sm:px-8 lg:pl-12 lg:pr-14 pt-12 pb-8 lg:pt-16 lg:pb-10 flex flex-col justify-between min-h-[460px] lg:min-h-[600px]">
            <div className="my-auto py-4">
              <p className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-5">
                <span
                  aria-hidden="true"
                  className="inline-block w-1.5 h-1.5 rounded-full bg-[#3B4FE4]"
                />
                <span>The everyday edit &middot; Now in stock</span>
              </p>

              <h1 className="text-[48px] sm:text-[62px] lg:text-[74px] font-semibold tracking-[-0.04em] leading-[0.98] text-[#141414]">
                Wear your
                <br />
                own way<span className="text-[#3B4FE4]">.</span>
              </h1>

              <p className="mt-6 text-[13.5px] sm:text-[14px] leading-[1.65] text-[#73706A] max-w-[340px]">
                Good fabrics. No over-thinking. Considered essentials for the uniform you reach for.
              </p>

              <div className="mt-8">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-7 h-11 px-6 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium tracking-[0.01em] transition-colors"
                >
                  <span>Shop the edit</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </Link>
              </div>
            </div>

            {/* Bottom Hairline Metadata Strip */}
            <div className="border-t border-[#E2DFD8] pt-4 mt-10 flex items-center justify-between gap-4 text-[9.5px] uppercase tracking-[0.16em] text-[#73706A]">
              <span>01 / New season</span>
              <span>Cairo &middot; Built to last</span>
            </div>
          </div>

          {/* Right Panel: Full-Bleed Hero Photograph */}
          <div className="relative bg-[#DCDAD5] min-h-[420px] sm:min-h-[500px] lg:min-h-[600px] overflow-hidden">
            <img
              src="/images/editorial-story-banner.jpg"
              alt="VAYRO everyday uniform worn in natural sunlight"
              className="w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#141414]/45 via-[#141414]/15 to-transparent"
            />
            <div className="absolute inset-x-5 sm:inset-x-7 bottom-4 flex items-center justify-between text-[9.5px] uppercase tracking-[0.16em] text-[#F5F3EE]/90">
              <span>The everyday uniform</span>
              <span className="tabular-nums">01 / 04</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3-Column Value / Trust Strip */}
      <section className="w-full border-b border-[#E2DFD8] bg-[#F5F3EE]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-4 grid grid-cols-1 sm:grid-cols-3 items-center gap-3 text-[11px] text-[#73706A]">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#141414] font-medium">
            Wear it your way. Always.
          </p>

          <p className="flex items-center sm:justify-center gap-2">
            <Truck className="w-3.5 h-3.5 text-[#141414] shrink-0" strokeWidth={1.5} />
            <span>
              {freeShippingThresholdMinor > 0
                ? `Free shipping over ${formatEGP(freeShippingThresholdMinor)}`
                : 'Complimentary shipping on all orders'}
            </span>
          </p>

          <p className="flex items-center sm:justify-end gap-2">
            <RotateCcw className="w-3.5 h-3.5 text-[#141414] shrink-0" strokeWidth={1.5} />
            <span>14-day easy returns</span>
          </p>
        </div>
      </section>

      {/* 3. Featured Products Section */}
      <section className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pt-14 sm:pt-16 pb-16 sm:pb-20">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2.5">
          New arrivals &middot; Drop 01
        </p>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.03em] leading-[1.1] text-[#141414]">
            Your next everyday favourites.
          </h2>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-[12px] font-medium text-[#141414] hover:opacity-70 transition-opacity shrink-0"
          >
            <span>Browse all pieces</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
          </Link>
        </div>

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
            <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#141414]">
              Could not load new arrivals
            </h3>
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
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Brand Story Split Banner */}
      <section
        id="our-story"
        className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pb-16 sm:pb-20 scroll-mt-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 bg-[#E8E5DE] overflow-hidden">
          <div className="aspect-[4/3] lg:aspect-auto lg:min-h-[460px] bg-[#DCDAD5] overflow-hidden">
            <img
              src="/images/editorial-story-banner.jpg"
              alt="The VAYRO way — relaxed everyday layers in Cairo sunlight"
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
              The Vayro way
            </p>
            <h2 className="text-[34px] sm:text-[42px] lg:text-[46px] font-semibold tracking-[-0.035em] leading-[1.04] text-[#141414]">
              Less noise.
              <br />
              More you.
            </h2>

            <div className="mt-5 space-y-3 text-[13px] leading-[1.7] text-[#73706A] max-w-[380px]">
              <p>
                We believe the best pieces are the ones you reach for without thinking. A great fit.
                A good feel. A little room to be yourself.
              </p>
              <p>That&rsquo;s where Vayro begins.</p>
            </div>

            <Link
              to="/shop"
              className="mt-7 inline-flex items-center gap-3 h-10 px-5 border border-[#C9C4BA] bg-[#F5F3EE]/60 hover:bg-[#141414] hover:border-[#141414] hover:text-[#F5F3EE] text-[12px] font-medium text-[#141414] transition-colors w-fit"
            >
              <span>Meet your everyday uniform</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
            </Link>

            <p className="mt-6 text-[10.5px] text-[#73706A]">Designed in Cairo. Made to last.</p>
          </div>
        </div>
      </section>

      {/* 5. Category Showcase */}
      <section className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pb-16 sm:pb-20">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2.5">
          Shop by category
        </p>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.03em] leading-[1.1] text-[#141414]">
            A place for every piece.
          </h2>
          <p className="text-[12px] text-[#73706A]">Four categories. Zero clutter.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CATEGORY_CARDS.map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group relative aspect-[4/3] w-full bg-[#DCDAD5] overflow-hidden block"
            >
              <img
                src={card.image}
                alt={card.title}
                loading="lazy"
                className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#E8E5DE] via-[#E8E5DE]/80 to-transparent"
              />
              <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3">
                <div>
                  <h3 className="text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] text-[#141414] leading-tight">
                    {card.title}
                  </h3>
                  <p className="text-[11.5px] text-[#73706A] mt-0.5">{card.subtitle}</p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[#141414] shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={1.6}
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. 3-Column Brand Pillars */}
      <section className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pb-16 sm:pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {BRAND_PILLARS.map((pillar) => (
            <div key={pillar.kicker} className="border-t border-[#E2DFD8] pt-5">
              <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
                {pillar.kicker}
              </p>
              <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-[#141414]">
                {pillar.title}
              </h3>
              <p className="mt-2 text-[12.5px] leading-[1.65] text-[#73706A] max-w-[300px]">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
