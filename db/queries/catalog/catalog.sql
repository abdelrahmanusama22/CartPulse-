-- name: ListCategories :many
SELECT id, name, slug, description, created_at, updated_at
FROM categories
ORDER BY name;

-- name: GetCategoryByID :one
SELECT id, name, slug, description, created_at, updated_at
FROM categories
WHERE id = $1;

-- name: ListCollections :many
SELECT id, name, slug, description, created_at, updated_at
FROM collections
ORDER BY name;

-- name: ListProducts :many
SELECT id, category_id, collection_id, name, slug, description, price_minor, status, created_at, updated_at
FROM products
ORDER BY created_at DESC;

-- name: ListActiveProducts :many
SELECT id, category_id, collection_id, name, slug, description, price_minor, status, created_at, updated_at
FROM products
WHERE status = 'active'
ORDER BY created_at DESC;

-- name: GetProductByID :one
SELECT id, category_id, collection_id, name, slug, description, price_minor, status, created_at, updated_at
FROM products
WHERE id = $1;

-- name: GetProductBySlug :one
SELECT id, category_id, collection_id, name, slug, description, price_minor, status, created_at, updated_at
FROM products
WHERE slug = $1;

-- name: ProductSlugExists :one
SELECT EXISTS(SELECT 1 FROM products WHERE slug = $1) AS exists;

-- name: CreateProduct :one
INSERT INTO products (category_id, collection_id, name, slug, description, price_minor, status)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING id, category_id, collection_id, name, slug, description, price_minor, status, created_at, updated_at;

-- name: UpdateProduct :one
UPDATE products
SET category_id = $2,
    collection_id = $3,
    name = $4,
    description = $5,
    price_minor = $6,
    status = $7,
    updated_at = NOW()
WHERE id = $1
RETURNING id, category_id, collection_id, name, slug, description, price_minor, status, created_at, updated_at;

-- name: ArchiveProduct :one
UPDATE products
SET status = 'archived',
    updated_at = NOW()
WHERE id = $1
RETURNING id, category_id, collection_id, name, slug, description, price_minor, status, created_at, updated_at;

-- name: ListProductVariants :many
SELECT id, product_id, sku, color, size, is_active, created_at, updated_at
FROM product_variants
WHERE product_id = $1
ORDER BY color, size;

-- name: ListProductVariantsWithStock :many
SELECT
    pv.id,
    pv.product_id,
    pv.sku,
    pv.color,
    pv.size,
    pv.is_active,
    COALESCE(il.on_hand, 0)::INT AS on_hand,
    COALESCE(il.reserved, 0)::INT AS reserved,
    GREATEST(COALESCE(il.on_hand - il.reserved, 0), 0)::INT AS available_stock
FROM product_variants pv
LEFT JOIN inventory_levels il ON il.variant_id = pv.id
WHERE pv.product_id = $1
ORDER BY pv.created_at, pv.color, pv.size;

-- name: ListVariantsWithStockByProductIDs :many
SELECT
    pv.id,
    pv.product_id,
    pv.sku,
    pv.color,
    pv.size,
    pv.is_active,
    COALESCE(il.on_hand, 0)::INT AS on_hand,
    COALESCE(il.reserved, 0)::INT AS reserved,
    GREATEST(COALESCE(il.on_hand - il.reserved, 0), 0)::INT AS available_stock
FROM product_variants pv
LEFT JOIN inventory_levels il ON il.variant_id = pv.id
WHERE pv.product_id = ANY($1::uuid[])
ORDER BY pv.created_at, pv.color, pv.size;

-- name: CreateProductVariant :one
INSERT INTO product_variants (product_id, sku, color, size, is_active)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, product_id, sku, color, size, is_active, created_at, updated_at;

-- name: ListProductImages :many
SELECT id, product_id, image_url, alt_text, sort_order, is_primary, created_at
FROM product_images
WHERE product_id = $1
ORDER BY is_primary DESC, sort_order ASC;

-- name: ListImagesByProductIDs :many
SELECT id, product_id, image_url, alt_text, sort_order, is_primary, created_at
FROM product_images
WHERE product_id = ANY($1::uuid[])
ORDER BY is_primary DESC, sort_order ASC;

-- name: ClearPrimaryProductImages :exec
UPDATE product_images
SET is_primary = FALSE
WHERE product_id = $1 AND is_primary = TRUE;

-- name: CreateProductImage :one
INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, product_id, image_url, alt_text, sort_order, is_primary, created_at;

-- name: GetAdminProductCounts :one
SELECT
    COUNT(*)::INT AS total,
    COUNT(*) FILTER (WHERE status = 'active')::INT AS active,
    COUNT(*) FILTER (WHERE status = 'draft')::INT AS draft,
    COUNT(*) FILTER (WHERE status = 'archived')::INT AS archived
FROM products;

-- name: ListAdminProducts :many
SELECT
    p.id,
    p.category_id,
    c.name AS category_name,
    p.collection_id,
    COALESCE(col.name, '')::TEXT AS collection_name,
    p.name,
    p.slug,
    p.description,
    p.price_minor,
    p.status,
    p.created_at,
    p.updated_at,
    COALESCE(MIN(pv.sku), '')::TEXT AS primary_sku,
    COUNT(DISTINCT pv.id)::INT AS variants_count,
    COALESCE(SUM(GREATEST(COALESCE(il.on_hand - il.reserved, 0), 0)), 0)::INT AS available_stock,
    COALESCE((
        SELECT pi.image_url
        FROM product_images pi
        WHERE pi.product_id = p.id
        ORDER BY pi.is_primary DESC, pi.sort_order ASC
        LIMIT 1
    ), '')::TEXT AS primary_image_url
FROM products p
JOIN categories c ON c.id = p.category_id
LEFT JOIN collections col ON col.id = p.collection_id
LEFT JOIN product_variants pv ON pv.product_id = p.id
LEFT JOIN inventory_levels il ON il.variant_id = pv.id
WHERE ($1::TEXT = '' OR $1::TEXT = 'all' OR p.status = $1::TEXT)
  AND ($2::TEXT = '' OR p.name ILIKE '%' || $2::TEXT || '%' OR EXISTS (
      SELECT 1 FROM product_variants pv2
      WHERE pv2.product_id = p.id AND pv2.sku ILIKE '%' || $2::TEXT || '%'
  ))
GROUP BY p.id, c.name, col.name
ORDER BY
    CASE WHEN $3::TEXT = 'price_asc' THEN p.price_minor END ASC,
    CASE WHEN $3::TEXT = 'price_desc' THEN p.price_minor END DESC,
    p.created_at DESC
LIMIT $4 OFFSET $5;

-- name: CountAdminProductsFiltered :one
SELECT COUNT(*)::INT AS count
FROM products p
WHERE ($1::TEXT = '' OR $1::TEXT = 'all' OR p.status = $1::TEXT)
  AND ($2::TEXT = '' OR p.name ILIKE '%' || $2::TEXT || '%' OR EXISTS (
      SELECT 1 FROM product_variants pv2
      WHERE pv2.product_id = p.id AND pv2.sku ILIKE '%' || $2::TEXT || '%'
  ));
