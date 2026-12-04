import { Link } from 'react-router-dom';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';
import { formatEGP } from '@/core/utils';

export function AnnouncementBar() {
  const { data } = useStorefrontConfig();
  const cfg = data ?? DEFAULT_STOREFRONT_CONFIG;

  return (
    <div className="w-full bg-[#141414] text-[#F5F3EE]">
      <Link
        to="/shop"
        className="group block w-full py-2.5 px-4 text-center hover:bg-[#1F1F1F] transition-colors"
      >
        <p className="text-[10px] sm:text-[11px] tracking-[0.04em] leading-none flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          <span className="uppercase tracking-[0.14em] text-[#A8A49C] font-medium">
            Good things, delivered.
          </span>
          <span className="text-[#F5F3EE] font-normal">
            {cfg.free_shipping_threshold_minor > 0
              ? `Free shipping on orders over ${formatEGP(cfg.free_shipping_threshold_minor)}`
              : 'Complimentary shipping on all orders'}
          </span>
          <span
            aria-hidden="true"
            className="text-[#F5F3EE] inline-block transition-transform duration-200 group-hover:translate-x-0.5"
          >
            &rarr;
          </span>
        </p>
      </Link>
    </div>
  );
}
