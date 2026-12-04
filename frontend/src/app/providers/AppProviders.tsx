import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/core/components';
import { CustomerAuthProvider } from '@/modules/client/auth';
import { BagProvider } from '@/modules/client/cart';
import { StaffAuthProvider } from '@/modules/admin/auth';
import { queryClient } from './queryClient';

/** Global providers, outermost first. Order matters: the bag needs the customer session. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <CustomerAuthProvider>
          <StaffAuthProvider>
            <BagProvider>{children}</BagProvider>
          </StaffAuthProvider>
        </CustomerAuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
