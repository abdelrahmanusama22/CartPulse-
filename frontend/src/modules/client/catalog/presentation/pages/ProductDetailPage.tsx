import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { useProductBySlug, useStorefrontProducts } from '../hooks/useCatalog';
import { extractErrorMessage } from '@/core/network';
import { DEFAULT_STOREFRONT_CONFIG } from '@/core/domain';
import { useStorefrontConfig } from '@/modules/client/storeConfig';
import { AccordionItem } from '../components/AccordionItem';
import { ProductCard } from '../components/ProductCard';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { useBag } from '@/modules/client/cart';
import { formatEGP } from '@/core/utils';
import { getProductPresentation } from '../../domain/productPresentation';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: product, isLoading, isError, error } = useProductBySlug(slug);
  const { data: catalogData } = useStorefrontProducts();
  const { data: storeConfig } = useStorefrontConfig();
  const { addToBag, isWishlisted, toggleWishlist, isMutatingCart } = useBag();
  const [bagError, setBagError] = useState<string | null>(null);
  const freeShippingThresholdMinor =
    storeConfig?.free_shipping_threshold_minor ??
    DEFAULT_STOREFRONT_CONFIG.free_shipping_threshold_minor;

  const presentation = useMemo(
    () => (product ? getProductPresentation(product) : null),
    [product]
  );

  const liveVariants = useMemo(
    () => (product?.variants ?? []).filter((v) => v.is_active),
    [product]
  );
  const hasLiveVariants = liveVariants.length > 0;

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Compute stock per size for the currently selected color when live DB variants exist
  const stockBySize = useMemo(() => {
    const map = new Map<string, number>();
    if (!hasLiveVariants) return map;
    for (const v of liveVariants) {
      if (selectedColor && v.color.toLowerCase() !== selectedColor.toLowerCase()) {
        continue;
      }
      map.set(v.size, (map.get(v.size) ?? 0) + v.available_stock);
    }
    return map;
  }, [hasLiveVariants, liveVariants, selectedColor]);

  const selectedVariant = useMemo(() => {
    if (!hasLiveVariants) return null;
    return (
      liveVariants.find(
        (v) =>
          v.size === selectedSize &&
          (!selectedColor || v.color.toLowerCase() === selectedColor.toLowerCase())
      ) ?? null
    );
  }, [hasLiveVariants, liveVariants, selectedSize, selectedColor]);

  const selectedStock = selectedVariant ? selectedVariant.available_stock : null;
  const isOutOfStock = hasLiveVariants && (selectedStock === null || selectedStock <= 0);
  const maxQuantity = selectedStock !== null && selectedStock > 0 ? Math.min(10, selectedStock) : 10;

  useEffect(() => {
    if (!presentation) return;
    setActiveImageIdx(0);
    setBagError(null);

    if (liveVariants.length > 0) {
      const firstInStockVariant =
        liveVariants.find((v) => v.available_stock > 0) ?? liveVariants[0];
      setSelectedColor(firstInStockVariant.color);
      setSelectedSize(firstInStockVariant.size);
    } else {
      const defaultColor = presentation.colors[0]?.name ?? 'Chalk';
      setSelectedColor(defaultColor);
      setSelectedSize(presentation.sizes.includes('M') ? 'M' : presentation.sizes[0] ?? 'M');
    }
    setQuantity(1);
  }, [slug, presentation, liveVariants]);

  const handleSelectColor = (colorName: string) => {
    setSelectedColor(colorName);
    setBagError(null);
    if (!hasLiveVariants) return;
    const matchingColorVariants = liveVariants.filter(
      (v) => v.color.toLowerCase() === colorName.toLowerCase()
    );
    const currentStillInStock = matchingColorVariants.find(
      (v) => v.size === selectedSize && v.available_stock > 0
    );
    if (!currentStillInStock && matchingColorVariants.length > 0) {
      const nextVariant =
        matchingColorVariants.find((v) => v.available_stock > 0) ?? matchingColorVariants[0];
      setSelectedSize(nextVariant.size);
    }
  };

  useEffect(() => {
    if (selectedStock !== null && selectedStock > 0 && quantity > selectedStock) {
      setQuantity(selectedStock);
    }
  }, [selectedStock, quantity]);

  const relatedProducts = useMemo(() => {
    const all = catalogData?.data ?? [];
    return all.filter((p) => p.slug !== slug).slice(0, 3);
  }, [catalogData, slug]);

  if (isLoading) {
    return (
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-10 animate-pulse">
        <div className="h-3 w-48 bg-[#E8E5DE] mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-7 aspect-[4/5] bg-[#E8E5DE]" />
          <div className="lg:col-span-5 space-y-5">
            <div className="h-3 w-36 bg-[#E8E5DE]" />
            <div className="h-9 w-3/4 bg-[#E8E5DE]" />
            <div className="h-5 w-28 bg-[#E8E5DE]" />
            <div className="h-20 w-full bg-[#E8E5DE]" />
            <div className="h-12 w-full bg-[#E8E5DE]" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product || !presentation) {
    return (
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12 py-20 text-center">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] mb-2">
          Piece unavailable
        </p>
        <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[#141414]">
          We couldn&apos;t find that piece.
        </h1>
        <p className="text-[13px] text-[#73706A] mt-2 max-w-md mx-auto">
          {extractErrorMessage(error)}
        </p>
        <Link
          to="/shop"
          className="mt-7 inline-flex items-center gap-2 px-5 py-2.5 bg-[#141414] text-[#F5F3EE] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#2A2A2A] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
          <span>Back to the edit</span>
        </Link>
      </div>
    );
  }

  const liked = isWishlisted(product.id);
  const activeImage = presentation.images[activeImageIdx] ?? presentation.images[0];

  const handleAddToBag = async () => {
    if (isOutOfStock) return;
    setBagError(null);
    if (!selectedVariant) {
      setBagError('This piece currently has no purchasable variants in stock.');
      return;
    }
    try {
      await addToBag({
        variantId: selectedVariant.id,
        quantity,
      });
    } catch (err) {
      setBagError(extractErrorMessage(err));
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="pt-6 pb-7 text-[11px] text-[#73706A]">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/" className="hover:text-[#141414] transition-colors">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/shop" className="hover:text-[#141414] transition-colors">
              The everyday edit
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[#141414]">{product.name}</li>
        </ol>
      </nav>

      {/* Main 2-Column Product Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pb-16 sm:pb-20">
        {/* Left: Studio Image Gallery */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/5] w-full bg-[#DCDAD5] overflow-hidden">
            <img
              src={activeImage}
              alt={product.name}
              className="w-full h-full object-cover object-center"
            />

            <span className="pointer-events-none absolute top-4 left-4 bg-[#F5F3EE] text-[#141414] text-[9px] uppercase tracking-[0.14em] font-medium px-2.5 py-1.5 leading-none">
              The everyday edit
            </span>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={liked ? `Remove ${product.name} from saved` : `Save ${product.name}`}
              aria-pressed={liked}
              className="absolute top-3.5 right-3.5 w-9 h-9 flex items-center justify-center text-[#141414] hover:opacity-70 transition-opacity cursor-pointer"
            >
              <Heart
                className="w-[17px] h-[17px]"
                strokeWidth={1.6}
                fill={liked ? '#141414' : 'none'}
              />
            </button>
          </div>

          {/* Thumbnail Strip + Micro Caption */}
          <div className="mt-3.5 flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {presentation.images.map((imgUrl, idx) => {
                const selected = idx === activeImageIdx;
                return (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={`w-16 h-20 bg-[#DCDAD5] overflow-hidden border transition-colors cursor-pointer ${
                      selected ? 'border-[#141414]' : 'border-transparent hover:border-[#B5B0A6]'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-cover object-center"
                    />
                  </button>
                );
              })}
            </div>

            <p className="text-[9px] uppercase tracking-[0.15em] text-[#73706A] text-right leading-relaxed pt-1">
              Good details
              <br />A better everyday.
            </p>
          </div>
        </div>

        {/* Right: Product Info, Selectors & Accordions */}
        <div className="lg:col-span-5 flex flex-col">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium">
            The everyday edit / {product.category_name || presentation.categoryLabel}
          </p>

          <h1 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#141414] mt-2">
            {product.name}
          </h1>

          {/* Price & Fit */}
          <div className="mt-3.5 pb-5 border-b border-[#E2DFD8] flex items-baseline justify-between gap-4">
            <span className="text-[16px] font-medium text-[#141414] tabular-nums">
              {formatEGP(product.price_minor)}
            </span>
            <span className="text-[11px] text-[#73706A]">{presentation.fitLabel}</span>
          </div>

          {/* Description */}
          <p className="py-5 text-[13px] leading-[1.7] text-[#5A5751]">
            {product.description ||
              'A little more room. A little more weight. Our everyday essential is cut from substantial combed cotton with a relaxed, boxy shape. The kind of piece you come back to.'}
          </p>

          {/* Colour Selector */}
          <div className="pb-5">
            <div className="flex items-center gap-2 text-[11px]">
              <span className="font-medium text-[#141414]">Colour</span>
              <span className="text-[#73706A]">{selectedColor}</span>
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              {presentation.colors.map((color) => {
                const selected = selectedColor === color.name;
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => handleSelectColor(color.name)}
                    aria-label={`Select colour ${color.name}`}
                    aria-pressed={selected}
                    className={`w-7 h-7 rounded-full border border-[#C9C5BC] transition-all cursor-pointer ${
                      selected
                        ? 'ring-1 ring-[#141414] ring-offset-2 ring-offset-[#F5F3EE]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Size Selector (live stock aware) */}
          <div className="pb-5">
            <div className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-2">
                <span className="font-medium text-[#141414]">Select size</span>
                {selectedStock !== null && (
                  <span
                    className={`text-[10.5px] ${
                      selectedStock <= 0
                        ? 'text-rose-700'
                        : selectedStock <= 5
                          ? 'text-amber-700'
                          : 'text-[#73706A]'
                    }`}
                  >
                    {selectedStock <= 0
                      ? '· Out of stock'
                      : selectedStock <= 5
                        ? `· Only ${selectedStock} left`
                        : `· ${selectedStock} available`}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-[#73706A] hover:text-[#141414] transition-colors cursor-pointer"
              >
                <span>Size guide</span>
                <ArrowRight className="w-3 h-3" strokeWidth={1.6} />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {presentation.sizes.map((size) => {
                const sizeStock = hasLiveVariants ? (stockBySize.get(size) ?? 0) : 1;
                const unavailable = hasLiveVariants && sizeStock <= 0;
                const selected = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={unavailable}
                    onClick={() => setSelectedSize(size)}
                    aria-pressed={selected}
                    title={unavailable ? `${size} — Out of stock` : `Size ${size}`}
                    className={`h-11 min-w-[54px] px-3 border text-[12px] font-medium transition-colors ${
                      unavailable
                        ? 'border-[#E6E3DC] text-[#B5B0A6] line-through cursor-not-allowed bg-[#EFECE6]/50'
                        : selected
                          ? 'bg-[#141414] text-[#F5F3EE] border-[#141414] cursor-pointer'
                          : 'bg-transparent text-[#141414] border-[#D8D4CC] hover:border-[#141414] cursor-pointer'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-[#73706A] mt-2.5">{presentation.fitNote}</p>
          </div>

          {/* Quantity + Add to Bag CTA */}
          <div className="flex items-stretch gap-3 pt-1 pb-5">
            <div className="h-12 border border-[#D8D4CC] inline-flex items-center shrink-0">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-full flex items-center justify-center text-[#141414] hover:bg-[#E8E5DE] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
              <span className="w-9 text-center text-[12px] font-medium text-[#141414] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                disabled={isOutOfStock || quantity >= maxQuantity}
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-full flex items-center justify-center text-[#141414] hover:bg-[#E8E5DE] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock || isMutatingCart}
              onClick={() => void handleAddToBag()}
              className="flex-1 h-12 px-5 bg-[#141414] hover:bg-[#262626] disabled:bg-[#9A958C] disabled:cursor-not-allowed text-[#F5F3EE] text-[12px] font-medium tracking-[0.02em] flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>
                {isOutOfStock ? 'Out of stock' : isMutatingCart ? 'Adding…' : 'Add to bag'}
              </span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>

          {bagError && (
            <p role="alert" className="text-[11.5px] text-[#991B1B] pb-4 -mt-2">
              {bagError}
            </p>
          )}

          {/* Shipping & Returns Perks */}
          <div className="space-y-2 pb-6 text-[11px] text-[#73706A]">
            <p className="flex items-center gap-2.5">
              <Truck className="w-3.5 h-3.5 text-[#141414]" strokeWidth={1.5} />
              <span>
                {freeShippingThresholdMinor > 0
                  ? `Free shipping over ${formatEGP(freeShippingThresholdMinor)}`
                  : 'Complimentary shipping on all orders'}
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <RotateCcw className="w-3.5 h-3.5 text-[#141414]" strokeWidth={1.5} />
              <span>Easy 14-day returns</span>
            </p>
          </div>

          {/* Expandable Details Accordions */}
          <div>
            <AccordionItem title="Good details" defaultOpen>
              <ul className="space-y-1.5">
                {presentation.details.map((line) => (
                  <li key={line}>{line}</li>
                ))}
                {selectedVariant && (
                  <li className="text-[11px] font-mono text-[#73706A] pt-1">
                    SKU: {selectedVariant.sku}
                  </li>
                )}
              </ul>
            </AccordionItem>

            <AccordionItem title="Fit & feel">
              <p>
                {presentation.fitLabel}. {presentation.fitNote}
              </p>
            </AccordionItem>

            <AccordionItem title="Care for your piece">
              <p>
                Machine wash cold inside out with similar colours. Do not bleach. Lay flat or hang
                to dry in the shade to preserve fabric weight and shape.
              </p>
            </AccordionItem>

            <AccordionItem title="Delivery & returns">
              <p>
                Standard delivery across Cairo &amp; Giza in 1–3 working days, and nationwide in
                2–5 working days.{' '}
                {freeShippingThresholdMinor > 0
                  ? `Complimentary shipping on orders over ${formatEGP(freeShippingThresholdMinor)}`
                  : 'Complimentary shipping on all orders'}{' '}
                and easy 14-day returns on unworn pieces.
              </p>
            </AccordionItem>
          </div>
        </div>
      </section>

      {/* Complete Your Everyday — Cross-Sell */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-[#E2DFD8] pt-14 pb-16 sm:pb-20">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#73706A] font-medium mb-2">
            Better together
          </p>
          <div className="flex items-end justify-between gap-4 mb-7">
            <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] text-[#141414]">
              Complete your everyday.
            </h2>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#141414] hover:opacity-70 transition-opacity shrink-0"
            >
              <span>Shop all pieces</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </div>
  );
}
