import { BrowserRouter, Routes } from 'react-router-dom';
import { clientRoutes } from '@/modules/client/routes';
import { adminRoutes } from '@/modules/admin/routes';

/** App navigation: composes the storefront and admin route trees. */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {clientRoutes}
        {adminRoutes}
      </Routes>
    </BrowserRouter>
  );
}
