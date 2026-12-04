import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAddCartItem, useRemoveCartItem, useServerCart, useUpdateCartItem } from '../hooks/useCart';
import type { ServerCartItem } from '../../domain/entities';
import { extractErrorMessage } from '@/core/network';
import type { DiscountValidationResponse } from '../../domain/entities';
import { useCustomerAuth } from '@/modules/client/auth';

interface BagContextValue {
  items: ServerCartItem[];
  totalCount: number;
  subtotalMinor: number;
  shippingMinor: number;
  freeShippingThresholdMinor: number;
  totalMinor: number;
  promoCode: string;
  setPromoCode: (code: string) => void;
  appliedDiscount: DiscountValidationResponse | null;
  setAppliedDiscount: (discount: DiscountValidationResponse | null) => void;
  cartError: string | null;
  clearCartError: () => void;
  isLoadingCart: boolean;
  isMutatingCart: boolean;
  isBagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  addToBag: (payload: { variantId: string; quantity: number }) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeFromBag: (itemId: string) => Promise<void>;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const WISHLIST_STORAGE_KEY = 'vayro_wishlist_v1';
const BagContext = createContext<BagContextValue | null>(null);

function readWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: ReactNode }) {
  const { customer, isLoadingCustomer } = useCustomerAuth();
  const {
    data: cart,
    isLoading: isQueryLoading,
    refetch,
  } = useServerCart(!isLoadingCustomer);
  const addMutation = useAddCartItem();
  const updateMutation = useUpdateCartItem();
  const removeMutation = useRemoveCartItem();

  const [wishlistIds, setWishlistIds] = useState<string[]>(readWishlist);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<DiscountValidationResponse | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const prevCustomerIdRef = useRef<string | null | undefined>(undefined);

  // Sync cart cleanly across auth transitions (login, register, Google OAuth, logout)
  // without racing against the initial /auth/me check.
  useEffect(() => {
    if (isLoadingCustomer) return;

    const currentCustomerId = customer?.id ?? null;
    if (prevCustomerIdRef.current === undefined) {
      prevCustomerIdRef.current = currentCustomerId;
      return;
    }

    if (prevCustomerIdRef.current !== currentCustomerId) {
      const signedOut = prevCustomerIdRef.current !== null && currentCustomerId === null;
      prevCustomerIdRef.current = currentCustomerId;
      setPromoCode('');
      setAppliedDiscount(null);
      setCartError(null);
      if (signedOut) {
        setIsBagOpen(false);
      }
      void refetch();
    }
  }, [customer?.id, isLoadingCustomer, refetch]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const clearCartError = useCallback(() => setCartError(null), []);

  const addToBag = useCallback(
    async ({ variantId, quantity }: { variantId: string; quantity: number }) => {
      setCartError(null);
      try {
        await addMutation.mutateAsync({ variantId, quantity });
        setIsBagOpen(true);
      } catch (err) {
        setCartError(extractErrorMessage(err));
        throw err;
      }
    },
    [addMutation]
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      setCartError(null);
      try {
        await updateMutation.mutateAsync({ itemId, quantity });
      } catch (err) {
        setCartError(extractErrorMessage(err));
      }
    },
    [updateMutation]
  );

  const removeFromBag = useCallback(
    async (itemId: string) => {
      setCartError(null);
      try {
        await removeMutation.mutateAsync(itemId);
      } catch (err) {
        setCartError(extractErrorMessage(err));
      }
    },
    [removeMutation]
  );

  const isLoadingCart = isLoadingCustomer || isQueryLoading;

  const value = useMemo<BagContextValue>(() => {
    const items = cart?.items ?? [];
    return {
      items,
      totalCount: cart?.item_count ?? 0,
      subtotalMinor: cart?.subtotal_minor ?? 0,
      shippingMinor: cart?.shipping_minor ?? 0,
      freeShippingThresholdMinor: cart?.free_shipping_threshold_minor ?? 200_000,
      totalMinor: cart?.total_minor ?? 0,
      promoCode,
      setPromoCode,
      appliedDiscount,
      setAppliedDiscount,
      cartError,
      clearCartError,
      isLoadingCart,
      isMutatingCart:
        addMutation.isPending || updateMutation.isPending || removeMutation.isPending,
      isBagOpen,
      openBag: () => {
        setCartError(null);
        setIsBagOpen(true);
      },
      closeBag: () => setIsBagOpen(false),
      addToBag,
      updateQuantity,
      removeFromBag,
      wishlistIds,
      toggleWishlist: (productId) => {
        setWishlistIds((prev) =>
          prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
        );
      },
      isWishlisted: (productId) => wishlistIds.includes(productId),
    };
  }, [
    cart,
    promoCode,
    appliedDiscount,
    cartError,
    clearCartError,
    isLoadingCart,
    addMutation.isPending,
    updateMutation.isPending,
    removeMutation.isPending,
    isBagOpen,
    addToBag,
    updateQuantity,
    removeFromBag,
    wishlistIds,
  ]);

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): BagContextValue {
  const ctx = useContext(BagContext);
  if (!ctx) {
    throw new Error('useBag must be used inside BagProvider');
  }
  return ctx;
}
