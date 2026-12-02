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
import {
  fetchCustomerMeApi,
  fetchStaffMeApi,
  loginCustomerApi,
  loginStaffApi,
  logoutCustomerApi,
  logoutStaffApi,
  registerCustomerApi,
  type AuthUser,
  type LoginPayload,
  type RegisterPayload,
} from '../api/auth';
import { setCSRFToken } from '../api/client';

export interface StaffSessionUser {
  user: AuthUser;
  role: string;
  permissions: string[];
}

interface AuthContextValue {
  customer: AuthUser | null;
  staff: StaffSessionUser | null;
  isLoadingCustomer: boolean;
  isLoadingStaff: boolean;
  loginCustomer: (payload: LoginPayload) => Promise<AuthUser>;
  registerCustomer: (payload: RegisterPayload) => Promise<AuthUser>;
  logoutCustomer: () => Promise<void>;
  loginStaff: (payload: LoginPayload) => Promise<StaffSessionUser>;
  logoutStaff: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [customer, setCustomer] = useState<AuthUser | null>(null);
  const [staff, setStaff] = useState<StaffSessionUser | null>(null);
  const [isLoadingCustomer, setIsLoadingCustomer] = useState(true);
  const [isLoadingStaff, setIsLoadingStaff] = useState(true);

  useEffect(() => {
    let active = true;

    fetchCustomerMeApi()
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

    fetchStaffMeApi()
      .then((res) => {
        if (!active) return;
        setStaff({
          user: res.user,
          role: res.role,
          permissions: res.permissions ?? [],
        });
        setCSRFToken('staff', res.csrf_token);
      })
      .catch(() => {
        if (!active) return;
        setStaff(null);
        setCSRFToken('staff', null);
      })
      .finally(() => {
        if (active) setIsLoadingStaff(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loginCustomer = useCallback(
    async (payload: LoginPayload) => {
      const res = await loginCustomerApi(payload);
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
      const res = await registerCustomerApi(payload);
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
      await logoutCustomerApi();
    } finally {
      setCSRFToken('customer', null);
      setCustomer(null);
      queryClient.removeQueries({ queryKey: ['account', 'orders'] });
      queryClient.setQueryData(['storefront', 'cart'], undefined);
      await queryClient.invalidateQueries({ queryKey: ['storefront', 'cart'] });
    }
  }, [queryClient]);

  const loginStaff = useCallback(async (payload: LoginPayload) => {
    const res = await loginStaffApi(payload);
    setCSRFToken('staff', res.csrf_token);
    const nextStaff: StaffSessionUser = {
      user: res.user,
      role: res.role,
      permissions: res.permissions ?? [],
    };
    setStaff(nextStaff);
    return nextStaff;
  }, []);

  const logoutStaff = useCallback(async () => {
    try {
      await logoutStaffApi();
    } finally {
      setCSRFToken('staff', null);
      setStaff(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      customer,
      staff,
      isLoadingCustomer,
      isLoadingStaff,
      loginCustomer,
      registerCustomer,
      logoutCustomer,
      loginStaff,
      logoutStaff,
    }),
    [
      customer,
      staff,
      isLoadingCustomer,
      isLoadingStaff,
      loginCustomer,
      registerCustomer,
      logoutCustomer,
      loginStaff,
      logoutStaff,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
