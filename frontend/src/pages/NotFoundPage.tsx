import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="bg-[#F5F3EE] text-[#141414]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-24 sm:py-32">
        <div className="max-w-lg">
          <p className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-4">
            <span
              aria-hidden="true"
              className="inline-block w-1.5 h-1.5 rounded-full bg-[#3B4FE4]"
            />
            <span>404 &middot; Page not found</span>
          </p>

          <h1 className="text-[44px] sm:text-[58px] font-semibold tracking-[-0.04em] leading-[1.02] text-[#141414]">
            Nothing here<span className="text-[#3B4FE4]">.</span>
          </h1>

          <p className="mt-5 text-[13.5px] leading-[1.7] text-[#73706A]">
            The page you&rsquo;re looking for may have moved or no longer exists. Head back home or
            explore the everyday edit.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-5 h-11 px-6 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium tracking-[0.01em] transition-colors"
            >
              <span>Back to home</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
            </Link>

            <Link
              to="/shop"
              className="inline-flex items-center h-11 px-5 border border-[#D8D4CC] hover:border-[#141414] text-[#141414] text-[12px] font-medium transition-colors"
            >
              Browse the edit
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
