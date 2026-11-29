import { useEffect, useState } from 'react';
import { Check, ChevronDown, CreditCard, Store, Truck } from 'lucide-react';
import {
  useAdminStoreSettings,
  useUpdateAdminStoreSettings,
} from '../../api/storeConfig';
import { extractErrorMessage, extractFieldErrors } from '../../api/client';
import { AdminLayout } from '../../components/admin/AdminLayout';

export function AdminSettingsPage() {
  const { data: settings, isLoading, isError, error, refetch } = useAdminStoreSettings();
  const updateMutation = useUpdateAdminStoreSettings();

  const [storeName, setStoreName] = useState('Vayro');
  const [contactEmail, setContactEmail] = useState('hello@vayro.example');
  const [currency, setCurrency] = useState('EGP');
  const [timezone, setTimezone] = useState('Africa/Cairo');
  const [standardShippingEgp, setStandardShippingEgp] = useState('65');
  const [freeShippingAboveEgp, setFreeShippingAboveEgp] = useState('2000');
  const [lowStockThreshold, setLowStockThreshold] = useState('10');
  const [codEnabled, setCodEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const [savedToast, setSavedToast] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!settings) return;
    setStoreName(settings.store_name);
    setContactEmail(settings.contact_email);
    setCurrency(settings.currency);
    setTimezone(settings.timezone);
    setStandardShippingEgp(String(settings.standard_shipping_minor / 100));
    setFreeShippingAboveEgp(String(settings.free_shipping_threshold_minor / 100));
    setLowStockThreshold(String(settings.low_stock_threshold));
    setCodEnabled(settings.cod_enabled);
    setNotificationsEnabled(settings.notifications_enabled);
  }, [settings]);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSavedToast(false);

    const stdShip = Number(standardShippingEgp);
    const freeThresh = Number(freeShippingAboveEgp);
    const lowThresh = Number(lowStockThreshold);

    if (Number.isNaN(stdShip) || stdShip < 0) {
      setFieldErrors({ standard_shipping_minor: 'Enter a valid non-negative shipping amount.' });
      return;
    }
    if (Number.isNaN(freeThresh) || freeThresh < 0) {
      setFieldErrors({ free_shipping_threshold_minor: 'Enter a valid free-shipping threshold.' });
      return;
    }
    if (Number.isNaN(lowThresh) || lowThresh < 0) {
      setFieldErrors({ low_stock_threshold: 'Enter a valid low-stock threshold.' });
      return;
    }

    try {
      await updateMutation.mutateAsync({
        store_name: storeName,
        contact_email: contactEmail,
        currency,
        timezone,
        standard_shipping_minor: Math.round(stdShip * 100),
        free_shipping_threshold_minor: Math.round(freeThresh * 100),
        low_stock_threshold: Math.floor(lowThresh),
        cod_enabled: codEnabled,
        notifications_enabled: notificationsEnabled,
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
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
    <AdminLayout breadcrumb="Store settings">
      <form onSubmit={handleSave} noValidate className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
              Make it yours
            </p>
            <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight text-[#141414]">
              Store settings
            </h1>
            <p className="text-[12.5px] text-[#73706A] mt-1">
              The details that keep your store running.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {savedToast && (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-emerald-700 font-medium">
                <Check className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Saved &amp; synced to storefront</span>
              </span>
            )}
            <button
              type="submit"
              disabled={updateMutation.isPending || isLoading}
              className="h-9 px-4 bg-[#141414] hover:bg-[#262626] disabled:opacity-60 rounded-md text-[12px] font-medium text-[#F5F3EE] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{updateMutation.isPending ? 'Saving…' : 'Save changes'}</span>
            </button>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="border border-[#141414] bg-[#E8E5DE] px-4 py-3 rounded-lg text-[12.5px] text-[#141414]"
          >
            {formError}
          </div>
        )}

        {isError ? (
          <div className="bg-white border border-[#E6E3DC] rounded-xl p-10 text-center">
            <p className="text-[13.5px] font-medium text-[#141414]">Could not load store settings</p>
            <p className="text-[12px] text-[#73706A] mt-1">{extractErrorMessage(error)}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 h-9 px-4 bg-[#141414] text-[#F5F3EE] rounded-md text-[12px] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <div className="space-y-5 animate-pulse">
            <div className="h-52 bg-white border border-[#E6E3DC] rounded-xl" />
            <div className="h-52 bg-white border border-[#E6E3DC] rounded-xl" />
            <div className="h-44 bg-white border border-[#E6E3DC] rounded-xl" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Card 1: Store Details */}
            <section className="bg-white border border-[#E6E3DC] rounded-xl p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#F1EFEA]">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#141414]">Store details</h2>
                  <p className="text-[12px] text-[#8A857C] mt-0.5">Your brand&rsquo;s home base.</p>
                </div>
                <Store className="w-4 h-4 text-[#73706A] shrink-0 mt-0.5" strokeWidth={1.6} />
              </div>

              <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="set-store-name"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Store name
                  </label>
                  <input
                    id="set-store-name"
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] text-[#141414] focus:outline-none ${
                      fieldErrors.store_name
                        ? 'border-[#991B1B]'
                        : 'border-[#E2DFD8] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.store_name && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.store_name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="set-contact-email"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Contact email
                  </label>
                  <input
                    id="set-contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] text-[#141414] focus:outline-none ${
                      fieldErrors.contact_email
                        ? 'border-[#991B1B]'
                        : 'border-[#E2DFD8] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.contact_email && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.contact_email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="set-currency"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Currency
                  </label>
                  <div className="relative">
                    <select
                      id="set-currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="appearance-none w-full h-10 pl-3 pr-8 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] text-[#141414] focus:outline-none cursor-pointer"
                    >
                      <option value="EGP">Egyptian pound (EGP)</option>
                      <option value="USD">US Dollar (USD)</option>
                    </select>
                    <ChevronDown
                      className="w-3.5 h-3.5 text-[#73706A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.6}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="set-timezone"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Time zone
                  </label>
                  <div className="relative">
                    <select
                      id="set-timezone"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="appearance-none w-full h-10 pl-3 pr-8 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] text-[#141414] focus:outline-none cursor-pointer"
                    >
                      <option value="Africa/Cairo">Africa/Cairo</option>
                      <option value="UTC">UTC</option>
                      <option value="Asia/Riyadh">Asia/Riyadh</option>
                    </select>
                    <ChevronDown
                      className="w-3.5 h-3.5 text-[#73706A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.6}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Card 2: Shipping & Inventory */}
            <section className="bg-white border border-[#E6E3DC] rounded-xl p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#F1EFEA]">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#141414]">
                    Shipping &amp; inventory
                  </h2>
                  <p className="text-[12px] text-[#8A857C] mt-0.5">
                    Clear expectations, from checkout onward.
                  </p>
                </div>
                <Truck className="w-4 h-4 text-[#73706A] shrink-0 mt-0.5" strokeWidth={1.6} />
              </div>

              <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="set-std-ship"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Standard shipping ({currency})
                  </label>
                  <input
                    id="set-std-ship"
                    type="number"
                    min="0"
                    step="1"
                    value={standardShippingEgp}
                    onChange={(e) => setStandardShippingEgp(e.target.value)}
                    className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] tabular-nums focus:outline-none ${
                      fieldErrors.standard_shipping_minor
                        ? 'border-[#991B1B]'
                        : 'border-[#E2DFD8] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.standard_shipping_minor && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">
                      {fieldErrors.standard_shipping_minor}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="set-free-ship"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Free shipping above ({currency})
                  </label>
                  <input
                    id="set-free-ship"
                    type="number"
                    min="0"
                    step="1"
                    value={freeShippingAboveEgp}
                    onChange={(e) => setFreeShippingAboveEgp(e.target.value)}
                    className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] tabular-nums focus:outline-none ${
                      fieldErrors.free_shipping_threshold_minor
                        ? 'border-[#991B1B]'
                        : 'border-[#E2DFD8] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.free_shipping_threshold_minor && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">
                      {fieldErrors.free_shipping_threshold_minor}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="set-low-stock"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Low-stock threshold
                  </label>
                  <input
                    id="set-low-stock"
                    type="number"
                    min="0"
                    step="1"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] tabular-nums focus:outline-none ${
                      fieldErrors.low_stock_threshold
                        ? 'border-[#991B1B]'
                        : 'border-[#E2DFD8] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.low_stock_threshold ? (
                    <p className="mt-1 text-[11px] text-[#991B1B]">
                      {fieldErrors.low_stock_threshold}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-[#8A857C]">
                      Alert when available units reach this level.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Card 3: Payments & Notifications */}
            <section className="bg-white border border-[#E6E3DC] rounded-xl p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#F1EFEA]">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#141414]">
                    Payments &amp; notifications
                  </h2>
                  <p className="text-[12px] text-[#8A857C] mt-0.5">
                    Choose how your store works.
                  </p>
                </div>
                <CreditCard className="w-4 h-4 text-[#73706A] shrink-0 mt-0.5" strokeWidth={1.6} />
              </div>

              <div className="divide-y divide-[#F1EFEA]">
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-medium text-[#141414]">Cash on delivery</p>
                    <p className="text-[11.5px] text-[#8A857C] mt-0.5">
                      Offer customers another way to pay.
                    </p>
                  </div>
                  <CobaltToggle
                    checked={codEnabled}
                    onChange={setCodEnabled}
                    label="Toggle cash on delivery"
                  />
                </div>

                <div className="pt-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-medium text-[#141414]">
                      Order &amp; low-stock notifications
                    </p>
                    <p className="text-[11.5px] text-[#8A857C] mt-0.5">
                      Stay in the loop as your store grows.
                    </p>
                  </div>
                  <CobaltToggle
                    checked={notificationsEnabled}
                    onChange={setNotificationsEnabled}
                    label="Toggle order and low-stock notifications"
                  />
                </div>
              </div>
            </section>
          </div>
        )}
      </form>
    </AdminLayout>
  );
}

function CobaltToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-[#3B4FE4]' : 'bg-[#D8D4CC]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}
