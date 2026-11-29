import type {
  CategoryTab,
  ColorOption,
  Product,
  ProductPresentation,
} from '../types/catalog';

/**
 * Formats integer minor units (piasters) into EGP display format.
 * Example: 85000 -> "EGP 850", 145000 -> "EGP 1,450", 89050 -> "EGP 890.50"
 */
export function formatEGP(priceMinor: number): string {
  const major = priceMinor / 100;
  const hasFraction = priceMinor % 100 !== 0;
  const formatted = new Intl.NumberFormat('en-EG', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(major);
  return `EGP ${formatted}`;
}

const COLOR_HEX_MAP: Record<string, string> = {
  chalk: '#EAE6DF',
  'off-white': '#EAE6DF',
  cream: '#E8E3D9',
  white: '#F4F2ED',
  black: '#1D1D1D',
  charcoal: '#3A3A3A',
  olive: '#75745F',
  khaki: '#8A846F',
  stone: '#A79B8C',
  sand: '#B6A896',
  taupe: '#9F9283',
  navy: '#27313F',
};

function resolveColorHex(name: string): string {
  return COLOR_HEX_MAP[name.trim().toLowerCase()] ?? '#A79B8C';
}

export function inferCategoryTab(
  product: Pick<Product, 'name' | 'slug' | 'description'>
): Exclude<CategoryTab, 'All pieces'> {
  const haystack = `${product.name} ${product.slug} ${product.description ?? ''}`.toLowerCase();
  if (haystack.includes('hoodie') || haystack.includes('sweatshirt') || haystack.includes('fleece')) {
    return 'Hoodies';
  }
  if (
    haystack.includes('pant') ||
    haystack.includes('trouser') ||
    haystack.includes('cargo') ||
    haystack.includes('denim')
  ) {
    return 'Trousers';
  }
  if (haystack.includes('overshirt') || haystack.includes('shirt') && !haystack.includes('t-shirt')) {
    return 'Shirts';
  }
  return 'T-shirts';
}

/**
 * Resolves visual studio presentation for a live API product.
 * Uses real `product.images` and `product.variants` whenever the backend provides them,
 * and seamlessly maps studio photography & editorial copy for our seeded catalog items.
 */
export function getProductPresentation(product: Product): ProductPresentation {
  const categoryLabel = inferCategoryTab(product);

  const apiImages =
    product.images && product.images.length > 0
      ? [...product.images]
          .filter(
            (img) =>
              Boolean(img.image_url) &&
              !img.image_url.startsWith('illustration:') &&
              !img.image_url.includes('placehold.co')
          )
          .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
          .map((img) => img.image_url)
      : null;

  const apiColors: ColorOption[] | null =
    product.variants && product.variants.length > 0
      ? Array.from(new Set(product.variants.filter((v) => v.is_active).map((v) => v.color))).map(
          (name) => ({
            name,
            hex: resolveColorHex(name),
          })
        )
      : null;

  const apiSizes: string[] | null =
    product.variants && product.variants.length > 0
      ? Array.from(new Set(product.variants.filter((v) => v.is_active).map((v) => v.size)))
      : null;

  const defaultsByCategory: Record<
    Exclude<CategoryTab, 'All pieces'>,
    Omit<ProductPresentation, 'categoryLabel'>
  > = {
    'T-shirts': {
      badge: 'THE ESSENTIAL',
      subtitle: 'Heavyweight cotton',
      fitLabel: 'Oversized fit',
      fitNote: 'A little more room. Choose your usual size for an easy fit.',
      details: [
        '100% combed cotton · 280 GSM jersey · Dropped shoulder · Ribbed crew neck',
      ],
      colors: [
        { name: 'Chalk', hex: '#EAE6DF' },
        { name: 'Black', hex: '#1D1D1D' },
      ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      images: ['/images/essential-boxy-tee.jpg', '/images/essential-boxy-tee-detail.jpg'],
    },
    Hoodies: {
      badge: 'THE ESSENTIAL',
      subtitle: 'Brushed cotton fleece',
      fitLabel: 'Boxy relaxed fit',
      fitNote: 'Generous drape through the chest and sleeves. Take your regular size.',
      details: [
        '100% heavyweight cotton · 460 GSM brushed fleece · Double-lined hood · Garment washed',
      ],
      colors: [{ name: 'Charcoal', hex: '#3A3A3A' }],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      images: ['/images/everyday-heavyweight-hoodie.jpg'],
    },
    Trousers: {
      badge: 'NEW IN',
      subtitle: 'Cotton twill',
      fitLabel: 'Relaxed straight fit',
      fitNote: 'Mid-rise waist with a clean straight leg. Choose your usual waist size.',
      details: [
        '100% organic cotton twill · Deep utility pockets · Clean pleated front · Reinforced seams',
      ],
      colors: [{ name: 'Olive', hex: '#75745F' }],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      images: ['/images/relaxed-cargo-trouser.jpg'],
    },
    Shirts: {
      badge: 'NEW IN',
      subtitle: 'Brushed cotton canvas',
      fitLabel: 'Structured relaxed fit',
      fitNote: 'Designed for effortless layering over a boxy tee. True to size.',
      details: [
        '100% brushed cotton canvas · Matte horn buttons · Twin chest utility pockets',
      ],
      colors: [{ name: 'Stone', hex: '#A79B8C' }],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      images: ['/images/studio-overshirt.jpg'],
    },
  };

  const preset = defaultsByCategory[categoryLabel];

  return {
    categoryLabel,
    badge: preset.badge,
    subtitle: product.description ? truncateSubtitle(product.description) : preset.subtitle,
    fitLabel: preset.fitLabel,
    fitNote: preset.fitNote,
    details: preset.details,
    colors: apiColors && apiColors.length > 0 ? apiColors : preset.colors,
    sizes: apiSizes && apiSizes.length > 0 ? apiSizes : preset.sizes,
    images: apiImages && apiImages.length > 0 ? apiImages : preset.images,
  };
}

function truncateSubtitle(text: string): string {
  const firstSentence = text.split('.')[0]?.trim() ?? text;
  if (firstSentence.length <= 34) {
    return firstSentence;
  }
  return `${firstSentence.slice(0, 31).trimEnd()}…`;
}
