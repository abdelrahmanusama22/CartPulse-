import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { LoginPayload } from '@/core/domain';
import { setCSRFToken } from '@/core/network';
import type { StaffSessionUser } from '../../domain/entities';
import { staffAuthRepository } from '../../di';

interface StaffAuthContextValue {
  staff: StaffSessionUser | null;
  isLoadingStaff: boolean;
  loginStaff: (payload: LoginPayload) => Promise<StaffSessionUser>;
  logoutStaff: () => Promise<void>;
}

const StaffAuthContext = createContext<StaffAuthContextValue | null>(null);

export function StaffAuthProvider({ children }: { children: ReactNode }) {
  const [staff, setStaff] = useState<StaffSessionUser | null>(null);
  const [isLoadingStaff, setIsLoadingStaff] = useState(true);

  useEffect(() => {
    let active = true;

    staffAuthRepository
      .me()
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

  const loginStaff = useCallback(async (payload: LoginPayload) => {
    const res = await staffAuthRepository.login(payload);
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
      await staffAuthRepository.logout();
    } finally {
      setCSRFToken('staff', null);
      setStaff(null);
    }
  }, []);

  const value = useMemo<StaffAuthContextValue>(
    () => ({ staff, isLoadingStaff, loginStaff, logoutStaff }),
    [staff, isLoadingStaff, loginStaff, logoutStaff]
  );

  return <StaffAuthContext.Provider value={value}>{children}</StaffAuthContext.Provider>;
}

export function useStaffAuth(): StaffAuthContextValue {
  const ctx = useContext(StaffAuthContext);
  if (!ctx) {
    throw new Error('useStaffAuth must be used inside StaffAuthProvider');
  }
  return ctx;
}
