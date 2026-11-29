import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const CRAFTSMANSHIP_PILLARS = [
  {
    kicker: '01 · THE FABRIC',
    title: '280 GSM Combed Cotton',
    description:
      'Substantial, densely knitted Egyptian cotton jersey and brushed fleece engineered to hold structure on day one and soften gracefully across years of wear.',
  },
  {
    kicker: '02 · THE SILHOUETTE',
    title: 'Relaxed Architectural Fit',
    description:
      'Dropped shoulders, clean ribbed necklines, and considered proportions cut for effortless drape and everyday movement—never chasing fleeting micro-trends.',
  },
  {
    kicker: '03 · THE ORIGIN',
    title: 'Designed in Cairo',
    description:
      'Pattern-developed and produced in small, deliberate batches in Cairo using tonal monochrome palettes that pair interchangeably across your entire wardrobe.',
  },
] as const;

export function OurStoryPage() {
  return (
    <div className="bg-[#F5F3EE] text-[#141414]">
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
            <li className="text-[#141414]">Our story</li>
          </ol>
        </nav>

        {/* Editorial Hero */}
        <section className="pb-12 sm:pb-16 border-b border-[#E2DFD8]">
          <p className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-4">
            <span
              aria-hidden="true"
              className="inline-block w-1.5 h-1.5 rounded-full bg-[#3B4FE4]"
            />
            <span>Our story &middot; Cairo, Egypt</span>
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <h1 className="lg:col-span-8 text-[40px] sm:text-[54px] lg:text-[64px] font-semibold tracking-[-0.04em] leading-[1.01] text-[#141414]">
              Considered essentials.
              <br />
              Made for your everyday<span className="text-[#3B4FE4]">.</span>
            </h1>
            <p className="lg:col-span-4 text-[13.5px] leading-[1.7] text-[#73706A]">
              VAYRO started with a quiet question: what happens when you strip away loud graphics,
              seasonal noise, and disposable fabrics—and obsess over the four pieces you actually
              live in?
            </p>
          </div>
        </section>

        {/* Philosophy Split Block */}
        <section className="py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 bg-[#E8E5DE] overflow-hidden">
            <div className="aspect-[4/3] lg:aspect-auto lg:min-h-[500px] bg-[#DCDAD5] overflow-hidden">
              <img
                src="/images/editorial-story-banner.jpg"
                alt="VAYRO studio layers photographed in Cairo sunlight"
                className="w-full h-full object-cover object-center"
              />
            </div>

            <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
                The Vayro philosophy
              </p>
              <h2 className="text-[32px] sm:text-[42px] font-semibold tracking-[-0.035em] leading-[1.05] text-[#141414]">
                Less noise.
                <br />
                More you.
              </h2>

              <div className="mt-6 space-y-4 text-[13.5px] leading-[1.75] text-[#5A5751]">
                <p>
                  We believe the best clothes are the ones you reach for without over-thinking. A
                  boxy tee with enough weight to drape cleanly. A heavyweight hoodie that holds its
                  shape after fifty washes. A straight-leg twill trouser that works from a morning
                  studio session to a late evening across Cairo.
                </p>
                <p>
                  Every VAYRO piece is built around calm, architectural neutrality—chalk, washed
                  charcoal, warm stone, and olive twill—so everything in your closet speaks the same
                  language.
                </p>
                <p>
                  No inflated drops. No seasonal clutter. Just a refined everyday uniform made to
                  belong to you.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3 Craftsmanship Pillars */}
        <section className="pb-16 sm:pb-20">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2.5">
            How every piece is built
          </p>
          <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.03em] text-[#141414] mb-10">
            Three details we never compromise on.
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {CRAFTSMANSHIP_PILLARS.map((pillar) => (
              <div key={pillar.kicker} className="border-t border-[#E2DFD8] pt-6">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
                  {pillar.kicker}
                </p>
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#141414]">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.7] text-[#73706A]">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Studio Lookbook Strip & CTA */}
        <section className="pb-16 sm:pb-24">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-12">
            <div className="aspect-[4/5] bg-[#DCDAD5] overflow-hidden">
              <img
                src="/images/essential-boxy-tee.jpg"
                alt="Essential boxy tee in Chalk"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="aspect-[4/5] bg-[#DCDAD5] overflow-hidden">
              <img
                src="/images/everyday-heavyweight-hoodie.jpg"
                alt="Everyday heavyweight hoodie in Washed Charcoal"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="aspect-[4/5] bg-[#DCDAD5] overflow-hidden">
              <img
                src="/images/studio-overshirt.jpg"
                alt="Studio overshirt in Warm Stone"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>

          <div className="border-t border-[#E2DFD8] pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
                Collection 01 &middot; Now in stock
              </p>
              <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] text-[#141414]">
                Ready to build your everyday uniform?
              </h2>
            </div>

            <Link
              to="/shop"
              className="inline-flex items-center gap-6 h-12 px-7 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium tracking-[0.01em] transition-colors w-fit"
            >
              <span>Shop the edit</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
