export type CategoryTab = 'All pieces' | 'T-shirts' | 'Hoodies' | 'Trousers' | 'Shirts';

export type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';

export interface ColorOption {
  name: string;
  hex: string;
}

/** View-ready description of a product, derived from the raw API entity. */
export interface ProductPresentation {
  badge: string;
  categoryLabel: Exclude<CategoryTab, 'All pieces'>;
  subtitle: string;
  fitLabel: string;
  fitNote: string;
  details: string[];
  colors: ColorOption[];
  sizes: string[];
  images: string[];
}
