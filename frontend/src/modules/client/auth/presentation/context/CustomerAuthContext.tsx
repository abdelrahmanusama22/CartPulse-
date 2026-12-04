import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthUser, LoginPayload } from '@/core/domain';
import { setCSRFToken } from '@/core/network';
import type { RegisterPayload } from '../../domain/entities';
import { customerAuthRepository } from '../../di';

interface CustomerAuthContextValue {
  customer: AuthUser | null;
  isLoadingCustomer: boolean;
  loginCustomer: (payload: LoginPayload) => Promise<AuthUser>;
  registerCustomer: (payload: RegisterPayload) => Promise<AuthUser>;
  logoutCustomer: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null);

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [customer, setCustomer] = useState<AuthUser | null>(null);
  const [isLoadingCustomer, setIsLoadingCustomer] = useState(true);

  useEffect(() => {
    let active = true;

    customerAuthRepository
      .me()
      .then((res) => {
        if (!active) return;
        setCustomer(res.user);
        setCSRFToken('customer', res.csrf_token);
      })
      .catch(() => {
        if (!active) return;
        setCustomer(null);
        setCSRFToken('customer', null);
      })
      .finally(() => {
        if (active) setIsLoadingCustomer(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loginCustomer = useCallback(
    async (payload: LoginPayload) => {
      const res = await customerAuthRepository.login(payload);
      setCSRFToken('customer', res.csrf_token);
      setCustomer(res.user);
      await queryClient.invalidateQueries({ queryKey: ['storefront', 'cart'] });
      void queryClient.invalidateQueries({ queryKey: ['account', 'orders'] });
      return res.user;
    },
    [queryClient]
  );

  const registerCustomer = useCallback(
    async (payload: RegisterPayload) => {
      const res = await customerAuthRepository.register(payload);
      setCSRFToken('customer', res.csrf_token);
      setCustomer(res.user);
      await queryClient.invalidateQueries({ queryKey: ['storefront', 'cart'] });
      void queryClient.invalidateQueries({ queryKey: ['account', 'orders'] });
      return res.user;
    },
    [queryClient]
  );

  const logoutCustomer = useCallback(async () => {
    try {
      await customerAuthRepository.logout();
    } finally {
      setCSRFToken('customer', null);
      setCustomer(null);
      queryClient.removeQueries({ queryKey: ['account', 'orders'] });
      queryClient.setQueryData(['storefront', 'cart'], undefined);
      await queryClient.invalidateQueries({ queryKey: ['storefront', 'cart'] });
    }
  }, [queryClient]);

  const value = useMemo<CustomerAuthContextValue>(
    () => ({
      customer,
      isLoadingCustomer,
      loginCustomer,
      registerCustomer,
      logoutCustomer,
    }),
    [customer, isLoadingCustomer, loginCustomer, registerCustomer, logoutCustomer]
  );

  return <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>;
}

export function useCustomerAuth(): CustomerAuthContextValue {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth must be used inside CustomerAuthProvider');
  }
  return ctx;
}
