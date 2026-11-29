-- name: ListDiscounts :many
SELECT id, code, discount_type, value, min_order_minor, max_uses, used_count, status, created_at, updated_at
FROM discounts
ORDER BY created_at DESC;

-- name: GetDiscountByCode :one
SELECT id, code, discount_type, value, min_order_minor, max_uses, used_count, status, created_at, updated_at
FROM discounts
WHERE code = $1;

-- name: GetDiscountByID :one
SELECT id, code, discount_type, value, min_order_minor, max_uses, used_count, status, created_at, updated_at
FROM discounts
WHERE id = $1;

-- name: CreateDiscount :one
INSERT INTO discounts (code, discount_type, value, min_order_minor, max_uses, status)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, code, discount_type, value, min_order_minor, max_uses, used_count, status, created_at, updated_at;

-- name: UpdateDiscountStatus :one
UPDATE discounts
SET status = $2, updated_at = NOW()
WHERE id = $1
RETURNING id, code, discount_type, value, min_order_minor, max_uses, used_count, status, created_at, updated_at;

-- name: IncrementDiscountUsageAtomic :one
UPDATE discounts
SET used_count = used_count + 1,
    updated_at = NOW()
WHERE id = $1
  AND status = 'active'
  AND (max_uses IS NULL OR used_count < max_uses)
RETURNING id, code, discount_type, value, min_order_minor, max_uses, used_count, status, created_at, updated_at;
