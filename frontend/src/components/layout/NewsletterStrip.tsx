import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';

export function NewsletterStrip() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <section className="w-full bg-[#E8E5DE] border-t border-[#DFDCD4]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left copy */}
          <div className="lg:col-span-6">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2.5">
              A little Vayro in your inbox
            </p>
            <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] text-[#141414] leading-tight">
              Be part of what&apos;s next.
            </h2>
            <p className="text-[12px] sm:text-[13px] text-[#73706A] mt-2 leading-relaxed">
              New pieces, fresh perspectives, and a few good things along the way.
            </p>
          </div>

          {/* Right underline form */}
          <div className="lg:col-span-5 lg:col-start-8">
            {subscribed ? (
              <div className="flex items-center gap-2.5 py-3 border-b border-[#141414]/40 text-[13px] text-[#141414]">
                <Check className="w-4 h-4 text-[#141414]" strokeWidth={1.8} />
                <span>You&apos;re on the list. Welcome to VAYRO.</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="flex items-center border-b border-[#141414]/30 focus-within:border-[#141414] transition-colors pb-2.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email address"
                    aria-label="Your email address"
                    className="w-full bg-transparent text-[13px] text-[#141414] placeholder:text-[#73706A] focus:outline-none pr-3"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe to newsletter"
                    className="p-1 text-[#141414] hover:translate-x-0.5 transition-transform cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                </div>
                <p className="text-[10px] text-[#73706A] mt-2.5">
                  By subscribing you agree to receive emails from Vayro.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
