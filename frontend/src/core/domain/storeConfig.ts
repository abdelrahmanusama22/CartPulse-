/** Public store configuration: read by the storefront, edited from admin settings. */

export interface StorefrontConfig {
  store_name: string;
  contact_email: string;
  currency: string;
  standard_shipping_minor: number;
  free_shipping_threshold_minor: number;
  cod_enabled: boolean;
}

export const DEFAULT_STOREFRONT_CONFIG: StorefrontConfig = {
  store_name: 'Vayro',
  contact_email: 'hello@vayro.example',
  currency: 'EGP',
  standard_shipping_minor: 6500,
  free_shipping_threshold_minor: 200000,
  cod_enabled: true,
};
