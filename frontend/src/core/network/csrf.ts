/**
 * In-memory CSRF token store. The backend issues one token per session scope
 * (customer storefront vs. staff admin portal); the HTTP client attaches the
 * right one to every mutating request.
 */
export type AuthScope = 'customer' | 'staff';

const csrfTokens: Record<AuthScope, string | null> = {
  customer: null,
  staff: null,
};

export function setCSRFToken(scope: AuthScope, token: string | null) {
  csrfTokens[scope] = token;
}

export function getCSRFToken(scope: AuthScope): string | null {
  return csrfTokens[scope];
}
