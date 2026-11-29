-- name: ListAdminCustomers :many
WITH registered_customers AS (
    SELECT
        u.id::TEXT AS customer_key,
        u.full_name,
        LOWER(u.email) AS email,
        u.created_at
    FROM users u
    LEFT JOIN staff_memberships sm ON sm.user_id = u.id
    WHERE sm.user_id IS NULL
),
guest_customers AS (
    SELECT DISTINCT ON (LOWER(o.customer_email))
        'guest:' || LOWER(o.customer_email) AS customer_key,
        o.customer_name AS full_name,
        LOWER(o.customer_email) AS email,
        o.created_at
    FROM orders o
    WHERE NOT EXISTS (
        SELECT 1 FROM users u WHERE LOWER(u.email) = LOWER(o.customer_email)
    )
    ORDER BY LOWER(o.customer_email), o.created_at DESC
),
all_customers AS (
    SELECT * FROM registered_customers
    UNION ALL
    SELECT * FROM guest_customers
),
order_agg AS (
    SELECT
        LOWER(o.customer_email) AS email,
        COUNT(*)::INT AS orders_count,
        COALESCE(SUM(CASE WHEN o.fulfillment_status <> 'cancelled' THEN o.total_minor ELSE 0 END), 0)::BIGINT AS total_spent_minor
    FROM orders o
    GROUP BY LOWER(o.customer_email)
),
latest_addr AS (
    SELECT DISTINCT ON (LOWER(o.customer_email))
        LOWER(o.customer_email) AS email,
        oa.city,
        oa.country
    FROM orders o
    JOIN order_addresses oa ON oa.order_id = o.id
    ORDER BY LOWER(o.customer_email), o.created_at DESC
)
SELECT
    ac.customer_key AS id,
    ac.full_name,
    ac.email,
    COALESCE(la.city, 'Cairo')::TEXT AS city,
    COALESCE(la.country, 'Egypt')::TEXT AS country,
    COALESCE(oa.orders_count, 0)::INT AS orders_count,
    COALESCE(oa.total_spent_minor, 0)::BIGINT AS total_spent_minor,
    ac.created_at
FROM all_customers ac
LEFT JOIN order_agg oa ON oa.email = ac.email
LEFT JOIN latest_addr la ON la.email = ac.email
WHERE ($1::TEXT = ''
    OR ac.full_name ILIKE '%' || $1::TEXT || '%'
    OR ac.email ILIKE '%' || $1::TEXT || '%'
    OR COALESCE(la.city, '') ILIKE '%' || $1::TEXT || '%')
ORDER BY COALESCE(oa.total_spent_minor, 0) DESC, ac.created_at DESC;
