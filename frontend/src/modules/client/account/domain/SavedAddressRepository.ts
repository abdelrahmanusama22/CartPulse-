import type { SavedAddress } from './entities';

/** Where the customer's default shipping address is kept (device-local today). */
export interface SavedAddressRepository {
  read(userId?: string): SavedAddress | null;
  write(address: SavedAddress, userId?: string): void;
  clear(userId?: string): void;
}
