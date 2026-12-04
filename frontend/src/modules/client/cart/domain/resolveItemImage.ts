import type { ServerCartItem } from './entities';

/** Picks a real product photo for a cart line, falling back to studio imagery. */
export function resolveItemImage(
  item: Pick<ServerCartItem, 'primary_image_url' | 'product_name' | 'product_slug'>
): string {
  if (
    item.primary_image_url &&
    !item.primary_image_url.startsWith('illustration:') &&
    !item.primary_image_url.includes('placehold.co')
  ) {
    return item.primary_image_url;
  }
  const text = `${item.product_name} ${item.product_slug}`.toLowerCase();
  if (text.includes('hoodie') || text.includes('fleece')) {
    return '/images/everyday-heavyweight-hoodie.jpg';
  }
  if (text.includes('pant') || text.includes('trouser') || text.includes('cargo')) {
    return '/images/relaxed-cargo-trouser.jpg';
  }
  if (text.includes('overshirt') || (text.includes('shirt') && !text.includes('t-shirt'))) {
    return '/images/studio-overshirt.jpg';
  }
  return '/images/essential-boxy-tee.jpg';
}
