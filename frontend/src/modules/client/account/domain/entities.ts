export const EGYPT_CITIES = [
  'Cairo',
  'Giza',
  'Alexandria',
  'New Cairo',
  '6th of October',
  'Mansoura',
  'Tanta',
  'Hurghada',
  'Sharm El-Sheikh',
] as const;

export interface SavedAddress {
  first_name: string;
  last_name: string;
  address_line1: string;
  address_line2: string;
  city: string;
  postal_code: string;
  phone: string;
}
