// Public API of the client/catalog module.
// Other modules and the app shell import from here, never from deep paths.
export { ProductDetailPage } from './presentation/pages/ProductDetailPage';
export { ProductsPage } from './presentation/pages/ProductsPage';
export { ProductCard } from './presentation/components/ProductCard';
export { useStorefrontProducts } from './presentation/hooks/useCatalog';
export { getProductPresentation } from './domain/productPresentation';
