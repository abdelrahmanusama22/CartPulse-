import { useMemo, useState } from 'react';
import { Box, Check, Pencil, Search, X } from 'lucide-react';
import { useAdminInventory } from '../hooks/useInventory';
import type { AdminInventoryItem } from '../../domain/entities';
import { useAdjustVariantInventory } from '../hooks/useInventory';
import { extractErrorMessage } from '@/core/network';
import { AdminLayout } from '@/modules/admin/layout';
import { GarmentIllustration, inferGarmentKind } from '@/modules/admin/products';

export function AdminInventoryPage() {
  const { data: items = [], isLoading, isError, error, refetch } = useAdminInventory();
  const adjustMutation = useAdjustVariantInventory();

  const [search, setSearch] = useState('');
  const [needsAttentionOnly, setNeedsAttentionOnly] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminInventoryItem | null>(null);
  const [adjustMode, setAdjustMode] = useState<'set' | 'delta'>('set');
  const [amountInput, setAmountInput] = useState('');
  const [reason, setReason] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const metrics = useMemo(() => {
    let totalUnits = 0;
    let lowStock = 0;
    let outOfStock = 0;
    for (const item of items) {
      totalUnits += item.available_stock;
      if (item.available_stock <= 0) {
        outOfStock++;
      } else if (item.available_stock < 10) {
        lowStock++;
      }
    }
    return { totalUnits, lowStock, outOfStock };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (needsAttentionOnly && item.available_stock >= 10) return false;
      if (q) {
        const text = `${item.product_name} ${item.sku} ${item.color} ${item.size}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, needsAttentionOnly]);

  const openAdjustModal = (item: AdminInventoryItem) => {
    setEditingItem(item);
    setAdjustMode('set');
    setAmountInput(String(item.on_hand));
    setReason('');
    setModalError(null);
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setModalError(null);

    const parsed = Number(amountInput);
    if (Number.isNaN(parsed) || !Number.isInteger(parsed)) {
      setModalError('Enter a valid whole number.');
      return;
    }

    try {
      await adjustMutation.mutateAsync({
        variantId: editingItem.variant_id,
        setOnHand: adjustMode === 'set' ? parsed : undefined,
        delta: adjustMode === 'delta' ? parsed : undefined,
        reason: reason.trim() || (adjustMode === 'set' ? 'Manual stock count' : 'Manual delta adjustment'),
      });
      await refetch();
      setEditingItem(null);
    } catch (err) {
      setModalError(extractErrorMessage(err));
    }
  };

  return (
    <AdminLayout breadcrumb="Inventory" onGlobalSearch={setSearch}>
      {/* Header */}
      <div>
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-1.5">
          Keep the good things coming
        </p>
        <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight text-[#141414]">
          Inventory
        </h1>
        <p className="text-[12.5px] text-[#73706A] mt-1">
          The right stock. A little room for what&rsquo;s next.
        </p>
      </div>

      {/* 3 KPI Cards */}
      <div className="mt-6 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E6E3DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-[12px] text-[#73706A]">
            <span>Total units</span>
            <Box className="w-4 h-4 text-[#A5A096]" strokeWidth={1.5} />
          </div>
          <p className="text-[28px] font-semibold tracking-[-0.03em] text-[#141414] mt-3 tabular-nums">
            {metrics.totalUnits}
          </p>
          <p className="text-[11px] text-[#8A857C] mt-1">Across your catalog</p>
        </div>

        <div className="bg-white border border-[#E6E3DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-[12px] text-[#73706A]">
            <span>Low-stock variants</span>
            <Box className="w-4 h-4 text-[#A5A096]" strokeWidth={1.5} />
          </div>
          <p className="text-[28px] font-semibold tracking-[-0.03em] text-[#141414] mt-3 tabular-nums">
            {metrics.lowStock}
          </p>
          <p className="text-[11px] text-[#8A857C] mt-1">Fewer than 10 available</p>
        </div>

        <div className="bg-white border border-[#E6E3DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-[12px] text-[#73706A]">
            <span>Out of stock</span>
            <Box className="w-4 h-4 text-[#A5A096]" strokeWidth={1.5} />
          </div>
          <p className="text-[28px] font-semibold tracking-[-0.03em] text-[#141414] mt-3 tabular-nums">
            {metrics.outOfStock}
          </p>
          <p className="text-[11px] text-[#8A857C] mt-1">Across your catalog</p>
        </div>
      </div>

      {/* Main Inventory White Card */}
      <section className="bg-white border border-[#E6E3DC] rounded-xl overflow-hidden">
        {/* Search & Needs Attention Filter */}
        <div className="px-5 py-4 border-b border-[#EFECE6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="w-3.5 h-3.5 text-[#8A857C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search inventory..."
              className="w-full h-9 pl-9 pr-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12px] text-[#141414] placeholder:text-[#9A958C] focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-[12px] text-[#5C5954] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={needsAttentionOnly}
              onChange={(e) => setNeedsAttentionOnly(e.target.checked)}
              className="w-3.5 h-3.5 accent-[#141414]"
            />
            <span>Needs attention</span>
          </label>
        </div>

        {/* Rows */}
        {isError ? (
          <div className="p-10 text-center">
            <p className="text-[13px] font-medium text-[#141414]">Could not load inventory</p>
            <p className="text-[12px] text-[#73706A] mt-1">{extractErrorMessage(error)}</p>
          </div>
        ) : isLoading ? (
          <div className="divide-y divide-[#F1EFEA] animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="px-5 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-[#EFECE6] rounded-md" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-40 bg-[#EFECE6] rounded" />
                    <div className="h-2.5 w-24 bg-[#EFECE6] rounded" />
                  </div>
                </div>
                <div className="h-8 w-28 bg-[#EFECE6] rounded" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center text-[12.5px] text-[#73706A]">
            No inventory rows match your current filter.
          </div>
        ) : (
          <ul className="divide-y divide-[#F1EFEA]">
            {filtered.map((item) => (
              <li
                key={item.variant_id}
                className="px-5 py-4 hover:bg-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-md bg-[#EFECE6] shrink-0 flex items-center justify-center">
                    <GarmentIllustration
                      kind={inferGarmentKind(item.product_name)}
                      className="w-7 h-7"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#141414] truncate">
                      {item.product_name}{' '}
                      <span className="font-normal text-[#73706A]">
                        / {item.color} · {item.size}
                      </span>
                    </p>
                    <p className="text-[11px] font-mono text-[#8A857C] mt-0.5">{item.sku}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6 sm:gap-8 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium ${
                      item.available_stock <= 0
                        ? 'text-rose-700'
                        : item.available_stock < 10
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        item.available_stock <= 0
                          ? 'bg-rose-600'
                          : item.available_stock < 10
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                      }`}
                    />
                    {item.available_stock <= 0
                      ? 'Out of stock'
                      : item.available_stock < 10
                        ? `${item.available_stock} left`
                        : `${item.available_stock} in stock`}
                  </span>

                  <div className="text-right min-w-[54px]">
                    <p className="text-[15px] font-semibold text-[#141414] leading-none tabular-nums">
                      {item.available_stock}
                    </p>
                    <p className="text-[10px] text-[#8A857C] mt-0.5">available</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAdjustModal(item)}
                    className="h-8 px-3 bg-white border border-[#E2DFD8] hover:border-[#141414] rounded-md text-[11.5px] font-medium text-[#141414] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" strokeWidth={1.7} />
                    <span>Adjust stock</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Adjust Stock Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Adjust stock"
        >
          <div className="fixed inset-0 bg-[#141414]/45" onClick={() => setEditingItem(null)} />
          <div className="relative z-10 w-full max-w-md bg-[#FAF9F6] border border-[#E2DFD8] rounded-xl p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8E5DE]">
              <div>
                <h2 className="text-[18px] font-semibold text-[#141414]">Adjust stock</h2>
                <p className="text-[12px] text-[#73706A] mt-0.5">
                  {editingItem.product_name} ({editingItem.color} / {editingItem.size}) &middot;{' '}
                  <span className="font-mono">{editingItem.sku}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 text-[#73706A] hover:text-[#141414] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdjustment} className="mt-5 space-y-4">
              {modalError && (
                <div className="border border-[#141414] bg-[#E8E5DE] px-3.5 py-2.5 text-[12px] text-[#141414]">
                  {modalError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('set');
                    setAmountInput(String(editingItem.on_hand));
                  }}
                  className={`h-9 rounded-md border text-[12px] font-medium cursor-pointer ${
                    adjustMode === 'set'
                      ? 'bg-[#141414] text-[#F5F3EE] border-[#141414]'
                      : 'bg-white border-[#E2DFD8] text-[#5C5954]'
                  }`}
                >
                  Set exact on-hand
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode('delta');
                    setAmountInput('10');
                  }}
                  className={`h-9 rounded-md border text-[12px] font-medium cursor-pointer ${
                    adjustMode === 'delta'
                      ? 'bg-[#141414] text-[#F5F3EE] border-[#141414]'
                      : 'bg-white border-[#E2DFD8] text-[#5C5954]'
                  }`}
                >
                  Add / remove delta
                </button>
              </div>

              <div>
                <label className="block text-[11.5px] font-medium text-[#141414] mb-1.5">
                  {adjustMode === 'set'
                    ? `New on-hand quantity (currently ${editingItem.on_hand})`
                    : 'Quantity delta (e.g. +15 or -3)'}
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[13px] tabular-nums focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11.5px] font-medium text-[#141414] mb-1.5">
                  Reason (recorded in inventory ledger)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Restock shipment received"
                  className="w-full h-10 px-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="h-9 px-4 bg-white border border-[#E2DFD8] rounded-md text-[12px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustMutation.isPending}
                  className="h-9 px-4 bg-[#141414] hover:bg-[#262626] text-[#F5F3EE] rounded-md text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{adjustMutation.isPending ? 'Saving…' : 'Apply adjustment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
