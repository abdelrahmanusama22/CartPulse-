-- name: GetWindowRevenueMetrics :one
WITH window_orders AS (
    SELECT id, LOWER(customer_email) AS email, total_minor
    FROM orders
    WHERE fulfillment_status <> 'cancelled'
      AND created_at >= $1
      AND created_at < $2
),
customer_lifetime AS (
    SELECT LOWER(customer_email) AS email, COUNT(*) AS lifetime_orders
    FROM orders
    WHERE fulfillment_status <> 'cancelled'
    GROUP BY LOWER(customer_email)
)
SELECT
    COALESCE(SUM(wo.total_minor), 0)::BIGINT AS total_revenue_minor,
    COUNT(*)::INT AS orders_count,
    COUNT(DISTINCT wo.email)::INT AS distinct_customers,
    COUNT(DISTINCT wo.email) FILTER (WHERE cl.lifetime_orders > 1)::INT AS returning_customers
FROM window_orders wo
LEFT JOIN customer_lifetime cl ON cl.email = wo.email;

-- name: ListDailyRevenueSeries :many
SELECT
    TO_CHAR(d.day, 'YYYY-MM-DD')::TEXT AS day,
    COALESCE(SUM(o.total_minor), 0)::BIGINT AS revenue_minor
FROM generate_series($1::DATE, $2::DATE, INTERVAL '1 day') AS d(day)
LEFT JOIN orders o
    ON o.fulfillment_status <> 'cancelled'
    AND o.created_at >= d.day
    AND o.created_at < d.day + INTERVAL '1 day'
GROUP BY d.day
ORDER BY d.day ASC;

-- name: ListCategorySalesWindow :many
SELECT
    c.name AS category_name,
    COALESCE(SUM(oi.line_total_minor), 0)::BIGINT AS revenue_minor
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
JOIN products p ON p.id = oi.product_id
JOIN categories c ON c.id = p.category_id
WHERE o.fulfillment_status <> 'cancelled'
  AND o.created_at >= $1
  AND o.created_at < $2
GROUP BY c.name
ORDER BY revenue_minor DESC;

-- name: ListTopBestsellersWindow :many
SELECT
    oi.product_id,
    oi.product_name,
    COALESCE(SUM(oi.quantity), 0)::INT AS units_sold,
    COALESCE(SUM(oi.line_total_minor), 0)::BIGINT AS revenue_minor,
    COALESCE((
        SELECT pi.image_url
        FROM product_images pi
        WHERE pi.product_id = oi.product_id
        ORDER BY pi.is_primary DESC, pi.sort_order ASC
        LIMIT 1
    ), '')::TEXT AS primary_image_url
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
WHERE o.fulfillment_status <> 'cancelled'
  AND o.created_at >= $1
  AND o.created_at < $2
GROUP BY oi.product_id, oi.product_name
ORDER BY units_sold DESC, revenue_minor DESC
LIMIT 4;

-- name: ListRecentOrdersSummary :many
SELECT id, order_number, user_id, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, idempotency_key, created_at, updated_at
FROM orders
ORDER BY created_at DESC
LIMIT 5;

-- name: GetOverviewAlertCounts :one
SELECT
    (SELECT COUNT(*)::INT FROM orders WHERE fulfillment_status = 'unfulfilled') AS unfulfilled_orders_count,
    (
        SELECT COUNT(*)::INT
        FROM (
            SELECT p.id
            FROM products p
            LEFT JOIN product_variants pv ON pv.product_id = p.id
            LEFT JOIN inventory_levels il ON il.variant_id = pv.id
            WHERE p.status = 'active'
            GROUP BY p.id
            HAVING COALESCE(SUM(GREATEST(COALESCE(il.on_hand - il.reserved, 0), 0)), 0) < COALESCE((SELECT low_stock_threshold FROM store_settings WHERE id = 1), 10)
        ) low_p
    ) AS low_stock_products_count;
