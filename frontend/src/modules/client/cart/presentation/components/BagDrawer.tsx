import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useBag } from '../context/BagContext';
import { resolveItemImage } from '../../domain/resolveItemImage';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';
import { formatEGP } from '@/core/utils';

export function BagDrawer() {
  const {
    items,
    totalCount,
    subtotalMinor,
    cartError,
    clearCartError,
    isBagOpen,
    isMutatingCart,
    closeBag,
    updateQuantity,
    removeFromBag,
  } = useBag();
  const { data: storeConfig } = useStorefrontConfig();

  if (!isBagOpen) return null;

  const freeShippingThresholdMinor =
    storeConfig?.free_shipping_threshold_minor ??
    DEFAULT_STOREFRONT_CONFIG.free_shipping_threshold_minor;
  const remainingForFreeShipping = Math.max(0, freeShippingThresholdMinor - subtotalMinor);
  const progressPct =
    freeShippingThresholdMinor <= 0
      ? subtotalMinor > 0
        ? 100
        : 0
      : Math.min(100, (subtotalMinor / freeShippingThresholdMinor) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div className="fixed inset-0 bg-[#141414]/35 transition-opacity" onClick={closeBag} />

      <aside className="relative z-10 w-full max-w-md bg-[#F5F3EE] h-full flex flex-col border-l border-[#E2DFD8]">
        {/* Header */}
        <div className="px-6 h-16 border-b border-[#E2DFD8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-[13px] font-semibold tracking-[-0.01em] text-[#141414]">
              Your bag
            </span>
            <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-[#E8E5DE] text-[10px] font-medium tabular-nums">
              {totalCount}
            </span>
          </div>
          <button
            type="button"
            onClick={closeBag}
            className="p-1.5 text-[#73706A] hover:text-[#141414] transition-colors cursor-pointer"
            aria-label="Close bag"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="px-6 py-3.5 bg-[#E8E5DE] border-b border-[#DFDCD4]">
          <p className="text-[11px] text-[#141414] mb-2">
            {remainingForFreeShipping === 0 && subtotalMinor > 0
              ? 'Good news. Shipping is on us.'
              : `Add ${formatEGP(remainingForFreeShipping)} more for free shipping.`}
          </p>
          <div className="w-full h-[2px] bg-[#D4D0C8]">
            <div
              className="h-full bg-[#141414] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart Mutation Error Banner */}
        {cartError && (
          <div
            role="alert"
            className="px-6 py-2.5 bg-[#FDF2F2] border-b border-[#F2C6C6] flex items-center justify-between gap-3 text-[11.5px] text-[#991B1B]"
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

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#E2DFD8]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-8 h-8 text-[#73706A] mb-3" strokeWidth={1.3} />
              <p className="text-[14px] font-medium text-[#141414]">Your bag is empty.</p>
              <p className="text-[12px] text-[#73706A] mt-1 max-w-[240px]">
                Explore the everyday edit to add timeless essentials to your bag.
              </p>
              <button
                type="button"
                onClick={closeBag}
                className="mt-6 px-5 py-2.5 bg-[#141414] text-[#F5F3EE] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#2A2A2A] transition-colors cursor-pointer"
              >
                Continue shopping
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="py-4 first:pt-0 flex gap-4">
                <Link
                  to={`/products/${item.product_slug}`}
                  onClick={closeBag}
                  className="w-20 h-24 bg-[#DCDAD5] shrink-0 overflow-hidden"
                >
                  <img
                    src={resolveItemImage(item)}
                    alt={item.product_name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.product_slug}`}
                        onClick={closeBag}
                        className="text-[13px] font-medium text-[#141414] hover:underline truncate"
                      >
                        {item.product_name}
                      </Link>
                      <button
                        type="button"
                        disabled={isMutatingCart}
                        onClick={() => void removeFromBag(item.id)}
                        className="text-[#73706A] hover:text-[#141414] p-0.5 cursor-pointer"
                        aria-label={`Remove ${item.product_name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                    <p className="text-[11px] text-[#73706A] mt-0.5">
                      {item.color} / Size {item.size}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#D8D4CC] h-8">
                      <button
                        type="button"
                        disabled={isMutatingCart}
                        onClick={() => void updateQuantity(item.id, item.quantity - 1)}
                        className="w-7 h-full flex items-center justify-center text-[#141414] hover:bg-[#E8E5DE] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" strokeWidth={1.6} />
                      </button>
                      <span className="w-7 text-center text-[12px] text-[#141414] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isMutatingCart || item.quantity >= item.available_stock}
                        onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                        className="w-7 h-full flex items-center justify-center text-[#141414] hover:bg-[#E8E5DE] disabled:opacity-40 cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" strokeWidth={1.6} />
                      </button>
                    </div>

                    <span className="text-[13px] font-medium text-[#141414] tabular-nums">
                      {formatEGP(item.line_total_minor)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E2DFD8] bg-[#F5F3EE] space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#73706A]">Subtotal</span>
              <span className="font-semibold text-[#141414] tabular-nums">
                {formatEGP(subtotalMinor)}
              </span>
            </div>
            <p className="text-[11px] text-[#73706A]">
              Taxes included. Shipping calculated for Egypt.
            </p>
            <div className="grid grid-cols-1 gap-2 pt-1">
              <Link
                to="/checkout"
                onClick={closeBag}
                className="w-full h-12 px-5 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium tracking-[0.02em] flex items-center justify-between transition-colors"
              >
                <span>Continue to checkout</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </Link>
              <Link
                to="/cart"
                onClick={closeBag}
                className="w-full h-10 px-5 border border-[#D8D4CC] hover:border-[#141414] text-[#141414] text-[12px] font-medium flex items-center justify-center transition-colors"
              >
                View full bag
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
