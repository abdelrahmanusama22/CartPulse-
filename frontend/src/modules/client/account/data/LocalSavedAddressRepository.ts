import type { SavedAddress } from '../domain/entities';
import type { SavedAddressRepository } from '../domain/SavedAddressRepository';

const STORAGE_PREFIX = 'vayro_saved_address_v1';

function storageKey(userId?: string): string {
  return userId ? `${STORAGE_PREFIX}:${userId}` : STORAGE_PREFIX;
}

export class LocalSavedAddressRepository implements SavedAddressRepository {
  /** Storage is resolved lazily: touching localStorage can throw (sandboxed iframes, strict privacy modes). */
  constructor(private readonly getStorage: () => Storage) {}

  read(userId?: string): SavedAddress | null {
    try {
      const raw =
        this.getStorage().getItem(storageKey(userId)) ?? this.getStorage().getItem(STORAGE_PREFIX);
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

  write(address: SavedAddress, userId?: string): void {
    try {
      const serialized = JSON.stringify(address);
      this.getStorage().setItem(storageKey(userId), serialized);
      this.getStorage().setItem(STORAGE_PREFIX, serialized);
    } catch {
      // ignore storage quota / private mode errors
    }
  }

  clear(userId?: string): void {
    try {
      this.getStorage().removeItem(storageKey(userId));
      this.getStorage().removeItem(STORAGE_PREFIX);
    } catch {
      // ignore storage errors
    }
  }
}
