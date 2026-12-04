// Public API of the client/auth module.
// Other modules and the app shell import from here, never from deep paths.
export { LoginPage } from './presentation/pages/LoginPage';
export { RegisterPage } from './presentation/pages/RegisterPage';
export { CustomerAuthProvider, useCustomerAuth } from './presentation/context/CustomerAuthContext';
