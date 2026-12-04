import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock, ShoppingBag } from 'lucide-react';
import { useCustomerAuth } from '@/modules/client/auth';
import { useBag } from '@/modules/client/cart';
import { resolveItemImage } from '@/modules/client/cart';
import { usePlaceOrder } from '../hooks/useCheckout';
import type { PaymentMethod } from '@/core/domain';
import { useValidateStorefrontDiscount } from '@/modules/client/cart';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';
import { extractErrorMessage, extractFieldErrors } from '@/core/network';
import { formatEGP } from '@/core/utils';
import { EGYPT_CITIES, savedAddressRepository } from '@/modules/client/account';

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatCardExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vayro-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CheckoutPage() {
  const { customer } = useCustomerAuth();
  const {
    items,
    subtotalMinor,
    freeShippingThresholdMinor,
    promoCode,
    setPromoCode,
    appliedDiscount,
    setAppliedDiscount,
    isLoadingCart,
  } = useBag();
  const navigate = useNavigate();
  const placeOrderMutation = usePlaceOrder();
  const validateDiscountMutation = useValidateStorefrontDiscount();
  const { data: storeConfig } = useStorefrontConfig();
  const cfg = storeConfig ?? DEFAULT_STOREFRONT_CONFIG;

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  const [email, setEmail] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('Cairo');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  const [promoInput, setPromoInput] = useState(appliedDiscount?.code ?? promoCode);
  const [promoMessage, setPromoMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    appliedDiscount
      ? { type: 'ok', text: `${appliedDiscount.code} applied (${appliedDiscount.label}).` }
      : null
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Prefill from saved default address & signed-in customer profile
  useEffect(() => {
    const saved = savedAddressRepository.read(customer?.id);
    if (saved) {
      setFirstName((prev) => prev || saved.first_name);
      setLastName((prev) => prev || saved.last_name);
      setAddressLine1((prev) => prev || saved.address_line1);
      setAddressLine2((prev) => prev || saved.address_line2);
      setCity((prev) => (prev === 'Cairo' && saved.city ? saved.city : prev));
      setPostalCode((prev) => prev || saved.postal_code);
      setPhone((prev) => prev || saved.phone);
    }
    if (!customer) return;
    setEmail((prev) => prev || customer.email);
    setCardHolder((prev) => prev || customer.full_name);
    const parts = customer.full_name.trim().split(/\s+/);
    if (parts.length > 0) {
      setFirstName((prev) => prev || parts[0]);
      setLastName((prev) => prev || parts.slice(1).join(' '));
    }
  }, [customer]);

  // If store admin disables Cash on Delivery, switch automatically to card.
  useEffect(() => {
    if (!cfg.cod_enabled && paymentMethod === 'cod') {
      setPaymentMethod('card');
    }
  }, [cfg.cod_enabled, paymentMethod]);

  const liveFreeThreshold = cfg.free_shipping_threshold_minor ?? freeShippingThresholdMinor;
  const liveStandardShipping = cfg.standard_shipping_minor;

  const normalizedPromo = appliedDiscount?.code ?? promoCode.trim().toUpperCase();
  const discountMinor = appliedDiscount
    ? appliedDiscount.discount_type === 'percentage'
      ? Math.min(subtotalMinor, Math.round((subtotalMinor * appliedDiscount.value) / 100))
      : Math.min(subtotalMinor, appliedDiscount.value)
    : 0;
  const netSubtotal = Math.max(0, subtotalMinor - discountMinor);
  const effectiveShipping =
    netSubtotal === 0 ? 0 : netSubtotal >= liveFreeThreshold ? 0 : liveStandardShipping;
  const effectiveTotal = netSubtotal + effectiveShipping;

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (paymentMethod === 'card') {
      const cardErrors: Record<string, string> = {};
      if (!cardHolder.trim()) {
        cardErrors.card_holder = 'Enter the cardholder name.';
      }
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 16) {
        cardErrors.card_number = 'Enter a valid 16-digit card number.';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        cardErrors.card_expiry = 'Use MM/YY format.';
      }
      if (!/^\d{3,4}$/.test(cardCvc.trim())) {
        cardErrors.card_cvc = 'Enter a 3 or 4 digit CVC.';
      }
      if (Object.keys(cardErrors).length > 0) {
        setFieldErrors(cardErrors);
        return;
      }
    }

    try {
      const order = await placeOrderMutation.mutateAsync({
        idempotencyKey: idempotencyKeyRef.current,
        payload: {
          email,
          first_name: firstName,
          last_name: lastName,
          address_line1: addressLine1,
          address_line2: addressLine2 || undefined,
          city,
          postal_code: postalCode || undefined,
          country: 'Egypt',
          phone,
          payment_method: paymentMethod,
          discount_code: normalizedPromo || undefined,
        },
      });
      setPromoCode('');
      setAppliedDiscount(null);
      navigate(`/checkout/success/${encodeURIComponent(order.order_number)}`, {
        replace: true,
        state: { order },
      });
    } catch (err) {
      const fields = extractFieldErrors(err);
      if (Object.keys(fields).length > 0) {
        setFieldErrors(fields);
      } else {
        setFormError(extractErrorMessage(err));
      }
      // Rotate idempotency key after a validation/conflict error so a corrected retry can succeed.
      idempotencyKeyRef.current = createIdempotencyKey();
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 pb-20">
      {/* Top Sub-bar */}
      <div className="py-5 border-b border-[#E2DFD8] flex items-center justify-between text-[11px]">
        <Link
          to="/cart"
          className="inline-flex items-center gap-2 text-[#141414] hover:opacity-70 transition-opacity font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
          <span>Back to bag</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#73706A]">
          <Lock className="w-3 h-3" strokeWidth={1.6} />
          <span>Secure checkout</span>
        </span>
      </div>

      {/* Editorial Header */}
      <div className="pt-9 pb-10">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2.5">
          Good things are on their way
        </p>
        <h1 className="text-[36px] sm:text-[46px] font-semibold tracking-[-0.035em] leading-[1.05] text-[#141414]">
          Make it yours.
        </h1>
        <p className="text-[12.5px] text-[#73706A] mt-2">
          Just a few details. Then we&apos;ll take it from here.
        </p>
      </div>

      {!isLoadingCart && items.length === 0 ? (
        <div className="border border-[#E2DFD8] bg-[#E8E5DE]/40 px-6 py-16 text-center">
          <ShoppingBag className="w-7 h-7 text-[#73706A] mx-auto mb-3" strokeWidth={1.4} />
          <p className="text-[15px] font-medium text-[#141414]">Your shopping bag is empty.</p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] text-[#F5F3EE] text-[12px] font-medium"
          >
            <span>Explore the everyday edit</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: 3-Step Checkout Form */}
          <form onSubmit={handleSubmit} noValidate className="lg:col-span-7 space-y-10">
            {formError && (
              <div
                role="alert"
                className="border border-[#141414] bg-[#E8E5DE] px-4 py-3.5 text-[12.5px] text-[#141414]"
              >
                {formError}
              </div>
            )}

            {/* 01 Your details */}
            <section className="pb-8 border-b border-[#E2DFD8] space-y-4">
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141414] flex items-baseline gap-2.5">
                <span className="text-[11px] font-normal text-[#73706A] tabular-nums">01</span>
                <span>Your details</span>
              </h2>

              <div>
                <label htmlFor="chk-email" className="block text-[11px] text-[#5C5954] mb-1.5">
                  Email address
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nour@example.com"
                  className={`w-full h-11 px-3.5 bg-transparent border text-[13px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none ${
                    fieldErrors.email
                      ? 'border-[#991B1B]'
                      : 'border-[#D8D4CC] focus:border-[#141414]'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.email}</p>
                )}
              </div>

              <label className="inline-flex items-center gap-2.5 text-[11.5px] text-[#73706A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#141414]"
                />
                <span>Keep me in the loop with new pieces and good things.</span>
              </label>
            </section>

            {/* 02 A place to send it */}
            <section className="pb-8 border-b border-[#E2DFD8] space-y-4">
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141414] flex items-baseline gap-2.5">
                <span className="text-[11px] font-normal text-[#73706A] tabular-nums">02</span>
                <span>A place to send it</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-first" className="block text-[11px] text-[#5C5954] mb-1.5">
                    First name
                  </label>
                  <input
                    id="chk-first"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Nour"
                    className={`w-full h-11 px-3.5 bg-transparent border text-[13px] text-[#141414] focus:outline-none ${
                      fieldErrors.first_name
                        ? 'border-[#991B1B]'
                        : 'border-[#D8D4CC] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.first_name && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.first_name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="chk-last" className="block text-[11px] text-[#5C5954] mb-1.5">
                    Last name
                  </label>
                  <input
                    id="chk-last"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Ahmed"
                    className={`w-full h-11 px-3.5 bg-transparent border text-[13px] text-[#141414] focus:outline-none ${
                      fieldErrors.last_name
                        ? 'border-[#991B1B]'
                        : 'border-[#D8D4CC] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.last_name && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.last_name}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="chk-addr1" className="block text-[11px] text-[#5C5954] mb-1.5">
                  Address
                </label>
                <input
                  id="chk-addr1"
                  type="text"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="24 Sample Street, Maadi"
                  className={`w-full h-11 px-3.5 bg-transparent border text-[13px] text-[#141414] focus:outline-none ${
                    fieldErrors.address_line1
                      ? 'border-[#991B1B]'
                      : 'border-[#D8D4CC] focus:border-[#141414]'
                  }`}
                />
                {fieldErrors.address_line1 && (
                  <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.address_line1}</p>
                )}
              </div>

              <div>
                <label htmlFor="chk-addr2" className="block text-[11px] text-[#5C5954] mb-1.5">
                  Apartment, floor, etc. <span className="text-[#8A857C]">(optional)</span>
                </label>
                <input
                  id="chk-addr2"
                  type="text"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  placeholder="A few more details, if needed"
                  className="w-full h-11 px-3.5 bg-transparent border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-city" className="block text-[11px] text-[#5C5954] mb-1.5">
                    City
                  </label>
                  <select
                    id="chk-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] focus:outline-none cursor-pointer"
                  >
                    {EGYPT_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="chk-postal" className="block text-[11px] text-[#5C5954] mb-1.5">
                    Postal code
                  </label>
                  <input
                    id="chk-postal"
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="11728"
                    className="w-full h-11 px-3.5 bg-transparent border border-[#D8D4CC] focus:border-[#141414] text-[13px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-[11px] text-[#5C5954] mb-1.5">
                  Phone number
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="010 0000 0000"
                  className={`w-full h-11 px-3.5 bg-transparent border text-[13px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none ${
                    fieldErrors.phone
                      ? 'border-[#991B1B]'
                      : 'border-[#D8D4CC] focus:border-[#141414]'
                  }`}
                />
                {fieldErrors.phone && (
                  <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.phone}</p>
                )}
              </div>
            </section>

            {/* 03 The finishing touch */}
            <section className="space-y-4">
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141414] flex items-baseline gap-2.5">
                <span className="text-[11px] font-normal text-[#73706A] tabular-nums">03</span>
                <span>The finishing touch</span>
              </h2>

              <div className="space-y-3">
                {cfg.cod_enabled && (
                  <label
                    className={`flex items-center justify-between p-4 border cursor-pointer transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[#141414] bg-[#EFECE6]/60'
                        : 'border-[#D8D4CC] hover:border-[#8A857C]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment_method"
                        value="cod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="accent-[#141414]"
                      />
                      <div>
                        <p className="text-[13px] font-medium text-[#141414]">Cash on delivery</p>
                        <p className="text-[11px] text-[#73706A]">Pay when your pieces arrive.</p>
                      </div>
                    </div>
                    <ShoppingBag className="w-4 h-4 text-[#5C5954]" strokeWidth={1.5} />
                  </label>
                )}

                <div
                  className={`border transition-colors ${
                    paymentMethod === 'card'
                      ? 'border-[#141414] bg-[#EFECE6]/60'
                      : 'border-[#D8D4CC] hover:border-[#8A857C]'
                  }`}
                >
                  <label className="flex items-center justify-between p-4 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment_method"
                        value="card"
                        checked={paymentMethod === 'card'}
                        onChange={() => setPaymentMethod('card')}
                        className="accent-[#141414]"
                      />
                      <div>
                        <p className="text-[13px] font-medium text-[#141414]">
                          Credit or debit card
                        </p>
                        <p className="text-[11px] text-[#73706A]">
                          Secure sandbox payment capture (marks order paid instantly).
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold tracking-[0.06em] text-[#141414]">
                      VISA
                    </span>
                  </label>

                  {paymentMethod === 'card' && (
                    <div className="px-4 pb-5 pt-2 border-t border-[#D8D4CC]/80 space-y-3.5 bg-[#F5F3EE]/80">
                      <div>
                        <label
                          htmlFor="chk-card-holder"
                          className="block text-[11px] text-[#5C5954] mb-1.5"
                        >
                          Cardholder name
                        </label>
                        <input
                          id="chk-card-holder"
                          type="text"
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value)}
                          placeholder="Nour Ahmed"
                          className={`w-full h-10 px-3 bg-[#FAF8F4] border text-[12.5px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none ${
                            fieldErrors.card_holder
                              ? 'border-[#991B1B]'
                              : 'border-[#D8D4CC] focus:border-[#141414]'
                          }`}
                        />
                        {fieldErrors.card_holder && (
                          <p className="mt-1 text-[11px] text-[#991B1B]">
                            {fieldErrors.card_holder}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="chk-card-number"
                          className="block text-[11px] text-[#5C5954] mb-1.5"
                        >
                          Card number
                        </label>
                        <input
                          id="chk-card-number"
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-number"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                          placeholder="4242 4242 4242 4242"
                          className={`w-full h-10 px-3 bg-[#FAF8F4] border font-mono text-[12.5px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none ${
                            fieldErrors.card_number
                              ? 'border-[#991B1B]'
                              : 'border-[#D8D4CC] focus:border-[#141414]'
                          }`}
                        />
                        {fieldErrors.card_number && (
                          <p className="mt-1 text-[11px] text-[#991B1B]">
                            {fieldErrors.card_number}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="chk-card-expiry"
                            className="block text-[11px] text-[#5C5954] mb-1.5"
                          >
                            Expiry (MM/YY)
                          </label>
                          <input
                            id="chk-card-expiry"
                            type="text"
                            inputMode="numeric"
                            autoComplete="cc-exp"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(formatCardExpiry(e.target.value))}
                            placeholder="08/29"
                            className={`w-full h-10 px-3 bg-[#FAF8F4] border font-mono text-[12.5px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none ${
                              fieldErrors.card_expiry
                                ? 'border-[#991B1B]'
                                : 'border-[#D8D4CC] focus:border-[#141414]'
                            }`}
                          />
                          {fieldErrors.card_expiry && (
                            <p className="mt-1 text-[11px] text-[#991B1B]">
                              {fieldErrors.card_expiry}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="chk-card-cvc"
                            className="block text-[11px] text-[#5C5954] mb-1.5"
                          >
                            CVC
                          </label>
                          <input
                            id="chk-card-cvc"
                            type="text"
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            maxLength={4}
                            value={cardCvc}
                            onChange={(e) =>
                              setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                            }
                            placeholder="123"
                            className={`w-full h-10 px-3 bg-[#FAF8F4] border font-mono text-[12.5px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none ${
                              fieldErrors.card_cvc
                                ? 'border-[#991B1B]'
                                : 'border-[#D8D4CC] focus:border-[#141414]'
                            }`}
                          />
                          {fieldErrors.card_cvc && (
                            <p className="mt-1 text-[11px] text-[#991B1B]">
                              {fieldErrors.card_cvc}
                            </p>
                          )}
                        </div>
                      </div>

                      <p className="text-[10.5px] text-[#73706A]">
                        Sandbox preview &mdash; card details are validated client-side and never
                        stored on the server.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={placeOrderMutation.isPending || items.length === 0}
                  className="w-full h-12 px-5 bg-[#141414] hover:bg-[#262626] disabled:opacity-60 text-[#F5F3EE] text-[12px] font-medium tracking-[0.02em] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>
                    {placeOrderMutation.isPending
                      ? 'Placing order…'
                      : `Place order · ${formatEGP(effectiveTotal)}`}
                  </span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
                </button>
                <p className="text-[10px] text-[#73706A] text-center mt-3">
                  By placing your order, you agree to our{' '}
                  <Link
                    to="/terms-of-service"
                    className="underline underline-offset-2 hover:text-[#141414]"
                  >
                    terms of service
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy-policy"
                    className="underline underline-offset-2 hover:text-[#141414]"
                  >
                    privacy policy
                  </Link>
                  .
                </p>
              </div>
            </section>
          </form>

          {/* Right Column: Your Order Summary Card (#E8E5DE) */}
          <aside className="lg:col-span-5 bg-[#E8E5DE] border border-[#DFDCD4] p-6 sm:p-8 lg:sticky lg:top-24">
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
              A good choice, all together
            </p>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141414] pb-5">
              Your order
            </h2>

            {/* Line Items */}
            <div className="divide-y divide-[#D8D4CC] border-b border-[#D8D4CC] mb-5">
              {items.map((item) => (
                <div key={item.id} className="py-3.5 first:pt-0 flex items-center gap-3.5">
                  <div className="w-14 h-16 bg-[#DCDAD5] shrink-0 overflow-hidden">
                    <img
                      src={resolveItemImage(item)}
                      alt={item.product_name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12.5px] font-medium text-[#141414] truncate">
                      {item.product_name}
                    </p>
                    <p className="text-[11px] text-[#73706A]">
                      {item.color} / Size {item.size}
                    </p>
                    <p className="text-[10.5px] text-[#73706A] mt-0.5">Qty {item.quantity}</p>
                  </div>
                  <span className="text-[12.5px] font-medium text-[#141414] tabular-nums shrink-0">
                    {formatEGP(item.line_total_minor)}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-2.5 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-[#5C5954]">Subtotal</span>
                <span className="font-medium text-[#141414] tabular-nums">
                  {formatEGP(subtotalMinor)}
                </span>
              </div>
              {discountMinor > 0 && (
                <div className="flex items-center justify-between text-[#2F6A4A]">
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

            {/* Promo Input */}
            <form onSubmit={handleApplyPromo} className="mt-5 pb-5 border-b border-[#D8D4CC]">
              <div className="flex items-stretch gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Have a discount code?"
                  className="flex-1 h-9 px-3 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] text-[12px] text-[#141414] placeholder:text-[#8A857C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 border border-[#D8D4CC] hover:border-[#141414] text-[12px] font-medium text-[#141414] cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {promoMessage && (
                <p
                  className={`mt-1.5 text-[11px] ${
                    promoMessage.type === 'ok' ? 'text-[#2F6A4A]' : 'text-[#991B1B]'
                  }`}
                >
                  {promoMessage.text}
                </p>
              )}
            </form>

            {/* Grand Total */}
            <div className="pt-5">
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

              <div className="mt-5 pt-4 border-t border-[#D8D4CC] flex flex-col items-center gap-2 text-center">
                <p className="inline-flex items-center gap-1.5 text-[10.5px] text-[#73706A]">
                  <Lock className="w-3 h-3" strokeWidth={1.6} />
                  <span>A safe place for your details</span>
                </p>
                <p className="text-[10px] text-[#73706A] flex items-center gap-3">
                  <span className="font-bold text-[#141414]">VISA</span>
                  <span className="font-medium">mastercard</span>
                  <span>Cash on delivery</span>
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
