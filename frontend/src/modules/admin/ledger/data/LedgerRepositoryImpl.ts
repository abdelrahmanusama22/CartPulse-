import type { HttpClient } from '@/core/network';
import type { LedgerRepository } from '../domain/LedgerRepository';
import type { ChainVerificationResult, OrderVerificationResult } from '../domain/entities';

export class LedgerRepositoryImpl implements LedgerRepository {
  constructor(private readonly http: HttpClient) {}

  async verifyOrder(orderId: string): Promise<OrderVerificationResult> {
    const { data } = await this.http.get<OrderVerificationResult>(
      `/admin/orders/${encodeURIComponent(orderId)}/verify`
    );
    return data;
  }

  async verifyChain(): Promise<ChainVerificationResult> {
    const { data } = await this.http.get<ChainVerificationResult>('/admin/ledger/verify');
    return data;
  }
}
