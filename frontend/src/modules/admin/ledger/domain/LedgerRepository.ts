import type { ChainVerificationResult, OrderVerificationResult } from './entities';

export interface LedgerRepository {
  verifyOrder(orderId: string): Promise<OrderVerificationResult>;
  verifyChain(): Promise<ChainVerificationResult>;
}
