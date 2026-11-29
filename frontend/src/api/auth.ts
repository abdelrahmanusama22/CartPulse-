import { apiClient } from './client';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  status: string;
  created_at: string;
}

export interface CustomerAuthResponse {
  user: AuthUser;
  csrf_token: string;
}

export interface StaffAuthResponse {
  user: AuthUser;
  role: string;
  permissions: string[];
  csrf_token: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function registerCustomerApi(payload: RegisterPayload): Promise<CustomerAuthResponse> {
  const { data } = await apiClient.post<CustomerAuthResponse>('/auth/register', payload);
  return data;
}

export async function loginCustomerApi(payload: LoginPayload): Promise<CustomerAuthResponse> {
  const { data } = await apiClient.post<CustomerAuthResponse>('/auth/login', payload);
  return data;
}

export async function logoutCustomerApi(): Promise<void> {
  await apiClient.post('/auth/logout');
}

export async function fetchCustomerMeApi(): Promise<CustomerAuthResponse> {
  const { data } = await apiClient.get<CustomerAuthResponse>('/auth/me');
  return data;
}

export async function loginStaffApi(payload: LoginPayload): Promise<StaffAuthResponse> {
  const { data } = await apiClient.post<StaffAuthResponse>('/admin/auth/login', payload);
  return data;
}

export async function logoutStaffApi(): Promise<void> {
  await apiClient.post('/admin/auth/logout');
}

export async function fetchStaffMeApi(): Promise<StaffAuthResponse> {
  const { data } = await apiClient.get<StaffAuthResponse>('/admin/me');
  return data;
}
