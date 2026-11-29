-- name: GetStoreSettings :one
SELECT
    id,
    store_name,
    contact_email,
    currency,
    timezone,
    standard_shipping_minor,
    free_shipping_threshold_minor,
    low_stock_threshold,
    cod_enabled,
    notifications_enabled,
    updated_at
FROM store_settings
WHERE id = 1;

-- name: UpdateStoreSettings :one
INSERT INTO store_settings (
    id,
    store_name,
    contact_email,
    currency,
    timezone,
    standard_shipping_minor,
    free_shipping_threshold_minor,
    low_stock_threshold,
    cod_enabled,
    notifications_enabled,
    updated_at
)
VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
ON CONFLICT (id) DO UPDATE
SET store_name = EXCLUDED.store_name,
    contact_email = EXCLUDED.contact_email,
    currency = EXCLUDED.currency,
    timezone = EXCLUDED.timezone,
    standard_shipping_minor = EXCLUDED.standard_shipping_minor,
    free_shipping_threshold_minor = EXCLUDED.free_shipping_threshold_minor,
    low_stock_threshold = EXCLUDED.low_stock_threshold,
    cod_enabled = EXCLUDED.cod_enabled,
    notifications_enabled = EXCLUDED.notifications_enabled,
    updated_at = NOW()
RETURNING
    id,
    store_name,
    contact_email,
    currency,
    timezone,
    standard_shipping_minor,
    free_shipping_threshold_minor,
    low_stock_threshold,
    cod_enabled,
    notifications_enabled,
    updated_at;

-- name: DeleteExpiredSessions :execrows
DELETE FROM sessions
WHERE expires_at < NOW()
   OR (revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '7 days');

-- name: DeleteStaleGuestCarts :execrows
DELETE FROM carts
WHERE user_id IS NULL
  AND status = 'active'
  AND updated_at < NOW() - INTERVAL '7 days';
