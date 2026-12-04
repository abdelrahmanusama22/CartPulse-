import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useStorefrontOrder } from '../hooks/useCheckout';
import type { OrderDetail } from '@/core/domain';
import { formatEGP } from '@/core/utils';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const stateOrder = (location.state as { order?: OrderDetail } | null)?.order;
  const { data: fetchedOrder, isLoading } = useStorefrontOrder(orderNumber);

  const order = fetchedOrder ?? stateOrder;
  const displayNumber = order?.order_number ?? orderNumber ?? 'VY-1001';

  return (
    <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
      <div className="max-w-[600px] mx-auto text-center">
        {/* Centered Sage Checkmark Circle */}
        <div className="w-16 h-16 rounded-full bg-[#E6EBE0] border border-[#D4DEC9] flex items-center justify-center mx-auto mb-7">
          <Check className="w-6 h-6 text-[#3E5C45]" strokeWidth={1.8} />
        </div>

        <p className="text-[10px] uppercase tracking-[0.18em] text-[#73706A] font-medium mb-3">
          Good choices. Great everydays.
        </p>

        <h1 className="text-[44px] sm:text-[62px] font-semibold tracking-[-0.04em] leading-none text-[#141414]">
          It&rsquo;s yours
          <span className="text-[#3B4FE4]">.</span>
        </h1>

        <p className="text-[13px] text-[#73706A] mt-5 leading-relaxed">
          Thanks for choosing Vayro.
          <br />
          Your next everyday favourites are on their way.
        </p>

        {/* Order Number Ticket (#E8E5DE) */}
        <div className="mt-10 bg-[#E8E5DE] border border-[#DFDCD4] px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#73706A] font-medium">
            Order number
          </span>
          <span className="text-[16px] font-semibold tracking-[-0.01em] text-[#141414] font-mono">
            #{displayNumber}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#2F6A4A] font-medium">
            <Check className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Order confirmed</span>
          </span>
        </div>

        {/* 2-Column Info */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-8 py-4">
          <div>
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2">
              What happens next?
            </p>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[#141414]">
              We&rsquo;ll take it from here.
            </h2>
            <p className="text-[11.5px] text-[#73706A] mt-1.5 leading-relaxed">
              Your order is being prepared. You&rsquo;ll receive an update when it&rsquo;s on the
              move.
            </p>
          </div>

          <div>
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2">
              Estimated delivery
            </p>
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[#141414]">
              3&ndash;5 business days.
            </h2>
            <p className="text-[11.5px] text-[#73706A] mt-1.5 leading-relaxed">
              A little something good, delivered to your door.
            </p>
          </div>
        </div>

        {/* Live Order Receipt Snapshot (if loaded) */}
        {!isLoading && order && order.items.length > 0 && (
          <div className="mt-8 border border-[#E2DFD8] text-left p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DFD8] text-[11px] text-[#73706A]">
              <span className="uppercase tracking-[0.14em]">Order receipt</span>
              <span className="uppercase tracking-[0.12em]">
                {order.payment_method === 'cod' ? 'Cash on delivery' : 'Card'} &middot;{' '}
                {order.payment_status}
              </span>
            </div>
            <ul className="divide-y divide-[#EFECE6] my-3">
              {order.items.map((item) => (
                <li key={item.id} className="py-2.5 flex items-center justify-between text-[12.5px]">
                  <div>
                    <p className="font-medium text-[#141414]">{item.product_name}</p>
                    <p className="text-[11px] text-[#73706A]">
                      {[item.color, item.size ? `Size ${item.size}` : null]
                        .filter(Boolean)
                        .join(' / ')}{' '}
                      &times; {item.quantity}
                    </p>
                  </div>
                  <span className="font-medium text-[#141414] tabular-nums">
                    {formatEGP(item.line_total_minor)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-[#E2DFD8] flex items-center justify-between text-[13px] font-semibold text-[#141414]">
              <span>Total</span>
              <span className="tabular-nums">{formatEGP(order.total_minor)}</span>
            </div>
          </div>
        )}

        {/* Primary CTA */}
        <div className="mt-10 flex flex-col items-center">
          <Link
            to="/"
            className="h-12 px-7 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium tracking-[0.02em] inline-flex items-center gap-8 transition-colors"
          >
            <span>Keep exploring</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
          </Link>

          <p className="mt-6 text-[9.5px] uppercase tracking-[0.16em] text-[#8A857C]">
            Wear it your way. We&rsquo;re glad you&rsquo;re here.
          </p>
        </div>
      </div>
    </div>
  );
}
