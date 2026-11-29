import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  useAddCartItem,
  useRemoveCartItem,
  useServerCart,
  useUpdateCartItem,
  type ServerCartItem,
} from '../api/cart';
import type { DiscountValidationResponse } from '../api/adminInsights';
import { useAuth } from './AuthContext';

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
  const { customer } = useAuth();
  const { data: cart, isLoading: isLoadingCart, refetch } = useServerCart();
  const addMutation = useAddCartItem();
  const updateMutation = useUpdateCartItem();
  const removeMutation = useRemoveCartItem();

  const [wishlistIds, setWishlistIds] = useState<string[]>(readWishlist);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<DiscountValidationResponse | null>(null);

  // Re-fetch cart when customer signs in or out so guest-to-customer merge reflects immediately.
  useEffect(() => {
    refetch();
  }, [customer?.id, refetch]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const addToBag = useCallback(
    async ({ variantId, quantity }: { variantId: string; quantity: number }) => {
      await addMutation.mutateAsync({ variantId, quantity });
      setIsBagOpen(true);
    },
    [addMutation]
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      await updateMutation.mutateAsync({ itemId, quantity });
    },
    [updateMutation]
  );

  const removeFromBag = useCallback(
    async (itemId: string) => {
      await removeMutation.mutateAsync(itemId);
    },
    [removeMutation]
  );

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
      isLoadingCart,
      isMutatingCart:
        addMutation.isPending || updateMutation.isPending || removeMutation.isPending,
      isBagOpen,
      openBag: () => setIsBagOpen(true),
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
