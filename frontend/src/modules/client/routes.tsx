import { Route } from 'react-router-dom';
import { StorefrontLayout } from '@/modules/client/layout';
import { HomePage } from '@/modules/client/home';
import { ProductDetailPage, ProductsPage } from '@/modules/client/catalog';
import { CartPage } from '@/modules/client/cart';
import { CheckoutPage, OrderConfirmationPage } from '@/modules/client/checkout';
import { LoginPage, RegisterPage } from '@/modules/client/auth';
import { AccountPage } from '@/modules/client/account';
import {
  ContactPage,
  FaqsPage,
  InfographicPage,
  LegalPage,
  NotFoundPage,
  OurStoryPage,
  ShippingReturnsPage,
  SizeGuidePage,
} from '@/modules/client/content';

/** Storefront (customer-facing) routes. */
export const clientRoutes = (
  <>
    <Route element={<StorefrontLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/shop" element={<ProductsPage />} />
      <Route path="/products/:slug" element={<ProductDetailPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/checkout/success/:orderNumber" element={<OrderConfirmationPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/account" element={<AccountPage />} />
      <Route path="/our-story" element={<OurStoryPage />} />
      <Route path="/shipping-returns" element={<ShippingReturnsPage />} />
      <Route path="/size-guide" element={<SizeGuidePage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/faqs" element={<FaqsPage />} />
      <Route path="/privacy-policy" element={<LegalPage variant="privacy" />} />
      <Route path="/terms-of-service" element={<LegalPage variant="terms" />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>

    {/* Standalone Graduation Project Poster */}
    <Route path="/infographic" element={<InfographicPage />} />
  </>
);
