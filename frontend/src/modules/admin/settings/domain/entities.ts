import type { StorefrontConfig } from '@/core/domain';

export interface AdminStoreSettings extends StorefrontConfig {
  timezone: string;
  low_stock_threshold: number;
  notifications_enabled: boolean;
  updated_at: string;
}

export interface UpdateStoreSettingsPayload {
  store_name: string;
  contact_email: string;
  currency: string;
  timezone: string;
  standard_shipping_minor: number;
  free_shipping_threshold_minor: number;
  low_stock_threshold: number;
  cod_enabled: boolean;
  notifications_enabled: boolean;
}
