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

const STORAGE_PREFIX = 'vayro_saved_address_v1';

function storageKey(userId?: string): string {
  return userId ? `${STORAGE_PREFIX}:${userId}` : STORAGE_PREFIX;
}

export function readSavedAddress(userId?: string): SavedAddress | null {
  try {
    const raw =
      localStorage.getItem(storageKey(userId)) ?? localStorage.getItem(STORAGE_PREFIX);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedAddress>;
    return {
      first_name: parsed.first_name ?? '',
      last_name: parsed.last_name ?? '',
      address_line1: parsed.address_line1 ?? '',
      address_line2: parsed.address_line2 ?? '',
      city: parsed.city || 'Cairo',
      postal_code: parsed.postal_code ?? '',
      phone: parsed.phone ?? '',
    };
  } catch {
    return null;
  }
}

export function writeSavedAddress(address: SavedAddress, userId?: string): void {
  try {
    const serialized = JSON.stringify(address);
    localStorage.setItem(storageKey(userId), serialized);
    localStorage.setItem(STORAGE_PREFIX, serialized);
  } catch {
    // ignore storage quota / private mode errors
  }
}

export function clearSavedAddress(userId?: string): void {
  try {
    localStorage.removeItem(storageKey(userId));
    localStorage.removeItem(STORAGE_PREFIX);
  } catch {
    // ignore storage errors
  }
}
