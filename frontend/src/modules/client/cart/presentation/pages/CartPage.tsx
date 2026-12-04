import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Lock, Minus, Plus, RotateCcw, ShoppingBag, X } from 'lucide-react';
import { useBag } from '../context/BagContext';
import { resolveItemImage } from '../../domain/resolveItemImage';
import { useValidateStorefrontDiscount } from '../hooks/useCart';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';
import { extractErrorMessage } from '@/core/network';
import { formatEGP } from '@/core/utils';

export function CartPage() {
  const {
    items,
    totalCount,
    subtotalMinor,
    freeShippingThresholdMinor,
    promoCode,
    setPromoCode,
    appliedDiscount,
    setAppliedDiscount,
    cartError,
    clearCartError,
    isLoadingCart,
    isMutatingCart,
    updateQuantity,
    removeFromBag,
  } = useBag();

  const validateDiscountMutation = useValidateStorefrontDiscount();
  const [promoInput, setPromoInput] = useState(appliedDiscount?.code ?? promoCode);
  const [promoMessage, setPromoMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    appliedDiscount
      ? { type: 'ok', text: `${appliedDiscount.code} applied (${appliedDiscount.label}).` }
      : null
  );

  useEffect(() => {
    if (!appliedDiscount && !promoCode) {
      setPromoInput('');
      setPromoMessage(null);
    }
  }, [appliedDiscount, promoCode]);

  const { data: storeConfig } = useStorefrontConfig();
  const cfg = storeConfig ?? DEFAULT_STOREFRONT_CONFIG;
  const liveFreeThreshold = cfg.free_shipping_threshold_minor ?? freeShippingThresholdMinor;
  const liveStandardShipping = cfg.standard_shipping_minor;

  const discountMinor = appliedDiscount
    ? appliedDiscount.discount_type === 'percentage'
      ? Math.min(subtotalMinor, Math.round((subtotalMinor * appliedDiscount.value) / 100))
      : Math.min(subtotalMinor, appliedDiscount.value)
    : 0;
  const normalizedPromo = appliedDiscount?.code ?? '';
  const netSubtotal = Math.max(0, subtotalMinor - discountMinor);
  const effectiveShipping =
    netSubtotal === 0 ? 0 : netSubtotal >= liveFreeThreshold ? 0 : liveStandardShipping;
  const effectiveTotal = netSubtotal + effectiveShipping;

  const remainingForFreeShipping = Math.max(0, liveFreeThreshold - netSubtotal);
  const progressPct =
    liveFreeThreshold > 0 ? Math.min(100, (netSubtotal / liveFreeThreshold) * 100) : 100;

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoCode('');
      setAppliedDiscount(null);
      setPromoMessage(null);
      return;
    }
    try {
      const res = await validateDiscountMutation.mutateAsync({ code, subtotalMinor });
      setPromoCode(res.code);
      setAppliedDiscount(res);
      setPromoMessage({ type: 'ok', text: `${res.code} applied — ${res.label}.` });
    } catch (err) {
      setPromoCode('');
      setAppliedDiscount(null);
      setPromoMessage({ type: 'err', text: extractErrorMessage(err) });
    }
  };

  return (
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
          <li className="text-[#141414]">Shopping bag</li>
        </ol>
      </nav>

      {/* Editorial Header */}
      <div className="pb-8">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2.5">
          Good pieces. Great choices.
        </p>
        <h1 className="text-[36px] sm:text-[46px] font-semibold tracking-[-0.035em] leading-[1.05] text-[#141414]">
          Your bag{' '}
          <span className="font-normal text-[#73706A] text-[22px] sm:text-[26px] tabular-nums">
            ({totalCount})
          </span>
        </h1>
        <p className="text-[12.5px] text-[#73706A] mt-2">
          A little closer to your next everyday favourites.
        </p>
      </div>

      {isLoadingCart ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 space-y-5">
            <div className="h-14 bg-[#E8E5DE]" />
            <div className="h-32 bg-[#E8E5DE]" />
          </div>
          <div className="lg:col-span-5 h-80 bg-[#E8E5DE]" />
        </div>
      ) : items.length === 0 ? (
        <div className="border border-[#E2DFD8] bg-[#E8E5DE]/40 px-6 py-20 text-center">
          <ShoppingBag className="w-8 h-8 text-[#73706A] mx-auto mb-3" strokeWidth={1.3} />
          <h2 className="text-[18px] font-semibold text-[#141414]">Your bag is empty.</h2>
          <p className="text-[12.5px] text-[#73706A] mt-1.5 max-w-sm mx-auto">
            Explore the everyday edit to discover heavyweight essentials cut in Cairo.
          </p>
          <Link
            to="/"
            className="mt-7 inline-flex items-center gap-2 px-6 py-3 bg-[#141414] text-[#F5F3EE] text-[12px] font-medium hover:bg-[#262626] transition-colors"
          >
            <span>Explore the everyday edit</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Shipping Banner + Items */}
          <div className="lg:col-span-7">
            {cartError && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 bg-[#FDF2F2] border border-[#F2C6C6] flex items-center justify-between gap-3 text-[12px] text-[#991B1B]"
              >
                <span>{cartError}</span>
                <button
                  type="button"
                  onClick={clearCartError}
                  className="text-[#991B1B] hover:opacity-70 p-0.5 cursor-pointer shrink-0"
                  aria-label="Dismiss bag error"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.6} />
                </button>
              </div>
            )}

            {/* Free Shipping Progress Banner */}
            <div className="bg-[#ECEEE7] border border-[#DCE0D5] px-5 py-4 mb-6">
              <div className="flex items-center gap-2 text-[12px] text-[#2F4A36] mb-2.5">
                {remainingForFreeShipping === 0 ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span>Good news. Shipping is on us.</span>
                  </>
                ) : (
                  <span className="text-[#141414]">
                    Add <strong>{formatEGP(remainingForFreeShipping)}</strong> more for free
                    shipping across Egypt.
                  </span>
                )}
              </div>
              <div className="w-full h-[2px] bg-[#D6DAD0]">
                <div
                  className="h-full bg-[#4A6B52] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Bag Items */}
            <div className="divide-y divide-[#E2DFD8] border-b border-[#E2DFD8]">
              {items.map((item) => (
                <div key={item.id} className="py-6 first:pt-2 flex gap-5">
                  <Link
                    to={`/products/${item.product_slug}`}
                    className="w-24 h-28 sm:w-28 sm:h-32 bg-[#DCDAD5] shrink-0 overflow-hidden"
                  >
                    <img
                      src={resolveItemImage(item)}
                      alt={item.product_name}
                      className="w-full h-full object-cover object-center"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link
                          to={`/products/${item.product_slug}`}
                          className="text-[14px] font-medium text-[#141414] hover:underline"
                        >
                          {item.product_name}
                        </Link>
                        <p className="text-[11.5px] text-[#73706A] mt-1">
                          {item.color} / Size {item.size}
                        </p>
                      </div>
                      <span className="text-[14px] font-medium text-[#141414] tabular-nums shrink-0">
                        {formatEGP(item.line_total_minor)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-4">
                      <div className="inline-flex items-center border border-[#D8D4CC] h-9">
                        <button
                          type="button"
                          disabled={isMutatingCart}
                          onClick={() => void updateQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-9 h-full flex items-center justify-center text-[#141414] hover:bg-[#E8E5DE] transition-colors cursor-pointer"
                        >
                          <Minus className="w-3 h-3" strokeWidth={1.6} />
                        </button>
                        <span className="w-8 text-center text-[12px] font-medium text-[#141414] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={isMutatingCart || item.quantity >= item.available_stock}
                          onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-9 h-full flex items-center justify-center text-[#141414] hover:bg-[#E8E5DE] disabled:opacity-40 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" strokeWidth={1.6} />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isMutatingCart}
                        onClick={() => void removeFromBag(item.id)}
                        className="text-[11.5px] text-[#73706A] hover:text-[#141414] underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Links & Returns Note */}
            <div className="pt-6 space-y-5">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 text-[12px] font-medium text-[#141414] hover:opacity-70 transition-opacity"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Continue exploring</span>
              </Link>

              <div className="flex items-start gap-2.5 text-[11.5px] text-[#73706A] pt-1">
                <RotateCcw className="w-3.5 h-3.5 text-[#73706A] mt-0.5 shrink-0" strokeWidth={1.5} />
                <div>
                  <p className="text-[#5C5954] font-medium">Changed your mind? Returns are easy.</p>
                  <p className="mt-0.5">You have 14 days to find your perfect fit.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary (#E8E5DE) */}
          <aside className="lg:col-span-5 bg-[#E8E5DE] border border-[#DFDCD4] p-6 sm:p-8">
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
              A good choice, all together
            </p>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141414] pb-5">
              Order summary
            </h2>

            <div className="space-y-3 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-[#5C5954]">Subtotal</span>
                <span className="font-medium text-[#141414] tabular-nums">
                  {formatEGP(subtotalMinor)}
                </span>
              </div>

              {discountMinor > 0 && (
                <div className="flex items-center justify-between text-emerald-800">
                  <span>Discount ({normalizedPromo})</span>
                  <span className="font-medium tabular-nums">−{formatEGP(discountMinor)}</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-[#5C5954]">Shipping</span>
                <span
                  className={`font-medium ${
                    effectiveShipping === 0 ? 'text-[#2F6A4A]' : 'text-[#141414] tabular-nums'
                  }`}
                >
                  {effectiveShipping === 0 ? 'On us' : formatEGP(effectiveShipping)}
                </span>
              </div>
            </div>

            {/* Discount Code Form */}
            <form onSubmit={handleApplyPromo} className="mt-5 pb-5 border-b border-[#D8D4CC]">
              <div className="flex items-stretch gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Have a discount code?"
                  aria-label="Discount code"
                  className="flex-1 h-10 px-3 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[12px] text-[#141414] placeholder:text-[#8A857C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-10 px-4 border border-[#D8D4CC] hover:border-[#141414] bg-transparent text-[12px] font-medium text-[#141414] transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {promoMessage && (
                <p
                  className={`mt-2 text-[11px] ${
                    promoMessage.type === 'ok' ? 'text-[#2F6A4A]' : 'text-[#991B1B]'
                  }`}
                >
                  {promoMessage.text}
                </p>
              )}
            </form>

            {/* Total */}
            <div className="py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-medium text-[#141414]">Total</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[22px] font-semibold tracking-[-0.02em] text-[#141414] tabular-nums">
                    {formatEGP(effectiveTotal)}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.08em] text-[#73706A]">
                    EGP
                  </span>
                </div>
              </div>
              <p className="text-[10.5px] text-[#73706A] mt-1">
                Taxes included. Shipping calculated for Egypt.
              </p>
            </div>

            {/* Primary Checkout CTA */}
            <Link
              to="/checkout"
              className="w-full h-12 px-5 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium tracking-[0.02em] flex items-center justify-between transition-colors"
            >
              <span>Continue to checkout</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
            </Link>

            <div className="mt-4 flex flex-col items-center gap-2 text-center">
              <p className="inline-flex items-center gap-1.5 text-[10.5px] text-[#73706A]">
                <Lock className="w-3 h-3" strokeWidth={1.6} />
                <span>Safe, simple checkout</span>
              </p>
              <p className="text-[10px] text-[#73706A] flex items-center gap-3 tracking-[0.04em]">
                <span className="font-bold text-[#141414]">VISA</span>
                <span className="font-medium">mastercard</span>
                <span>Cash on delivery</span>
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
