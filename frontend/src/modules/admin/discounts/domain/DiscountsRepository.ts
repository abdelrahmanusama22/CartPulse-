import type { AdminDiscount, CreateDiscountPayload, DiscountStatus } from './entities';

export interface DiscountsRepository {
  getDiscounts(): Promise<AdminDiscount[]>;
  createDiscount(payload: CreateDiscountPayload): Promise<AdminDiscount>;
  setStatus(id: string, status: DiscountStatus): Promise<AdminDiscount>;
}
