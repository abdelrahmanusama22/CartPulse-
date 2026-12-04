import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import type { Product } from '@/core/domain';
import { formatEGP } from '@/core/utils';
import { getProductPresentation } from '../../domain/productPresentation';
import { useBag } from '@/modules/client/cart';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const presentation = getProductPresentation(product);
  const { isWishlisted, toggleWishlist } = useBag();
  const liked = isWishlisted(product.id);
  const primaryImage = presentation.images[0];
  const primaryColor = presentation.colors[0];

  return (
    <article className="group flex flex-col">
      {/* Studio Image Container */}
      <div className="relative aspect-[3/4] w-full bg-[#DCDAD5] overflow-hidden">
        <Link
          to={`/products/${product.slug}`}
          className="block w-full h-full"
          aria-label={`View ${product.name}`}
        >
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-left Micro Badge */}
        <span className="pointer-events-none absolute top-3 left-3 bg-[#F5F3EE] text-[#141414] text-[9px] uppercase tracking-[0.14em] font-medium px-2 py-1 leading-none">
          {presentation.badge}
        </span>

        {/* Top-right Wishlist Heart */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={liked ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          aria-pressed={liked}
          className="absolute top-2.5 right-2.5 w-8 h-8 flex items-center justify-center text-[#141414] hover:opacity-70 transition-opacity cursor-pointer"
        >
          <Heart
            className="w-[15px] h-[15px]"
            strokeWidth={1.6}
            fill={liked ? '#141414' : 'none'}
          />
        </button>
      </div>

      {/* Product Meta */}
      <div className="pt-3 flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <Link
            to={`/products/${product.slug}`}
            className="text-[12.5px] font-medium text-[#141414] hover:underline truncate"
          >
            {product.name}
          </Link>
          <span className="text-[12.5px] font-medium text-[#141414] shrink-0 tabular-nums">
            {formatEGP(product.price_minor)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#73706A] truncate">{presentation.subtitle}</p>
          <div className="flex items-center gap-1 shrink-0" title={primaryColor?.name}>
            {presentation.colors.slice(0, 3).map((color) => (
              <span
                key={color.name}
                className="w-2.5 h-2.5 rounded-full border border-[#C9C5BC]"
                style={{ backgroundColor: color.hex }}
                aria-label={color.name}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
