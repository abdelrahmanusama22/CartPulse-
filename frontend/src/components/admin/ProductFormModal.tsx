import { useEffect, useRef, useState } from 'react';
import { Archive, Check, ChevronDown, ImagePlus, X } from 'lucide-react';
import {
  useAdminCategories,
  useAdminCollections,
  useArchiveAdminProduct,
  useCreateAdminProduct,
  useUpdateAdminProduct,
} from '../../api/adminCatalog';
import { extractErrorMessage, extractFieldErrors } from '../../api/client';
import type { AdminProduct, AdminProductStatus } from '../../types/catalog';
import {
  GarmentIllustration,
  inferGarmentKind,
  type GarmentKind,
} from './GarmentIllustration';

interface ProductFormModalProps {
  open: boolean;
  product: AdminProduct | null;
  onClose: () => void;
}

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One size'];
const GARMENT_OPTIONS: { value: GarmentKind; label: string }[] = [
  { value: 'tee', label: 'tee' },
  { value: 'hoodie', label: 'hoodie' },
  { value: 'trouser', label: 'trouser' },
  { value: 'overshirt', label: 'overshirt' },
  { value: 'cap', label: 'cap' },
  { value: 'tote', label: 'tote' },
];

async function compressImageToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxW = 800;
        const maxH = 1000;
        let { width, height } = img;
        const ratio = Math.min(maxW / width, maxH / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function ProductFormModal({ open, product, onClose }: ProductFormModalProps) {
  const isEditing = Boolean(product);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data: categories = [] } = useAdminCategories();
  const { data: collections = [] } = useAdminCollections();
  const createMutation = useCreateAdminProduct();
  const updateMutation = useUpdateAdminProduct();
  const archiveMutation = useArchiveAdminProduct();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [priceEgp, setPriceEgp] = useState('0');
  const [availableStock, setAvailableStock] = useState('0');
  const [sku, setSku] = useState('');
  const [status, setStatus] = useState<AdminProductStatus>('draft');
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['S', 'M', 'L']);
  const [baseColor, setBaseColor] = useState('Chalk');
  const [garmentKind, setGarmentKind] = useState<GarmentKind>('tee');
  const [imageUrl, setImageUrl] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setFieldErrors({});
    setImageError(null);

    if (product) {
      setName(product.name);
      setDescription(product.description ?? '');
      setCategoryId(product.category_id);
      setCollectionId(product.collection_id ?? '');
      setPriceEgp(String(product.price_minor / 100));
      setAvailableStock(String(product.available_stock));

      // Strip trailing -SIZE suffix if present to show base SKU cleanly
      const baseSku = product.primary_sku.replace(/-(XS|S|M|L|XL|XXL|ONESIZE)$/i, '');
      setSku(baseSku);
      setStatus(product.status);

      const existingSizes = Array.from(new Set(product.variants.map((v) => v.size)));
      setSelectedSizes(existingSizes.length > 0 ? existingSizes : ['S', 'M', 'L']);
      setBaseColor(product.variants[0]?.color ?? 'Chalk');

      if (product.primary_image_url.startsWith('illustration:')) {
        setGarmentKind(product.primary_image_url.replace('illustration:', '') as GarmentKind);
        setImageUrl('');
      } else {
        setGarmentKind(inferGarmentKind(`${product.name} ${product.category_name}`));
        setImageUrl(product.primary_image_url);
      }
    } else {
      setName('');
      setDescription('');
      setCategoryId(categories[0]?.id ?? '');
      setCollectionId(collections[0]?.id ?? '');
      setPriceEgp('0');
      setAvailableStock('0');
      setSku('');
      setStatus('draft');
      setSelectedSizes(['S', 'M', 'L']);
      setBaseColor('Chalk');
      setGarmentKind('tee');
      setImageUrl('');
    }
  }, [open, product, categories, collections]);

  if (!open) return null;

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) => {
      if (prev.includes(size)) {
        if (prev.length === 1) return prev; // keep at least one size selected
        return prev.filter((s) => s !== size);
      }
      return [...prev, size];
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError(null);

    if (file.size > 3 * 1024 * 1024) {
      setImageError('Image must be 3 MB or smaller.');
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setImageError('Supported formats: PNG, JPG, or WebP.');
      return;
    }

    try {
      const dataUrl = await compressImageToDataURL(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Failed to process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsedPrice = Number(priceEgp);
    const parsedStock = Number(availableStock);

    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setFieldErrors({ price_minor: 'Enter a valid non-negative price in EGP.' });
      return;
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setFieldErrors({ available_stock: 'Enter a valid non-negative stock quantity.' });
      return;
    }

    const priceMinor = Math.round(parsedPrice * 100);
    const resolvedImage = imageUrl.trim() || `illustration:${garmentKind}`;

    try {
      if (product) {
        await updateMutation.mutateAsync({
          id: product.id,
          name,
          description,
          category_id: categoryId,
          collection_id: collectionId || null,
          price_minor: priceMinor,
          status,
          sku,
          color: baseColor || 'Chalk',
          sizes: selectedSizes,
          available_stock: Math.floor(parsedStock),
          image_url: resolvedImage,
          alt_text: name,
        });
      } else {
        await createMutation.mutateAsync({
          name,
          description,
          category_id: categoryId,
          collection_id: collectionId || null,
          price_minor: priceMinor,
          status,
          sku,
          color: baseColor || 'Chalk',
          sizes: selectedSizes,
          available_stock: Math.floor(parsedStock),
          image_url: resolvedImage,
          alt_text: name,
        });
      }
      onClose();
    } catch (err) {
      const fields = extractFieldErrors(err);
      if (Object.keys(fields).length > 0) {
        setFieldErrors(fields);
      } else {
        setFormError(extractErrorMessage(err));
      }
    }
  };

  const handleArchive = async () => {
    if (!product) return;
    setFormError(null);
    try {
      await archiveMutation.mutateAsync(product.id);
      onClose();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit product' : 'Add a new product'}
    >
      {/* Backdrop */}
      <div className="fixed inset-0 bg-[#141414]/45 backdrop-blur-[1px]" onClick={onClose} />

      {/* Modal Surface */}
      <div className="relative z-10 w-full max-w-[820px] bg-[#FAF9F6] border border-[#E2DFD8] rounded-xl shadow-[0_24px_60px_rgba(20,20,20,0.18)] overflow-hidden my-auto">
        {/* Header */}
        <div className="px-7 py-5 border-b border-[#E8E5DE] flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-[#141414]">
              {isEditing ? 'Edit product' : 'Add a new product'}
            </h2>
            <p className="text-[12px] text-[#73706A] mt-0.5">
              Give every piece the details it deserves.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#73706A] hover:text-[#141414] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.7} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <div
              role="alert"
              className="mx-7 mt-5 px-4 py-3 border border-[#141414] bg-[#E8E5DE] text-[12px] text-[#141414]"
            >
              {formError}
            </div>
          )}

          {/* 2-Column Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12 max-h-[72vh] overflow-y-auto">
            {/* Left Column: Product Details + Pricing & Inventory */}
            <div className="lg:col-span-7 p-7 space-y-6">
              {/* Product details */}
              <div className="space-y-4">
                <h3 className="text-[13px] font-semibold text-[#141414]">Product details</h3>

                <div>
                  <label
                    htmlFor="prod-name"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Product name
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Essential boxy tee"
                    className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] text-[#141414] placeholder:text-[#A5A096] focus:outline-none transition-colors ${
                      fieldErrors.name
                        ? 'border-[#991B1B]'
                        : 'border-[#E2DFD8] focus:border-[#141414]'
                    }`}
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-desc"
                    className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                  >
                    Description
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Fabric, fit, feel. Keep it considered."
                    className="w-full p-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] text-[#141414] placeholder:text-[#A5A096] focus:outline-none resize-none transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="prod-category"
                      className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                    >
                      Category
                    </label>
                    <div className="relative">
                      <select
                        id="prod-category"
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className={`appearance-none w-full h-10 pl-3 pr-8 bg-white border rounded-md text-[12.5px] text-[#141414] focus:outline-none cursor-pointer ${
                          fieldErrors.category_id
                            ? 'border-[#991B1B]'
                            : 'border-[#E2DFD8] focus:border-[#141414]'
                        }`}
                      >
                        <option value="">Select category…</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-3.5 h-3.5 text-[#73706A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.6}
                      />
                    </div>
                    {fieldErrors.category_id && (
                      <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.category_id}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="prod-collection"
                      className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                    >
                      Collection
                    </label>
                    <div className="relative">
                      <select
                        id="prod-collection"
                        value={collectionId}
                        onChange={(e) => setCollectionId(e.target.value)}
                        className="appearance-none w-full h-10 pl-3 pr-8 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] text-[#141414] focus:outline-none cursor-pointer"
                      >
                        <option value="">None</option>
                        {collections.map((col) => (
                          <option key={col.id} value={col.id}>
                            {col.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-3.5 h-3.5 text-[#73706A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.6}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-[#E8E5DE]" />

              {/* Pricing & inventory */}
              <div className="space-y-4">
                <h3 className="text-[13px] font-semibold text-[#141414]">Pricing &amp; inventory</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="prod-price"
                      className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                    >
                      Price (EGP)
                    </label>
                    <input
                      id="prod-price"
                      type="number"
                      min="0"
                      step="1"
                      value={priceEgp}
                      onChange={(e) => setPriceEgp(e.target.value)}
                      className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] text-[#141414] tabular-nums focus:outline-none ${
                        fieldErrors.price_minor
                          ? 'border-[#991B1B]'
                          : 'border-[#E2DFD8] focus:border-[#141414]'
                      }`}
                    />
                    {fieldErrors.price_minor && (
                      <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.price_minor}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="prod-stock"
                      className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                    >
                      Available stock
                    </label>
                    <input
                      id="prod-stock"
                      type="number"
                      min="0"
                      step="1"
                      value={availableStock}
                      onChange={(e) => setAvailableStock(e.target.value)}
                      className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] text-[#141414] tabular-nums focus:outline-none ${
                        fieldErrors.available_stock
                          ? 'border-[#991B1B]'
                          : 'border-[#E2DFD8] focus:border-[#141414]'
                      }`}
                    />
                    {fieldErrors.available_stock && (
                      <p className="mt-1 text-[11px] text-[#991B1B]">
                        {fieldErrors.available_stock}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="prod-sku"
                      className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                    >
                      SKU
                    </label>
                    <input
                      id="prod-sku"
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="VYR-TEE-013"
                      className={`w-full h-10 px-3 bg-white border rounded-md text-[12.5px] text-[#141414] placeholder:text-[#A5A096] font-mono focus:outline-none ${
                        fieldErrors.sku
                          ? 'border-[#991B1B]'
                          : 'border-[#E2DFD8] focus:border-[#141414]'
                      }`}
                    />
                    {fieldErrors.sku && (
                      <p className="mt-1 text-[11px] text-[#991B1B]">{fieldErrors.sku}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="prod-status"
                      className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                    >
                      Status
                    </label>
                    <div className="relative">
                      <select
                        id="prod-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value as AdminProductStatus)}
                        className="appearance-none w-full h-10 pl-3 pr-8 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] text-[#141414] focus:outline-none cursor-pointer"
                      >
                        <option value="draft">Draft</option>
                        <option value="active">Active</option>
                        <option value="archived">Archived</option>
                      </select>
                      <ChevronDown
                        className="w-3.5 h-3.5 text-[#73706A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.6}
                      />
                    </div>
                  </div>
                </div>

                {/* Available Sizes Multi-select */}
                <div>
                  <span className="block text-[11.5px] font-medium text-[#141414] mb-2">
                    Available sizes
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_SIZES.map((size) => {
                      const active = selectedSizes.includes(size);
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => toggleSize(size)}
                          aria-pressed={active}
                          className={`h-9 min-w-[38px] px-3 rounded border text-[11.5px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#141414] text-[#F5F3EE] border-[#141414]'
                              : 'bg-white text-[#5C5954] border-[#E2DFD8] hover:border-[#141414] hover:text-[#141414]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-[#8A857C] mt-2">
                    Stock is distributed evenly across selected sizes in PostgreSQL.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Product Media */}
            <div className="lg:col-span-5 p-7 border-t lg:border-t-0 lg:border-l border-[#E8E5DE] space-y-4">
              <h3 className="text-[13px] font-semibold text-[#141414]">Product media</h3>

              {/* 4:5 Preview Frame */}
              <div className="relative aspect-[4/5] w-full rounded-md bg-[#EFECE6] border border-[#E2DFD8] overflow-hidden flex items-center justify-center">
                {imageUrl ? (
                  <>
                    <img
                      src={imageUrl}
                      alt={name || 'Product preview'}
                      className="w-full h-full object-cover object-center"
                    />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      aria-label="Remove uploaded image"
                      className="absolute top-2.5 right-2.5 w-7 h-7 rounded bg-white/90 text-[#141414] flex items-center justify-center hover:bg-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <GarmentIllustration
                    kind={garmentKind}
                    outlineOnly
                    className="w-32 h-32 opacity-80"
                  />
                )}
              </div>

              {/* Hidden file input + Upload button */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-10 bg-white border border-[#E2DFD8] hover:border-[#141414] rounded-md text-[12px] font-medium text-[#141414] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" strokeWidth={1.6} />
                <span>Upload image</span>
              </button>

              {imageError ? (
                <p className="text-[11px] text-[#991B1B] text-center">{imageError}</p>
              ) : (
                <p className="text-[10.5px] text-[#8A857C] text-center leading-relaxed">
                  PNG, JPG or WebP &middot; up to 3 MB
                  <br />
                  Recommended ratio: 4:5
                </p>
              )}

              <div>
                <label
                  htmlFor="prod-image-url"
                  className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                >
                  Or paste image URL
                </label>
                <input
                  id="prod-image-url"
                  type="text"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/images/essential-boxy-tee.jpg"
                  className="w-full h-9 px-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12px] text-[#141414] placeholder:text-[#A5A096] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-color"
                  className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                >
                  Base color
                </label>
                <input
                  id="prod-color"
                  type="text"
                  value={baseColor}
                  onChange={(e) => setBaseColor(e.target.value)}
                  placeholder="Chalk"
                  className="w-full h-10 px-3 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] text-[#141414] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-illustration"
                  className="block text-[11.5px] font-medium text-[#141414] mb-1.5"
                >
                  Garment illustration
                </label>
                <div className="relative">
                  <select
                    id="prod-illustration"
                    value={garmentKind}
                    onChange={(e) => setGarmentKind(e.target.value as GarmentKind)}
                    className="appearance-none w-full h-10 pl-3 pr-8 bg-white border border-[#E2DFD8] focus:border-[#141414] rounded-md text-[12.5px] text-[#141414] focus:outline-none cursor-pointer"
                  >
                    {GARMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#73706A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.6}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="px-7 py-4 border-t border-[#E8E5DE] bg-[#F5F3EE] flex items-center justify-between gap-3">
            <div>
              {isEditing && product?.status !== 'archived' && (
                <button
                  type="button"
                  onClick={handleArchive}
                  disabled={archiveMutation.isPending}
                  className="h-9 px-3 rounded-md border border-[#E2DFD8] hover:border-[#991B1B] text-[12px] text-[#73706A] hover:text-[#991B1B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>{archiveMutation.isPending ? 'Archiving…' : 'Archive'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 bg-white border border-[#E2DFD8] hover:border-[#141414] rounded-md text-[12px] font-medium text-[#141414] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-9 px-4 bg-[#141414] hover:bg-[#262626] disabled:opacity-60 rounded-md text-[12px] font-medium text-[#F5F3EE] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2} />
                <span>{isSaving ? 'Saving…' : 'Save product'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
