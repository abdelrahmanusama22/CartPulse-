import { useMutation } from '@tanstack/react-query';
import { ledgerRepository } from '../../di';

export function useVerifyAdminOrder() {
  return useMutation({
    mutationFn: (orderId: string) => ledgerRepository.verifyOrder(orderId),
  });
}

export function useVerifyAdminChain() {
  return useMutation({
    mutationFn: () => ledgerRepository.verifyChain(),
  });
}
