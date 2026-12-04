import { Route } from 'react-router-dom';
import { AdminLoginPage } from '@/modules/admin/auth';
import { AdminDashboardPage } from '@/modules/admin/dashboard';
import { AdminProductsPage } from '@/modules/admin/products';
import { AdminOrdersPage } from '@/modules/admin/orders';
import { AdminInventoryPage } from '@/modules/admin/inventory';
import { AdminCustomersPage } from '@/modules/admin/customers';
import { AdminDiscountsPage } from '@/modules/admin/discounts';
import { AdminSettingsPage } from '@/modules/admin/settings';

/** Staff admin portal routes (isolated layout, rendered by each page via AdminLayout). */
export const adminRoutes = (
  <>
    <Route path="/admin/login" element={<AdminLoginPage />} />
    <Route path="/admin" element={<AdminDashboardPage />} />
    <Route path="/admin/products" element={<AdminProductsPage />} />
    <Route path="/admin/orders" element={<AdminOrdersPage />} />
    <Route path="/admin/inventory" element={<AdminInventoryPage />} />
    <Route path="/admin/customers" element={<AdminCustomersPage />} />
    <Route path="/admin/discounts" element={<AdminDiscountsPage />} />
    <Route path="/admin/settings" element={<AdminSettingsPage />} />
  </>
);
