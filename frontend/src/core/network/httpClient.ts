import axios, { type AxiosInstance } from 'axios';
import { getCSRFToken, type AuthScope } from './csrf';

/**
 * The HTTP abstraction every repository implementation receives through
 * constructor injection (see each module's `di.ts`).
 */
export type HttpClient = AxiosInstance;

export const apiClient: HttpClient = axios.create({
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
    const token = getCSRFToken(scope);
    if (token) {
      config.headers = config.headers ?? {};
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});
