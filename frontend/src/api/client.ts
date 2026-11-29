import axios from 'axios';

type AuthScope = 'customer' | 'staff';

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

export const apiClient = axios.create({
  baseURL: '/api/v1',
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

apiClient.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toLowerCase();
  if (MUTATING_METHODS.has(method)) {
    const url = config.url ?? '';
    const scope: AuthScope = url.startsWith('/admin') ? 'staff' : 'customer';
    const token = csrfTokens[scope];
    if (token) {
      config.headers = config.headers ?? {};
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const apiMessage = err.response?.data?.error?.message;
    if (typeof apiMessage === 'string' && apiMessage.trim().length > 0) {
      return apiMessage;
    }
    if (err.code === 'ECONNABORTED') {
      return 'The request timed out. Please make sure the Go API is running on localhost:8080.';
    }
    if (!err.response) {
      return 'Unable to reach the VAYRO API at http://localhost:8080. Start the backend with .\\scripts\\dev-up.ps1.';
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Something went wrong while loading data.';
}

export function extractFieldErrors(err: unknown): Record<string, string> {
  if (axios.isAxiosError(err)) {
    const fields = err.response?.data?.error?.fields;
    if (fields && typeof fields === 'object') {
      return fields as Record<string, string>;
    }
  }
  return {};
}
