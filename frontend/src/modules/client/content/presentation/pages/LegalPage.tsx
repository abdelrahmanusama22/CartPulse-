import { Link } from 'react-router-dom';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';

interface LegalPageProps {
  variant: 'privacy' | 'terms';
}

interface LegalSection {
  heading: string;
  body: string[];
}

export function LegalPage({ variant }: LegalPageProps) {
  const { data } = useStorefrontConfig();
  const cfg = data ?? DEFAULT_STOREFRONT_CONFIG;

  const isPrivacy = variant === 'privacy';
  const title = isPrivacy ? 'Privacy policy' : 'Terms of service';
  const kicker = isPrivacy ? 'Legal · Data & Privacy' : 'Legal · Storefront Terms';
  const updatedDate = 'October 2026';

  const sections: LegalSection[] = isPrivacy
    ? [
        {
          heading: '1. Information we collect',
          body: [
            `When you browse, create an account, or place an order with ${cfg.store_name}, we collect only the information needed to fulfill your purchase and support your account: your full name, email address, delivery address, phone number, and order history.`,
            'Account passwords are stored exclusively as salted Argon2id cryptographic hashes and are never accessible in plain text.',
          ],
        },
        {
          heading: '2. How we use your information',
          body: [
            'We use your contact and delivery details strictly to confirm orders, coordinate courier delivery across Egypt, process returns or exchanges, and send service updates related to your purchases.',
            'We do not sell, rent, or trade your personal information to third-party data brokers.',
          ],
        },
        {
          heading: '3. Sessions, cookies & security',
          body: [
            'We use essential HTTP-only session cookies to keep your shopping bag intact between visits, protect your account login, and enforce cross-site request forgery (CSRF) protection on all checkout and account actions.',
          ],
        },
        {
          heading: '4. Data retention & your rights',
          body: [
            `Order records are retained as required for accounting and customer support. You may request access to, correction of, or deletion of your personal account details at any time by contacting ${cfg.contact_email}.`,
          ],
        },
      ]
    : [
        {
          heading: '1. Storefront & eligibility',
          body: [
            `By accessing or placing an order on ${cfg.store_name}, you agree to these Terms of Service. All products are offered for personal, non-commercial purchase and delivered within Egypt.`,
          ],
        },
        {
          heading: '2. Pricing, currency & availability',
          body: [
            `All prices are displayed in ${cfg.currency} and include applicable taxes. Inventory is verified atomically at checkout; if the last unit of a size is claimed concurrently, checkout will notify you immediately without charging your payment method.`,
          ],
        },
        {
          heading: '3. Shipping, payment & cancellations',
          body: [
            'Orders are dispatched from our Cairo studio during business days. Payment options shown at checkout reflect live store configuration, and discount codes are subject to minimum order thresholds and usage limits.',
          ],
        },
        {
          heading: '4. Returns, exchanges & contact',
          body: [
            `Unworn pieces with original tags may be returned or exchanged within 14 days of delivery in accordance with our Shipping & Returns policy. For any questions regarding these terms, please contact ${cfg.contact_email}.`,
          ],
        },
      ];

  return (
    <div className="bg-[#F5F3EE] text-[#141414]">
      <div className="max-w-[960px] mx-auto px-5 sm:px-8 lg:px-12 pb-20">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="pt-6 pb-8 text-[11px] text-[#73706A]">
          <ol className="flex items-center gap-2">
            <li>
              <Link to="/" className="hover:text-[#141414] transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#141414]">{title}</li>
          </ol>
        </nav>

        {/* Header */}
        <header className="pb-10 border-b border-[#E2DFD8]">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
            {kicker}
          </p>
          <h1 className="text-[36px] sm:text-[46px] font-semibold tracking-[-0.035em] leading-[1.05] text-[#141414]">
            {title}.
          </h1>
          <p className="mt-3 text-[12px] text-[#73706A]">Last updated: {updatedDate}</p>
        </header>

        {/* Numbered Editorial Sections */}
        <article className="divide-y divide-[#E2DFD8]">
          {sections.map((section) => (
            <section key={section.heading} className="py-8 space-y-3">
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#141414]">
                {section.heading}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-[13.5px] leading-[1.75] text-[#5A5751]">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </article>

        {/* Footer Links */}
        <div className="mt-6 pt-6 border-t border-[#E2DFD8] flex flex-wrap items-center justify-between gap-4 text-[12px] text-[#73706A]">
          <div className="flex items-center gap-5">
            <Link
              to={isPrivacy ? '/terms-of-service' : '/privacy-policy'}
              className="text-[#141414] underline underline-offset-4 hover:opacity-70 transition-opacity"
            >
              Read {isPrivacy ? 'Terms of service' : 'Privacy policy'}
            </Link>
            <Link
              to="/shipping-returns"
              className="text-[#141414] underline underline-offset-4 hover:opacity-70 transition-opacity"
            >
              Shipping &amp; returns
            </Link>
          </div>
          <Link to="/contact" className="hover:text-[#141414] transition-colors">
            Questions? Contact studio &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
