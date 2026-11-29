import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export function Footer() {
  return (
    <footer className="w-full bg-[#F5F3EE] border-t border-[#E2DFD8] text-[#141414]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14">
          {/* Brand Statement */}
          <div className="md:col-span-5">
            <Link
              to="/"
              className="inline-flex items-start font-bold text-[28px] tracking-[-0.04em] leading-none text-[#141414]"
            >
              <span>VAYRO</span>
              <span className="text-[10px] font-medium ml-0.5 mt-0.5 leading-none">&reg;</span>
            </Link>
            <p className="text-[13px] text-[#73706A] leading-relaxed mt-5 max-w-[230px]">
              Considered essentials.
              <br />
              Made for your everyday.
            </p>
            <p className="text-[9px] uppercase tracking-[0.16em] text-[#73706A] mt-6">
              Cairo, Egypt &middot; Wear your own way.
            </p>
          </div>

          {/* 3 Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h3 className="text-[11px] font-semibold text-[#141414] mb-4 tracking-[0.01em]">
                Explore
              </h3>
              <ul className="space-y-2.5 text-[12px] text-[#73706A]">
                <li>
                  <Link to="/shop?sort=newest" className="hover:text-[#141414] transition-colors">
                    New arrivals
                  </Link>
                </li>
                <li>
                  <Link to="/shop" className="hover:text-[#141414] transition-colors">
                    Shop all
                  </Link>
                </li>
                <li>
                  <Link
                    to="/shop?collection=essentials"
                    className="hover:text-[#141414] transition-colors"
                  >
                    The essentials
                  </Link>
                </li>
                <li>
                  <Link to="/our-story" className="hover:text-[#141414] transition-colors">
                    Our story
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold text-[#141414] mb-4 tracking-[0.01em]">
                Here to help
              </h3>
              <ul className="space-y-2.5 text-[12px] text-[#73706A]">
                <li>
                  <Link to="/shipping-returns" className="hover:text-[#141414] transition-colors">
                    Shipping &amp; returns
                  </Link>
                </li>
                <li>
                  <Link to="/size-guide" className="hover:text-[#141414] transition-colors">
                    Size guide
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#141414] transition-colors">
                    Contact us
                  </Link>
                </li>
                <li>
                  <Link to="/faqs" className="hover:text-[#141414] transition-colors">
                    FAQs
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold text-[#141414] mb-4 tracking-[0.01em]">
                Find us
              </h3>
              <ul className="space-y-2.5 text-[12px] text-[#73706A]">
                <li>
                  <a
                    href="https://instagram.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#141414] transition-colors"
                  >
                    <span>Instagram</span>
                    <ArrowUpRight className="w-3 h-3" strokeWidth={1.6} />
                  </a>
                </li>
                <li>
                  <a
                    href="https://tiktok.com"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#141414] transition-colors"
                  >
                    <span>TikTok</span>
                    <ArrowUpRight className="w-3 h-3" strokeWidth={1.6} />
                  </a>
                </li>
                <li className="pt-3 text-[11px] text-[#73706A]">Egypt &middot; EGP</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="border-t border-[#E2DFD8] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-[#73706A]">
          <p>&copy; {new Date().getFullYear()} Vayro. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link to="/privacy-policy" className="hover:text-[#141414] transition-colors">
              Privacy policy
            </Link>
            <Link to="/terms-of-service" className="hover:text-[#141414] transition-colors">
              Terms of service
            </Link>
          </div>
          <p className="uppercase tracking-[0.14em]">Good clothes &middot; Your own way</p>
        </div>
      </div>
    </footer>
  );
}
