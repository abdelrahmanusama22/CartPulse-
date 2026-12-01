import { useMutation } from '@tanstack/react-query';
import { apiClient } from './client';

export type LedgerVerificationStatus =
  | 'VERIFIED'
  | 'ORDER_DATA_TAMPERED'
  | 'BLOCK_HASH_MISMATCH'
  | 'HMAC_SIGNATURE_INVALID'
  | 'CHAIN_LINK_BROKEN'
  | 'UNRECORDED';

export interface OrderVerificationResult {
  verified: boolean;
  status: LedgerVerificationStatus;
  reason: string;
  block_index: number;
  order_id: string;
  order_number: string;
  recorded_at?: string;
  order_hash: string;
  expected_order_hash: string;
  previous_hash: string;
  block_hash: string;
  hmac_valid: boolean;
  chain_link_valid: boolean;
}

export interface TamperedBlockInfo {
  block_index: number;
  order_id: string;
  order_number: string;
  status: LedgerVerificationStatus;
  reason: string;
}

export interface ChainBlockSummary {
  block_index: number;
  order_id: string;
  order_number: string;
  recorded_at: string;
  previous_hash: string;
  block_hash: string;
  verified: boolean;
  status: LedgerVerificationStatus;
  reason?: string;
}

export interface ChainVerificationResult {
  valid: boolean;
  total_blocks: number;
  verified_blocks: number;
  tampered_blocks: TamperedBlockInfo[];
  blocks: ChainBlockSummary[];
}

export async function verifyAdminOrderApi(orderId: string): Promise<OrderVerificationResult> {
  const { data } = await apiClient.get<OrderVerificationResult>(
    `/admin/orders/${encodeURIComponent(orderId)}/verify`
  );
  return data;
}

export async function verifyAdminChainApi(): Promise<ChainVerificationResult> {
  const { data } = await apiClient.get<ChainVerificationResult>('/admin/ledger/verify');
  return data;
}

export function useVerifyAdminOrder() {
  return useMutation({
    mutationFn: verifyAdminOrderApi,
  });
}

export function useVerifyAdminChain() {
  return useMutation({
    mutationFn: verifyAdminChainApi,
  });
}
