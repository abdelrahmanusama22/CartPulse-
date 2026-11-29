-- name: UpsertInventoryLevel :one
INSERT INTO inventory_levels (variant_id, on_hand, reserved, low_stock_threshold)
VALUES ($1, $2, 0, $3)
ON CONFLICT (variant_id) DO UPDATE
SET on_hand = EXCLUDED.on_hand,
    updated_at = NOW()
RETURNING id, variant_id, on_hand, reserved, low_stock_threshold, updated_at;

-- name: GetInventoryLevelForUpdate :one
SELECT id, variant_id, on_hand, reserved, low_stock_threshold, updated_at
FROM inventory_levels
WHERE variant_id = $1
FOR UPDATE;

-- name: UpdateInventoryOnHand :one
UPDATE inventory_levels
SET on_hand = $2,
    updated_at = NOW()
WHERE variant_id = $1
RETURNING id, variant_id, on_hand, reserved, low_stock_threshold, updated_at;

-- name: CreateInventoryMovement :one
INSERT INTO inventory_movements (variant_id, movement_type, quantity, reason)
VALUES ($1, $2, $3, $4)
RETURNING id, variant_id, movement_type, quantity, reason, created_at;

-- name: ListAdminInventory :many
SELECT
    pv.id AS variant_id,
    pv.product_id,
    p.name AS product_name,
    p.slug AS product_slug,
    pv.sku,
    pv.color,
    pv.size,
    pv.is_active,
    COALESCE(il.on_hand, 0)::INT AS on_hand,
    COALESCE(il.reserved, 0)::INT AS reserved,
    GREATEST(COALESCE(il.on_hand - il.reserved, 0), 0)::INT AS available_stock,
    COALESCE((SELECT low_stock_threshold FROM store_settings WHERE id = 1), il.low_stock_threshold, 10)::INT AS low_stock_threshold,
    COALESCE(il.updated_at, pv.updated_at) AS updated_at
FROM product_variants pv
JOIN products p ON p.id = pv.product_id
LEFT JOIN inventory_levels il ON il.variant_id = pv.id
ORDER BY p.created_at DESC, pv.sku ASC;
