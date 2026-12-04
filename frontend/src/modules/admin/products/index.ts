// Public API of the admin/products module.
// Other modules and the app shell import from here, never from deep paths.
export { AdminProductsPage } from './presentation/pages/AdminProductsPage';
export { GarmentIllustration, inferGarmentKind } from './presentation/components/GarmentIllustration';
export { useAdminProducts } from './presentation/hooks/useAdminProducts';
