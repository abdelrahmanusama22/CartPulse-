// Public API of the client/cart module.
// Other modules and the app shell import from here, never from deep paths.
export { CartPage } from './presentation/pages/CartPage';
export { BagDrawer } from './presentation/components/BagDrawer';
export { BagProvider, useBag } from './presentation/context/BagContext';
export { useValidateStorefrontDiscount } from './presentation/hooks/useCart';
export { resolveItemImage } from './domain/resolveItemImage';
