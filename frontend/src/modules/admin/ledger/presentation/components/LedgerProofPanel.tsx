import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import { useVerifyAdminOrder } from '../hooks/useLedger';
import type { OrderVerificationResult } from '../../domain/entities';
import { extractErrorMessage } from '@/core/network';

interface LedgerProofPanelProps {
  orderId: string;
}

function truncateHash(hash: string): string {
  if (!hash) return '—';
  if (hash === 'GENESIS' || hash.length <= 20) return hash;
  return `${hash.slice(0, 12)}…${hash.slice(-10)}`;
}

function formatUtcTimestamp(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

export function LedgerProofPanel({ orderId }: LedgerProofPanelProps) {
  const verifyMutation = useVerifyAdminOrder();
  const [result, setResult] = useState<OrderVerificationResult | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Clear previous verification card when switching selected order
  useEffect(() => {
    setResult(null);
    setErrorText(null);
    setCopiedKey(null);
  }, [orderId]);

  const handleVerify = async () => {
    setErrorText(null);
    try {
      const data = await verifyMutation.mutateAsync(orderId);
      setResult(data);
    } catch (err) {
      setErrorText(extractErrorMessage(err));
    }
  };

  const handleCopy = async (key: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const isUnrecorded = result?.status === 'UNRECORDED';
  const isVerified = result?.verified === true;

  return (
    <div className="bg-white border border-[#E6E3DC] rounded-lg p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#73706A] font-medium flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#3B4FE4]" strokeWidth={1.7} />
            <span>Cryptographic Ledger Proof</span>
          </p>
          <p className="text-[11px] text-[#73706A] mt-0.5">
            SHA-256 hash chain + server HMAC-SHA256 integrity audit
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleVerify()}
          disabled={verifyMutation.isPending}
          className="h-8.5 px-3 bg-[#141414] hover:bg-[#2A2A2A] disabled:opacity-60 text-[#F5F3EE] rounded-md text-[11.5px] font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
        >
          {verifyMutation.isPending ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" strokeWidth={1.7} />
          ) : (
            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.7} />
          )}
          <span>{verifyMutation.isPending ? 'Verifying…' : 'Verify Order'}</span>
        </button>
      </div>

      {errorText && (
        <div
          role="alert"
          className="border border-rose-200 bg-rose-50 text-rose-800 px-3 py-2.5 rounded-md text-[11.5px]"
        >
          {errorText}
        </div>
      )}

      {result && (
        <div className="space-y-3 pt-1">
          {/* Status Banner */}
          {isVerified ? (
            <div className="border border-emerald-200 bg-emerald-50/70 rounded-md px-3.5 py-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-semibold uppercase tracking-[0.06em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  VERIFIED &amp; UNTAMPERED
                </span>
              </div>
              <p className="text-[11.5px] text-emerald-900/90 mt-1.5">{result.reason}</p>
            </div>
          ) : isUnrecorded ? (
            <div className="border border-amber-200 bg-amber-50/70 rounded-md px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-amber-900 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em]">
                <ShieldQuestion className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                <span>UNRECORDED IN LEDGER</span>
              </div>
              <p className="text-[11.5px] text-amber-900/90 mt-1">{result.reason}</p>
            </div>
          ) : (
            <div
              role="alert"
              className="border border-rose-300 bg-rose-50 rounded-md px-3.5 py-3 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-rose-800 font-mono text-[10.5px] font-bold uppercase tracking-[0.06em]">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
                  <span>&#10005; TAMPERING DETECTED</span>
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold">
                  {result.status}
                </span>
              </div>
              <p className="text-[11.5px] text-rose-900">{result.reason}</p>
            </div>
          )}

          {/* Monospace Proof Table */}
          {!isUnrecorded && (
            <div className="border border-[#ECE8E0] rounded-md divide-y divide-[#F1EFEA] text-[11px] bg-[#FAF8F4]">
              <div className="px-3 py-2 flex items-center justify-between gap-3">
                <span className="text-[#73706A]">Block #</span>
                <span className="font-mono font-semibold text-[#141414]">
                  #{result.block_index}
                </span>
              </div>

              <div className="px-3 py-2 flex items-center justify-between gap-3">
                <span className="text-[#73706A]">Recorded (UTC)</span>
                <span className="font-mono text-[#141414]">
                  {formatUtcTimestamp(result.recorded_at)}
                </span>
              </div>

              <ProofHashRow
                label="Order Hash"
                value={result.order_hash}
                copied={copiedKey === 'order_hash'}
                mismatch={
                  Boolean(result.expected_order_hash) &&
                  result.order_hash !== result.expected_order_hash
                }
                onCopy={() => void handleCopy('order_hash', result.order_hash)}
              />

              {result.status === 'ORDER_DATA_TAMPERED' && (
                <ProofHashRow
                  label="Live Recomputed"
                  value={result.expected_order_hash}
                  copied={copiedKey === 'expected_order_hash'}
                  mismatch
                  onCopy={() =>
                    void handleCopy('expected_order_hash', result.expected_order_hash)
                  }
                />
              )}

              <ProofHashRow
                label="Previous Hash"
                value={result.previous_hash}
                copied={copiedKey === 'previous_hash'}
                mismatch={!result.chain_link_valid}
                onCopy={() => void handleCopy('previous_hash', result.previous_hash)}
              />

              <ProofHashRow
                label="Block Hash"
                value={result.block_hash}
                copied={copiedKey === 'block_hash'}
                mismatch={result.status === 'BLOCK_HASH_MISMATCH'}
                onCopy={() => void handleCopy('block_hash', result.block_hash)}
              />

              <div className="px-3 py-2 flex items-center justify-between gap-3">
                <span className="text-[#73706A]">HMAC-SHA256</span>
                {result.hmac_valid ? (
                  <span className="font-mono font-semibold text-emerald-700">Valid</span>
                ) : (
                  <span className="font-mono font-semibold text-rose-700">Invalid</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ProofHashRow({
  label,
  value,
  copied,
  mismatch,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  mismatch?: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="px-3 py-2 flex items-center justify-between gap-3">
      <span className="text-[#73706A] shrink-0">{label}</span>
      <div className="flex items-center gap-1.5 min-w-0">
        <span
          title={value}
          className={`font-mono truncate ${
            mismatch ? 'text-rose-700 font-semibold' : 'text-[#141414]'
          }`}
        >
          {truncateHash(value)}
        </span>
        {value && (
          <button
            type="button"
            onClick={onCopy}
            title={`Copy ${label}`}
            aria-label={`Copy ${label}`}
            className="p-1 text-[#73706A] hover:text-[#141414] transition-colors shrink-0 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3 h-3 text-emerald-600" strokeWidth={2} />
            ) : (
              <Copy className="w-3 h-3" strokeWidth={1.6} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
