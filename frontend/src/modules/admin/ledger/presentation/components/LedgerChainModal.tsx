import { useEffect } from 'react';
import {
  ArrowRight,
  Link2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ChainVerificationResult } from '../../domain/entities';

interface LedgerChainModalProps {
  open: boolean;
  isLoading: boolean;
  errorText: string | null;
  result: ChainVerificationResult | null;
  onClose: () => void;
  onRerun: () => void;
  onInspectOrder: (orderId: string) => void;
}

function shortHash(hash: string): string {
  if (!hash || hash === 'GENESIS' || hash.length <= 18) return hash;
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`;
}

export function LedgerChainModal({
  open,
  isLoading,
  errorText,
  result,
  onClose,
  onRerun,
  onInspectOrder,
}: LedgerChainModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const blocks = result?.blocks ?? [];
  const tampered = result?.tampered_blocks ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Order ledger chain verification"
    >
      <div className="fixed inset-0 bg-[#141414]/40 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl max-h-[85vh] bg-[#F5F3EE] border border-[#E2DFD8] rounded-xl shadow-[0_24px_60px_rgba(20,20,20,0.18)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E2DFD8] flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#3B4FE4]" strokeWidth={1.7} />
              <span>Private Tamper-Evident Order Ledger</span>
            </p>
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#141414] mt-0.5">
              Chain Integrity Audit
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRerun}
              disabled={isLoading}
              className="h-8 px-3 bg-[#F5F3EE] border border-[#E2DFD8] hover:border-[#141414] disabled:opacity-50 rounded-md text-[11.5px] font-medium text-[#141414] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                strokeWidth={1.7}
              />
              <span>Re-verify</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chain audit"
              className="p-1.5 text-[#73706A] hover:text-[#141414] cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.7} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {isLoading && !result ? (
            <div className="py-12 text-center space-y-3">
              <RefreshCw
                className="w-5 h-5 text-[#3B4FE4] animate-spin mx-auto"
                strokeWidth={1.8}
              />
              <p className="text-[12.5px] text-[#73706A]">
                Auditing SHA-256 hash links and HMAC-SHA256 signatures across every block…
              </p>
            </div>
          ) : errorText ? (
            <div
              role="alert"
              className="border border-rose-200 bg-rose-50 text-rose-800 px-4 py-3 rounded-lg text-[12.5px]"
            >
              {errorText}
            </div>
          ) : result ? (
            <>
              {/* Overall Integrity Banner */}
              {result.valid ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-start gap-3">
                  <ShieldCheck
                    className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0"
                    strokeWidth={1.8}
                  />
                  <div>
                    <p className="text-[13.5px] font-semibold text-emerald-950">
                      All {result.total_blocks}{' '}
                      {result.total_blocks === 1 ? 'block' : 'blocks'} verified &amp; untampered
                    </p>
                    <p className="text-[12px] text-emerald-900/80 mt-0.5">
                      Every live order payload, sequential SHA-256 link from GENESIS, and server
                      HMAC-SHA256 signature passed verification.
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  role="alert"
                  className="bg-rose-50 border border-rose-300 rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <ShieldAlert
                      className="w-5 h-5 text-rose-700 mt-0.5 shrink-0"
                      strokeWidth={1.8}
                    />
                    <div>
                      <p className="text-[13.5px] font-semibold text-rose-950">
                        Chain integrity compromised &mdash; {tampered.length} of{' '}
                        {result.total_blocks} block(s) failed verification
                      </p>
                      <p className="text-[12px] text-rose-900/90 mt-0.5">
                        Inspect the affected orders below to compare sealed hashes against live
                        database values.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-rose-200 border border-rose-200 rounded-md bg-white">
                    {tampered.map((item) => (
                      <div
                        key={item.block_index}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12px]"
                      >
                        <div className="min-w-0">
                          <p className="font-mono font-semibold text-rose-800">
                            Block #{item.block_index} &middot; #{item.order_number}{' '}
                            <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded bg-rose-100">
                              {item.status}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#5C5954] mt-0.5">{item.reason}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectOrder(item.order_id)}
                          className="shrink-0 inline-flex items-center gap-1 text-[11.5px] font-medium text-[#141414] hover:text-[#3B4FE4] cursor-pointer"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Scrollable Visual Chain Timeline */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium">
                    Ledger Chain Timeline ({blocks.length}{' '}
                    {blocks.length === 1 ? 'block' : 'blocks'})
                  </p>
                  <span className="text-[11px] font-mono text-[#73706A]">
                    {result.verified_blocks}/{result.total_blocks} valid
                  </span>
                </div>

                {blocks.length === 0 ? (
                  <div className="bg-white border border-[#E6E3DC] rounded-lg px-5 py-8 text-center text-[12.5px] text-[#73706A]">
                    No order blocks have been sealed yet. Place an order to mint Genesis Block #1.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {blocks.map((block, idx) => (
                      <div key={block.block_index} className="relative">
                        {idx > 0 && (
                          <div
                            aria-hidden="true"
                            className="w-px h-2.5 bg-[#D4D0C8] ml-6 -mt-2.5 mb-0"
                          />
                        )}
                        <div
                          className={`bg-white border rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            block.verified ? 'border-[#E6E3DC]' : 'border-rose-300 bg-rose-50/40'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11.5px] font-semibold text-[#141414]">
                                Block #{block.block_index}
                              </span>
                              <button
                                type="button"
                                onClick={() => onInspectOrder(block.order_id)}
                                className="font-mono text-[11.5px] font-medium text-[#3B4FE4] hover:underline cursor-pointer"
                              >
                                #{block.order_number}
                              </button>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-semibold ${
                                  block.verified
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    block.verified ? 'bg-emerald-600' : 'bg-rose-600'
                                  }`}
                                />
                                {block.status}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono text-[#73706A]">
                              <span
                                title={block.previous_hash}
                                className={
                                  block.previous_hash === 'GENESIS'
                                    ? 'px-1.5 py-0.5 rounded bg-[#EEF1FE] text-[#3B4FE4] font-semibold'
                                    : ''
                                }
                              >
                                {shortHash(block.previous_hash)}
                              </span>
                              <span aria-hidden="true">&rarr;</span>
                              <span title={block.block_hash} className="text-[#141414]">
                                {shortHash(block.block_hash)}
                              </span>
                            </div>
                          </div>

                          <span className="text-[10.5px] font-mono text-[#8A857C] shrink-0">
                            {new Date(block.recorded_at).toISOString().slice(0, 19).replace('T', ' ')} UTC
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
