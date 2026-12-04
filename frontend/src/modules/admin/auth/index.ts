// Public API of the admin/auth module.
// Other modules and the app shell import from here, never from deep paths.
export { AdminLoginPage } from './presentation/pages/AdminLoginPage';
export { StaffAuthProvider, useStaffAuth } from './presentation/context/StaffAuthContext';
