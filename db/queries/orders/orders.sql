-- name: NextOrderNumberSeq :one
SELECT nextval('order_number_seq')::BIGINT AS seq;

-- name: DeductInventoryOnHandAtomic :one
UPDATE inventory_levels
SET on_hand = on_hand - $2,
    updated_at = NOW()
WHERE variant_id = $1
  AND (on_hand - reserved) >= $2
RETURNING id, variant_id, on_hand, reserved, low_stock_threshold, updated_at;

-- name: RestoreInventoryOnHand :one
UPDATE inventory_levels
SET on_hand = on_hand + $2,
    updated_at = NOW()
WHERE variant_id = $1
RETURNING id, variant_id, on_hand, reserved, low_stock_threshold, updated_at;

-- name: CreateOrder :one
INSERT INTO orders (
    order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
RETURNING id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at;

-- name: CreateOrderItem :one
INSERT INTO order_items (
    order_id, product_id, variant_id, product_name, sku, size, color,
    unit_price_minor, quantity, line_total_minor
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
RETURNING id, order_id, product_id, variant_id, product_name, sku, size, color,
    unit_price_minor, quantity, line_total_minor;

-- name: CreateOrderAddress :one
INSERT INTO order_addresses (
    order_id, first_name, last_name, address_line1, address_line2, city, postal_code, country, phone
)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
RETURNING order_id, first_name, last_name, address_line1, address_line2, city, postal_code, country, phone;

-- name: CreateOrderEvent :one
INSERT INTO order_events (order_id, event_type, note, actor_user_id)
VALUES ($1, $2, $3, $4)
RETURNING id, order_id, event_type, note, actor_user_id, created_at;

-- name: GetOrderByID :one
SELECT id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at
FROM orders
WHERE id = $1;

-- name: GetOrderByIDForUpdate :one
SELECT id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at
FROM orders
WHERE id = $1
FOR UPDATE;

-- name: GetOrderByNumber :one
SELECT id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at
FROM orders
WHERE order_number = $1;

-- name: GetOrderByIdempotencyKey :one
SELECT id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at
FROM orders
WHERE idempotency_key = $1;

-- name: ListOrdersByUserID :many
SELECT id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at
FROM orders
WHERE user_id = $1
ORDER BY created_at DESC;

-- name: ListOrderItems :many
SELECT id, order_id, product_id, variant_id, product_name, sku, size, color,
    unit_price_minor, quantity, line_total_minor
FROM order_items
WHERE order_id = $1
ORDER BY id ASC;

-- name: GetOrderAddress :one
SELECT order_id, first_name, last_name, address_line1, address_line2, city, postal_code, country, phone
FROM order_addresses
WHERE order_id = $1;

-- name: ListOrderEvents :many
SELECT id, order_id, event_type, note, actor_user_id, created_at
FROM order_events
WHERE order_id = $1
ORDER BY created_at DESC;

-- name: GetAdminOrderCounts :one
SELECT
    COUNT(*)::INT AS total,
    COUNT(*) FILTER (WHERE fulfillment_status = 'unfulfilled')::INT AS to_fulfill,
    COUNT(*) FILTER (WHERE fulfillment_status = 'processing')::INT AS processing,
    COUNT(*) FILTER (WHERE fulfillment_status = 'shipped')::INT AS on_the_way,
    COUNT(*) FILTER (WHERE fulfillment_status = 'delivered')::INT AS delivered,
    COUNT(*) FILTER (WHERE fulfillment_status = 'cancelled')::INT AS cancelled
FROM orders;

-- name: CountAdminOrdersFiltered :one
SELECT COUNT(*)::INT AS count
FROM orders o
WHERE ($1::TEXT = '' OR $1::TEXT = 'all' OR o.fulfillment_status = $1::TEXT)
  AND ($2::TEXT = '' OR o.order_number ILIKE '%' || $2::TEXT || '%'
       OR o.customer_name ILIKE '%' || $2::TEXT || '%'
       OR o.customer_email ILIKE '%' || $2::TEXT || '%');

-- name: ListAdminOrders :many
SELECT id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at
FROM orders o
WHERE ($1::TEXT = '' OR $1::TEXT = 'all' OR o.fulfillment_status = $1::TEXT)
  AND ($2::TEXT = '' OR o.order_number ILIKE '%' || $2::TEXT || '%'
       OR o.customer_name ILIKE '%' || $2::TEXT || '%'
       OR o.customer_email ILIKE '%' || $2::TEXT || '%')
ORDER BY o.created_at DESC
LIMIT $3 OFFSET $4;

-- name: UpdateOrderStatus :one
UPDATE orders
SET fulfillment_status = $2,
    payment_status = $3,
    updated_at = NOW()
WHERE id = $1
RETURNING id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at;
