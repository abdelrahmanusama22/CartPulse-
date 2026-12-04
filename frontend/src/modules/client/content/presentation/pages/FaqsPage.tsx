import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';
import { formatEGP } from '@/core/utils';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqCategory {
  title: string;
  items: FaqItem[];
}

export function FaqsPage() {
  const { data } = useStorefrontConfig();
  const cfg = data ?? DEFAULT_STOREFRONT_CONFIG;
  const [openId, setOpenId] = useState<string | null>('orders-1');

  const categories: FaqCategory[] = [
    {
      title: 'Orders & Payment',
      items: [
        {
          id: 'orders-1',
          question: 'Which payment methods do you accept?',
          answer: cfg.cod_enabled
            ? `We accept Visa and Mastercard credit/debit cards as well as Cash on Delivery across Egypt. All prices are charged in ${cfg.currency} with taxes included.`
            : `We accept Visa and Mastercard credit/debit cards at checkout. All prices are charged in ${cfg.currency} with taxes included.`,
        },
        {
          id: 'orders-2',
          question: 'Can I apply a promo code to my order?',
          answer:
            'Yes. Enter your discount code directly inside Your Bag or at Checkout before placing your order. Only one discount code can be applied per order, and minimum order requirements are validated live.',
        },
        {
          id: 'orders-3',
          question: 'Can I track my order after checkout?',
          answer:
            'Signed-in customers can view every order, its payment state, and live fulfillment progress inside their Account page. Guest orders receive a unique order number (e.g. VY-2048) on confirmation for studio support lookup.',
        },
      ],
    },
    {
      title: 'Shipping & Delivery',
      items: [
        {
          id: 'shipping-1',
          question: 'How long does delivery take across Egypt?',
          answer:
            'Orders to Cairo & Giza typically arrive within 1–2 business days. Deliveries to Alexandria, the Delta, Upper Egypt, and the Red Sea arrive within 2–5 business days.',
        },
        {
          id: 'shipping-2',
          question: 'How much does shipping cost?',
          answer:
            cfg.free_shipping_threshold_minor > 0
              ? `Standard nationwide shipping is ${formatEGP(cfg.standard_shipping_minor)}. Orders of ${formatEGP(cfg.free_shipping_threshold_minor)} or more automatically qualify for complimentary shipping.`
              : `Standard nationwide shipping is ${cfg.standard_shipping_minor === 0 ? 'free' : formatEGP(cfg.standard_shipping_minor)} on all orders.`,
        },
      ],
    },
    {
      title: 'Returns & Exchanges',
      items: [
        {
          id: 'returns-1',
          question: 'What is your return and exchange policy?',
          answer:
            'You have 14 calendar days from delivery to exchange a size or return any unworn, unwashed piece with original tags intact. Contact our studio team with your order number to arrange courier pickup.',
        },
        {
          id: 'returns-2',
          question: 'How quickly are refunds processed?',
          answer:
            'Once your returned parcel arrives at our Cairo studio and passes inspection, refunds are issued back to your original payment method (or arranged via transfer for COD orders) within 5–7 business days.',
        },
      ],
    },
    {
      title: 'Sizing & Fabric Care',
      items: [
        {
          id: 'sizing-1',
          question: 'How do VAYRO pieces fit?',
          answer:
            'Our tees, hoodies, and overshirts are cut in an intentional relaxed, slightly boxy silhouette with dropped shoulders. Choose your usual size for an effortless drape, or size down one for a closer shoulder line.',
        },
        {
          id: 'sizing-2',
          question: 'How should I wash heavyweight 280 GSM cotton and brushed fleece?',
          answer:
            'Machine wash cold (30°C) inside out with similar neutral colours using a mild detergent. Avoid bleach and tumble drying—lay flat or hang in the shade to preserve fabric density and structure.',
        },
      ],
    },
  ];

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
            <li className="text-[#141414]">FAQs</li>
          </ol>
        </nav>

        {/* Header */}
        <section className="pb-10 border-b border-[#E2DFD8]">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
            Here to help
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="text-[38px] sm:text-[50px] font-semibold tracking-[-0.035em] leading-[1.03] text-[#141414]">
              Frequently asked questions.
            </h1>
            <p className="text-[13px] leading-[1.65] text-[#73706A] max-w-[340px]">
              Straightforward answers on ordering, Egypt delivery, 14-day returns, and caring for
              heavyweight cotton.
            </p>
          </div>
        </section>

        {/* Categorized Accordions */}
        <div className="divide-y divide-[#E2DFD8]">
          {categories.map((category, idx) => (
            <section
              key={category.title}
              className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              <div className="lg:col-span-4">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
                  0{idx + 1}
                </p>
                <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-[#141414]">
                  {category.title}
                </h2>
              </div>

              <div className="lg:col-span-8 border-t border-[#E2DFD8]">
                {category.items.map((item) => {
                  const isOpen = openId === item.id;
                  return (
                    <div key={item.id} className="border-b border-[#E2DFD8]">
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                        className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                      >
                        <span className="text-[14px] font-medium text-[#141414] group-hover:opacity-75 transition-opacity">
                          {item.question}
                        </span>
                        {isOpen ? (
                          <Minus
                            className="w-4 h-4 text-[#73706A] shrink-0"
                            strokeWidth={1.6}
                          />
                        ) : (
                          <Plus
                            className="w-4 h-4 text-[#73706A] shrink-0"
                            strokeWidth={1.6}
                          />
                        )}
                      </button>

                      {isOpen && (
                        <div className="pb-5 pr-8 text-[13px] leading-[1.7] text-[#5A5751]">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Bottom Help Banner */}
        <section className="mt-6 bg-[#E8E5DE] border border-[#DFDCD4] p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1">
              Still need help?
            </p>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#141414]">
              Our Cairo studio team is one note away.
            </h2>
          </div>

          <Link
            to="/contact"
            className="inline-flex items-center gap-4 h-11 px-6 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium transition-colors w-fit"
          >
            <span>Still need help? Contact us</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
          </Link>
        </section>
      </div>
    </div>
  );
}
