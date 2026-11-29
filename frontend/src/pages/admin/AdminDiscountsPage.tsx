import { useState } from 'react';
import { ArrowRight, Check, Copy, Plus, TicketPercent, X } from 'lucide-react';
import {
  useAdminDiscounts,
  useCreateAdminDiscount,
  useToggleDiscountStatus,
} from '../../api/adminInsights';
import { extractErrorMessage, extractFieldErrors } from '../../api/client';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { formatEGP } from '../../lib/format';

export function AdminDiscountsPage() {
  const { data: discounts = [], isLoading, isError, error } = useAdminDiscounts();
  const createMutation = useCreateAdminDiscount();
  const toggleMutation = useToggleDiscountStatus();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Create form state
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [valueInput, setValueInput] = useState('10');
  const [minOrderEgp, setMinOrderEgp] = useState('0');
  const [maxUsesInput, setMaxUsesInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleCopy = async (id: string, codeText: string) => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const rawVal = Number(valueInput);
    const rawMin = Number(minOrderEgp || '0');
    const rawMax = maxUsesInput.trim() === '' ? null : Number(maxUsesInput);

    if (Number.isNaN(rawVal) || rawVal <= 0) {
      setFieldErrors({ value: 'Enter a valid value greater than 0.' });
      return;
    }

    const valuePayload = discountType === 'percentage' ? Math.round(rawVal) : Math.round(rawVal * 100);
    const minOrderMinor = Math.round(Math.max(0, rawMin) * 100);

    try {
      await createMutation.mutateAsync({
        code: code.trim().toUpperCase(),
        discount_type: discountType,
        value: valuePayload,
        min_order_minor: minOrderMinor,
        max_uses: rawMax !== null && !Number.isNaN(rawMax) ? Math.floor(rawMax) : null,
        status: 'active',
      });
      setModalOpen(false);
      setCode('');
      setValueInput('10');
      setMinOrderEgp('0');
      setMaxUsesInput('');
    } catch (err) {
      const fields = extractFieldErrors(err);
      if (Object.keys(fields).length > 0) {
        setFieldErrors(fields);
      } else {
        setFormError(extractErrorMessage(err));
      }
    }
  };

  return (
    <AdminLayout breadcrumb="Discounts">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
            A little something extra
          </p>
          <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight text-[#141414]">
            Discounts
          </h1>
          <p className="text-[12.5px] text-[#73706A] mt-1">
            Thoughtful offers for the people who choose Vayro.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setFieldErrors({});
            setModalOpen(true);
          }}
          className="h-9 px-4 bg-[#141414] hover:bg-[#262626] rounded-md text-[12px] font-medium text-[#F5F3EE] inline-flex items-center gap-1.5 transition-colors w-fit cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
          <span>Create discount</span>
        </button>
      </div>

      {/* 2-Column Discount Cards Grid */}
      <section className="mt-6">
        {isError ? (
          <div className="bg-white border border-[#E6E3DC] rounded-xl p-10 text-center text-[12.5px] text-[#73706A]">
            {extractErrorMessage(error)}
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-pulse">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-64 bg-white border border-[#E6E3DC] rounded-xl" />
            ))}
          </div>
        ) : discounts.length === 0 ? (
          <div className="bg-white border border-[#E6E3DC] rounded-xl p-14 text-center">
            <TicketPercent className="w-7 h-7 text-[#8A857C] mx-auto mb-2.5" strokeWidth={1.4} />
            <p className="text-[14px] font-medium text-[#141414]">No discount codes yet.</p>
            <p className="text-[12px] text-[#73706A] mt-1">
              Create a percentage or fixed-amount offer to boost conversion at checkout.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {discounts.map((d) => {
              const isActive = d.status === 'active';
              const hasLimit = d.max_uses !== null && d.max_uses > 0;
              const pct = hasLimit
                ? Math.min(100, (d.used_count / d.max_uses!) * 100)
                : d.used_count > 0
                  ? 20
                  : 0;
              const remaining = hasLimit ? Math.max(0, d.max_uses! - d.used_count) : null;

              return (
                <article
                  key={d.id}
                  className="bg-white border border-[#E6E3DC] rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    {/* Top Row: Icon + Status Pill */}
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-[#EFECE6] flex items-center justify-center text-[#5C5954]">
                        <TicketPercent className="w-4 h-4" strokeWidth={1.6} />
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-medium ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-[#F1EFEA] text-[#73706A]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-emerald-600' : 'bg-[#8A857C]'
                          }`}
                        />
                        {isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>

                    {/* Headline */}
                    <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-[#141414] mt-5">
                      {d.label}
                    </h2>

                    {/* Click-to-copy Code Pill */}
                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() => void handleCopy(d.id, d.code)}
                        className="px-4 py-2 rounded-md bg-[#F7F6F2] border border-[#E6E3DC] hover:border-[#141414] inline-flex items-center gap-2.5 text-[12px] font-mono font-semibold tracking-[0.06em] text-[#141414] transition-colors cursor-pointer"
                        title="Click to copy code"
                      >
                        <span>{d.code}</span>
                        {copiedId === d.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2} />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#73706A]" strokeWidth={1.6} />
                        )}
                      </button>
                    </div>

                    {/* Min Order Subtitle */}
                    <p className="text-[11.5px] text-[#73706A] mt-4">
                      {d.min_order_minor > 0
                        ? `Orders over ${formatEGP(d.min_order_minor)}`
                        : 'No minimum order'}
                    </p>
                  </div>

                  {/* Usage Progress & Toggle */}
                  <div className="mt-6">
                    <div className="flex items-center justify-between text-[11px] mb-2">
                      <span className="text-[#8A857C]">Usage</span>
                      <span className="font-semibold text-[#141414] tabular-nums">
                        {d.used_count} / {hasLimit ? d.max_uses : '∞'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#EFECE6] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#3B4FE4] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-3.5 flex items-center justify-between text-[11.5px]">
                      <span className="text-[#8A857C] tabular-nums">
                        {remaining !== null ? `${remaining} uses remaining` : 'Unlimited uses'}
                      </span>

                      <button
                        type="button"
                        disabled={toggleMutation.isPending}
                        onClick={() =>
                          void toggleMutation.mutateAsync({
                            id: d.id,
                            status: isActive ? 'paused' : 'active',
                          })
                        }
                        className="inline-flex items-center gap-1.5 font-medium text-[#141414] hover:opacity-70 transition-opacity cursor-pointer"
                      >
                        <span>{isActive ? 'Pause' : 'Activate'}</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Create Discount Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create discount"
        >
          <div className="fixed inset-0 bg-[#141414]/45" onClick={() => setModalOpen(false)} />
          <div className="relative z-10 w-full max-w-md bg-[#FAF9F6] border border-[#E2DFD8] rounded-xl p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8E5DE]">
              <div>
                <h2 className="text-[19px] font-semibold text-[#141414]">Create discount</h2>
                <p className="text-[12px] text-[#73706A] mt-0.5">
                  Codes work immediately on the storefront bag and checkout.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#73706A] hover:text-[#141414] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} noValidate className="mt-5 space-y-4">
              {formError && (
                <div className="border border-[#141414] bg-[#E8E5DE] px-3.5 py-2.5 text-[12px]">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-[11.5px] font-medium text-[#141414] mb-1.5">
                  Discount code
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="SUMMER15"
                  className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] font-mono uppercase focus:outline-none ${
                    fieldErrors.code ? 'border-[#991B1B]' : 'border-[#E2DFD8] focus:border-[#141414]'
                  }`}
                />
                {fieldErrors.code && (
                  <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.code}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-medium text-[#141414] mb-1.5">
                    Type
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                    className="w-full h-10 px-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] focus:outline-none cursor-pointer"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed amount (EGP)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#141414] mb-1.5">
                    {discountType === 'percentage' ? 'Percent off (%)' : 'Amount off (EGP)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={discountType === 'percentage' ? 90 : undefined}
                    required
                    value={valueInput}
                    onChange={(e) => setValueInput(e.target.value)}
                    className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] tabular-nums focus:outline-none ${
                      fieldErrors.value
                        ? 'border-[#991B1B]'
                        : 'border-[#E2DFD8] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.value && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.value}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-medium text-[#141414] mb-1.5">
                    Min order (EGP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minOrderEgp}
                    onChange={(e) => setMinOrderEgp(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] tabular-nums focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[#141414] mb-1.5">
                    Max uses (optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={maxUsesInput}
                    onChange={(e) => setMaxUsesInput(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full h-10 px-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 bg-white border border-[#E2DFD8] rounded-md text-[12px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="h-9 px-4 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{createMutation.isPending ? 'Creating…' : 'Create discount'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
