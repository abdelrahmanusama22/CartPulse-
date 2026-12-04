import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Mail, MapPin } from 'lucide-react';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';

const TOPICS = [
  'Order status',
  'Returns & exchanges',
  'Sizing advice',
  'Fabric & care',
  'General inquiry',
] as const;

interface FormState {
  fullName: string;
  email: string;
  orderNumber: string;
  topic: string;
  message: string;
}

const INITIAL_FORM: FormState = {
  fullName: '',
  email: '',
  orderNumber: '',
  topic: TOPICS[0],
  message: '',
};

export function ContactPage() {
  const { data } = useStorefrontConfig();
  const cfg = data ?? DEFAULT_STOREFRONT_CONFIG;

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Partial<Record<keyof FormState, string>> = {};

    if (!form.fullName.trim()) {
      nextErrors.fullName = 'Please enter your name.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.message.trim().length < 10) {
      nextErrors.message = 'Please include a few details so our studio team can help.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitted(true);
  };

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
            <li className="text-[#141414]">Contact us</li>
          </ol>
        </nav>

        {/* Header */}
        <section className="pb-10 border-b border-[#E2DFD8]">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-3">
            Here to help &middot; Cairo studio
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="text-[38px] sm:text-[50px] font-semibold tracking-[-0.035em] leading-[1.03] text-[#141414]">
              Contact us.
            </h1>
            <p className="text-[13px] leading-[1.65] text-[#73706A] max-w-[360px]">
              Questions about sizing, an existing order, or a return? Our studio team responds
              within one business day.
            </p>
          </div>
        </section>

        {/* 2-Column Layout */}
        <section className="pt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Left: Studio Info & Quick Links */}
          <div className="lg:col-span-5 space-y-8">
            <div className="bg-[#E8E5DE] border border-[#DFDCD4] p-7 space-y-6">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1">
                  Studio support
                </p>
                <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141414]">
                  Reach {cfg.store_name} directly.
                </h2>
              </div>

              <div className="space-y-4 text-[13px]">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#141414] mt-0.5 shrink-0" strokeWidth={1.6} />
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#73706A]">Email</p>
                    <a
                      href={`mailto:${cfg.contact_email}`}
                      className="text-[#141414] font-medium hover:underline underline-offset-4"
                    >
                      {cfg.contact_email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#141414] mt-0.5 shrink-0" strokeWidth={1.6} />
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#73706A]">
                      Cairo studio hours
                    </p>
                    <p className="text-[#141414]">Sun&ndash;Thu, 10:00 &ndash; 18:00 EET</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#141414] mt-0.5 shrink-0" strokeWidth={1.6} />
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#73706A]">
                      Location
                    </p>
                    <p className="text-[#141414]">Cairo, Egypt</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E2DFD8] pt-6 space-y-3">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium">
                Quick answers
              </p>
              <div className="flex flex-col gap-2.5 text-[13px]">
                <Link
                  to="/faqs"
                  className="inline-flex items-center justify-between py-2.5 border-b border-[#E2DFD8] text-[#141414] hover:opacity-70 transition-opacity"
                >
                  <span>Browse frequently asked questions</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </Link>
                <Link
                  to="/shipping-returns"
                  className="inline-flex items-center justify-between py-2.5 border-b border-[#E2DFD8] text-[#141414] hover:opacity-70 transition-opacity"
                >
                  <span>Shipping timelines &amp; 14-day returns</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </Link>
                <Link
                  to="/size-guide"
                  className="inline-flex items-center justify-between py-2.5 border-b border-[#E2DFD8] text-[#141414] hover:opacity-70 transition-opacity"
                >
                  <span>Check garment measurements</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Interactive Contact Form */}
          <div className="lg:col-span-7">
            {submitted ? (
              <div className="border border-[#E2DFD8] bg-[#FAF8F4] p-8 sm:p-10">
                <CheckCircle2 className="w-6 h-6 text-[#141414] mb-4" strokeWidth={1.5} />
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
                  Message received
                </p>
                <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[#141414]">
                  Thanks, {form.fullName.trim()}. We&rsquo;ve got your note.
                </h2>
                <p className="mt-3 text-[13.5px] leading-[1.7] text-[#73706A] max-w-lg">
                  Our Cairo studio team will reply to{' '}
                  <span className="text-[#141414] font-medium">{form.email.trim()}</span> during
                  studio hours (Sun&ndash;Thu, 10:00 &ndash; 18:00 EET).
                  {form.orderNumber.trim()
                    ? ` Reference order: ${form.orderNumber.trim().toUpperCase()}.`
                    : ''}
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setForm(INITIAL_FORM);
                      setSubmitted(false);
                    }}
                    className="h-10 px-5 border border-[#D8D4CC] hover:border-[#141414] text-[#141414] text-[12px] font-medium transition-colors cursor-pointer"
                  >
                    Send another message
                  </button>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 text-[12px] font-medium text-[#141414] hover:opacity-70 transition-opacity"
                  >
                    <span>Return to the edit</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="border border-[#E2DFD8] bg-[#FAF8F4] p-7 sm:p-9 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-[11px] font-medium text-[#141414] mb-1.5"
                    >
                      Full name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={form.fullName}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, fullName: e.target.value }));
                        if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                      }}
                      placeholder="Nour Ahmed"
                      className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] focus:outline-none text-[13px] text-[#141414] placeholder:text-[#9A958C]"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-[11px] text-[#991B1B]">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-[11px] font-medium text-[#141414] mb-1.5"
                    >
                      Email address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, email: e.target.value }));
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="nour@example.com"
                      className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] focus:outline-none text-[13px] text-[#141414] placeholder:text-[#9A958C]"
                    />
                    {errors.email && (
                      <p className="mt-1 text-[11px] text-[#991B1B]">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-order"
                      className="block text-[11px] font-medium text-[#141414] mb-1.5"
                    >
                      Order number <span className="text-[#73706A] font-normal">(optional)</span>
                    </label>
                    <input
                      id="contact-order"
                      type="text"
                      value={form.orderNumber}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, orderNumber: e.target.value }))
                      }
                      placeholder="VY-2048"
                      className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] focus:outline-none text-[13px] text-[#141414] placeholder:text-[#9A958C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-topic"
                      className="block text-[11px] font-medium text-[#141414] mb-1.5"
                    >
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      value={form.topic}
                      onChange={(e) => setForm((prev) => ({ ...prev, topic: e.target.value }))}
                      className="w-full h-11 px-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] focus:outline-none text-[13px] text-[#141414]"
                    >
                      {TOPICS.map((topic) => (
                        <option key={topic} value={topic}>
                          {topic}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-[11px] font-medium text-[#141414] mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={form.message}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, message: e.target.value }));
                      if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                    }}
                    placeholder="Tell us how we can help..."
                    className="w-full p-3.5 bg-[#F5F3EE] border border-[#D8D4CC] focus:border-[#141414] focus:outline-none text-[13px] text-[#141414] placeholder:text-[#9A958C] resize-y"
                  />
                  {errors.message && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">{errors.message}</p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-between gap-6 h-12 px-6 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] text-[12px] font-medium tracking-[0.01em] transition-colors cursor-pointer"
                  >
                    <span>Send message</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
