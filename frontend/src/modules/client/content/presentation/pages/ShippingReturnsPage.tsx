import { Link } from 'react-router-dom';
import { ArrowRight, CreditCard, RotateCcw, Truck } from 'lucide-react';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';
import { formatEGP } from '@/core/utils';

const DELIVERY_ZONES = [
  {
    region: 'Cairo & Giza',
    window: '1–2 business days',
    notes: 'Next-day dispatch for orders placed before 2:00 PM EET.',
  },
  {
    region: 'Alexandria & Delta',
    window: '2–4 business days',
    notes: 'Tracked courier delivery directly to your door.',
  },
  {
    region: 'Upper Egypt, Canal & Red Sea',
    window: '3–5 business days',
    notes: 'Delivered via our nationwide express courier partners.',
  },
] as const;

export function ShippingReturnsPage() {
  const { data } = useStorefrontConfig();
  const cfg = data ?? DEFAULT_STOREFRONT_CONFIG;

  const hasFreeThreshold = cfg.free_shipping_threshold_minor > 0;

  return (
    <div className="bg-[#F5F3EE] text-[#141414]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pb-20">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="pt-6 pb-8 text-[11px] text-[#73706A]">
          <ol className="flex items-center gap-2">
            <li>
              <Link to="/" className="hover:text-[#141414] transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#141414]">Shipping &amp; returns</li>
          </ol>
        </nav>

        {/* Header */}
        <section className="pb-12 border-b border-[#E2DFD8]">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
            Here to help &middot; Egypt delivery
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="text-[38px] sm:text-[50px] font-semibold tracking-[-0.035em] leading-[1.03] text-[#141414]">
              Shipping &amp; returns.
            </h1>
            <p className="text-[13px] leading-[1.65] text-[#73706A] max-w-[360px]">
              Clear timelines, transparent rates, and straightforward 14-day returns across Egypt.
            </p>
          </div>
        </section>

        {/* At-a-glance Cards */}
        <section className="py-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-[#E8E5DE] border border-[#DFDCD4] p-6">
            <Truck className="w-4 h-4 text-[#141414] mb-4" strokeWidth={1.6} />
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] mb-1">
              Standard rate
            </p>
            <p className="text-[22px] font-semibold tracking-[-0.02em] text-[#141414] tabular-nums">
              {cfg.standard_shipping_minor === 0 ? 'Free' : formatEGP(cfg.standard_shipping_minor)}
            </p>
            <p className="text-[12px] text-[#73706A] mt-2">
              {hasFreeThreshold
                ? `Complimentary shipping on all orders over ${formatEGP(cfg.free_shipping_threshold_minor)}.`
                : 'Complimentary shipping is currently active on every order.'}
            </p>
          </div>

          <div className="bg-[#E8E5DE] border border-[#DFDCD4] p-6">
            <CreditCard className="w-4 h-4 text-[#141414] mb-4" strokeWidth={1.6} />
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] mb-1">
              Payment options
            </p>
            <p className="text-[22px] font-semibold tracking-[-0.02em] text-[#141414]">
              {cfg.cod_enabled ? 'Card & Cash on delivery' : 'Credit & debit card'}
            </p>
            <p className="text-[12px] text-[#73706A] mt-2">
              {cfg.cod_enabled
                ? 'Pay securely online with Visa/Mastercard or in cash when your parcel arrives.'
                : 'Pay securely online with Visa or Mastercard at checkout.'}
            </p>
          </div>

          <div className="bg-[#E8E5DE] border border-[#DFDCD4] p-6">
            <RotateCcw className="w-4 h-4 text-[#141414] mb-4" strokeWidth={1.6} />
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] mb-1">
              Returns &amp; exchanges
            </p>
            <p className="text-[22px] font-semibold tracking-[-0.02em] text-[#141414]">
              14-day window
            </p>
            <p className="text-[12px] text-[#73706A] mt-2">
              Easy size exchanges or refunds within 14 days of delivery on unworn pieces.
            </p>
          </div>
        </section>

        {/* Detailed Sections */}
        <div className="divide-y divide-[#E2DFD8] border-t border-[#E2DFD8]">
          {/* Section 1: Delivery across Egypt */}
          <section className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2">
                01 &middot; Delivery
              </p>
              <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[#141414]">
                Delivery across Egypt
              </h2>
              <p className="mt-3 text-[13px] leading-[1.65] text-[#73706A]">
                All orders are packed at our Cairo studio Sunday through Thursday (excluding public
                holidays). You&rsquo;ll receive order updates as soon as your parcel is fulfilled.
              </p>
            </div>

            <div className="lg:col-span-8">
              <div className="border border-[#E2DFD8] bg-[#FAF8F4] divide-y divide-[#E2DFD8]">
                <div className="grid grid-cols-12 px-5 py-3 text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium bg-[#E8E5DE]/60">
                  <span className="col-span-4">Governorate</span>
                  <span className="col-span-3">Estimated time</span>
                  <span className="col-span-5">Details</span>
                </div>
                {DELIVERY_ZONES.map((zone) => (
                  <div
                    key={zone.region}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 px-5 py-4 text-[13px]"
                  >
                    <span className="sm:col-span-4 font-medium text-[#141414]">{zone.region}</span>
                    <span className="sm:col-span-3 text-[#141414] tabular-nums">{zone.window}</span>
                    <span className="sm:col-span-5 text-[#73706A] text-[12.5px]">{zone.notes}</span>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-[12.5px] text-[#73706A]">
                Standard shipping is{' '}
                <span className="text-[#141414] font-medium tabular-nums">
                  {formatEGP(cfg.standard_shipping_minor)}
                </span>{' '}
                nationwide
                {hasFreeThreshold ? (
                  <>
                    , and automatically waived on orders of{' '}
                    <span className="text-[#141414] font-medium tabular-nums">
                      {formatEGP(cfg.free_shipping_threshold_minor)}
                    </span>{' '}
                    or more
                  </>
                ) : null}
                .
              </p>
            </div>
          </section>

          {/* Section 2: Payments */}
          <section className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2">
                02 &middot; Payment
              </p>
              <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[#141414]">
                Cash on delivery &amp; card payments
              </h2>
            </div>

            <div className="lg:col-span-8 space-y-4 text-[13.5px] leading-[1.7] text-[#5A5751]">
              <p>
                All prices on {cfg.store_name} are listed in Egyptian Pounds ({cfg.currency}) and
                include applicable taxes.
              </p>
              <p>
                <strong className="text-[#141414] font-medium">Credit &amp; debit cards:</strong> We
                accept Visa and Mastercard issued in Egypt and internationally. Orders paid by card
                are verified immediately and prioritised for dispatch.
              </p>
              <p>
                <strong className="text-[#141414] font-medium">Cash on delivery (COD):</strong>{' '}
                {cfg.cod_enabled
                  ? 'Available across all supported Egyptian governorates with no additional COD surcharge. Please keep the exact order total ready for our courier upon arrival.'
                  : 'Cash on delivery is temporarily paused in store settings; please complete your order with a debit or credit card at checkout.'}
              </p>
            </div>
          </section>

          {/* Section 3: Returns & Exchanges */}
          <section className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2">
                03 &middot; Returns
              </p>
              <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[#141414]">
                14-day easy returns &amp; exchanges
              </h2>
            </div>

            <div className="lg:col-span-8 space-y-4 text-[13.5px] leading-[1.7] text-[#5A5751]">
              <p>
                Not quite the right fit? You have <strong className="text-[#141414] font-medium">14 calendar days</strong>{' '}
                from the date your order is delivered to request a size exchange or return.
              </p>
              <ul className="space-y-2 list-disc pl-5 text-[13px]">
                <li>Pieces must be unworn, unwashed, and in original condition with tags intact.</li>
                <li>
                  To initiate a return or size swap, reach out via our{' '}
                  <Link to="/contact" className="text-[#141414] underline underline-offset-4">
                    Contact page
                  </Link>{' '}
                  or email{' '}
                  <a
                    href={`mailto:${cfg.contact_email}`}
                    className="text-[#141414] underline underline-offset-4"
                  >
                    {cfg.contact_email}
                  </a>{' '}
                  with your order number (e.g. <span className="font-mono">VY-2048</span>).
                </li>
                <li>
                  Our courier collects the parcel directly from your address. Once inspected at our
                  Cairo studio, exchanges ship out within 1–2 business days and refunds are issued
                  within 5–7 business days.
                </li>
              </ul>

              <div className="pt-4 flex flex-wrap gap-4">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-3 h-10 px-5 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium transition-colors"
                >
                  <span>Request a return or exchange</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </Link>
                <Link
                  to="/size-guide"
                  className="inline-flex items-center gap-2 h-10 px-5 border border-[#D8D4CC] hover:border-[#141414] text-[#141414] text-[12px] font-medium transition-colors"
                >
                  <span>View size guide</span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
