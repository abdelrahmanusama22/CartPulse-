-- name: GetActiveCartByUserID :one
SELECT id, user_id, guest_token, status, created_at, updated_at
FROM carts
WHERE user_id = $1 AND status = 'active'
LIMIT 1;

-- name: GetActiveCartByGuestToken :one
SELECT id, user_id, guest_token, status, created_at, updated_at
FROM carts
WHERE guest_token = $1 AND status = 'active'
LIMIT 1;

-- name: CreateCart :one
INSERT INTO carts (user_id, guest_token, status)
VALUES ($1, $2, 'active')
RETURNING id, user_id, guest_token, status, created_at, updated_at;

-- name: MarkCartConverted :exec
UPDATE carts
SET status = 'converted', updated_at = NOW()
WHERE id = $1;

-- name: MarkCartMerged :exec
UPDATE carts
SET status = 'merged', updated_at = NOW()
WHERE id = $1;

-- name: ClearCartItems :exec
DELETE FROM cart_items
WHERE cart_id = $1;

-- name: UpsertCartItem :one
INSERT INTO cart_items (cart_id, variant_id, quantity)
VALUES ($1, $2, $3)
ON CONFLICT (cart_id, variant_id) DO UPDATE
SET quantity = cart_items.quantity + EXCLUDED.quantity,
    updated_at = NOW()
RETURNING id, cart_id, variant_id, quantity, created_at, updated_at;

-- name: UpdateCartItemQuantity :one
UPDATE cart_items
SET quantity = $3, updated_at = NOW()
WHERE id = $1 AND cart_id = $2
RETURNING id, cart_id, variant_id, quantity, created_at, updated_at;

-- name: DeleteCartItem :exec
DELETE FROM cart_items
WHERE id = $1 AND cart_id = $2;

-- name: GetCartItemByID :one
SELECT id, cart_id, variant_id, quantity, created_at, updated_at
FROM cart_items
WHERE id = $1 AND cart_id = $2;

-- name: GetCartItemByVariant :one
SELECT id, cart_id, variant_id, quantity, created_at, updated_at
FROM cart_items
WHERE cart_id = $1 AND variant_id = $2;

-- name: ListCartItemsDetailed :many
SELECT
    ci.id,
    ci.cart_id,
    ci.variant_id,
    ci.quantity,
    pv.product_id,
    pv.sku,
    pv.color,
    pv.size,
    pv.is_active AS variant_active,
    p.name AS product_name,
    p.slug AS product_slug,
    p.price_minor,
    p.status AS product_status,
    GREATEST(COALESCE(il.on_hand - il.reserved, 0), 0)::INT AS available_stock,
    COALESCE((
        SELECT pi.image_url
        FROM product_images pi
        WHERE pi.product_id = p.id
        ORDER BY pi.is_primary DESC, pi.sort_order ASC
        LIMIT 1
    ), '')::TEXT AS primary_image_url
FROM cart_items ci
JOIN product_variants pv ON pv.id = ci.variant_id
JOIN products p ON p.id = pv.product_id
LEFT JOIN inventory_levels il ON il.variant_id = pv.id
WHERE ci.cart_id = $1
ORDER BY ci.created_at ASC, ci.variant_id ASC;

-- name: GetVariantPurchasableInfo :one
SELECT
    pv.id AS variant_id,
    pv.product_id,
    pv.sku,
    pv.color,
    pv.size,
    pv.is_active AS variant_active,
    p.name AS product_name,
    p.price_minor,
    p.status AS product_status,
    GREATEST(COALESCE(il.on_hand - il.reserved, 0), 0)::INT AS available_stock
FROM product_variants pv
JOIN products p ON p.id = pv.product_id
LEFT JOIN inventory_levels il ON il.variant_id = pv.id
WHERE pv.id = $1;
