# VAYRO API Reference

Base URL (local development): `http://localhost:8080` (proxied from Vite at `/api/*` and `/health/*`).

## Conventions

- **Content Type**: `application/json; charset=utf-8`
- **Money Format**: Integer minor units (`BIGINT` piasters). Example: `EGP 890` = `89000`.
- **Sessions & Cookies**:
  - Customer session: `vayro_customer_session` (`HttpOnly`, `SameSite=Lax`, 7-day TTL)
  - Staff session: `vayro_staff_session` (`HttpOnly`, `SameSite=Lax`, 12-hour TTL)
  - Guest bag token: `vayro_guest_cart` (`HttpOnly`, `SameSite=Lax`, 30-day TTL)
- **CSRF Protection**: All mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) on authenticated customer and staff routes require the `X-CSRF-Token` header returned by `/api/v1/auth/me`, `/api/v1/auth/login`, `/api/v1/admin/me`, or `/api/v1/admin/auth/login`.
- **Error Envelope**:
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Please check the highlighted fields.",
      "fields": { "email": "Enter a valid email address." }
    },
    "request_id": "req_01J..."
  }
  ```

---

## 1. Health Probes

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health/live` | Public | Process liveness probe (`200 OK`). |
| `GET` | `/health/ready` | Public | PostgreSQL readiness probe (`200 OK` or `503 Service Unavailable`). |

---

## 2. Authentication (Local & Google OAuth 2.0)

| Method | Path | Auth / CSRF | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Create customer account (Argon2id hash) and set `vayro_customer_session`. |
| `POST` | `/api/v1/auth/login` | Public | Sign in local customer. Returns `400 USE_GOOGLE_LOGIN` for Google-only accounts. |
| `GET` | `/api/v1/auth/google/login` | Public | Sets `vayro_oauth_state` cookie and redirects (`302`) to Google OAuth 2.0 consent. |
| `GET` | `/api/v1/auth/google/callback` | State cookie | Exchanges auth code, links/creates user, sets `vayro_customer_session`, redirects to `${FRONTEND_URL}/account`. |
| `GET` | `/api/v1/auth/me` | Customer | Returns active customer profile and `csrf_token`. |
| `POST` | `/api/v1/auth/logout` | Customer + CSRF | Revokes active customer session and clears cookie (`204 No Content`). |
| `POST` | `/api/v1/admin/auth/login` | Public | Sign in staff user (`staff_memberships.is_active = true`) and set `vayro_staff_session`. |
| `GET` | `/api/v1/admin/me` | Staff | Returns active staff profile, role, permissions, and `csrf_token`. |
| `POST` | `/api/v1/admin/auth/logout` | Staff + CSRF | Revokes staff session (`204 No Content`). |

**Sample `POST /api/v1/auth/login` request / response:**
```json
// Request
{ "email": "nour@example.com", "password": "Password123!" }

// 200 OK
{
  "user": {
    "id": "uuid",
    "email": "nour@example.com",
    "full_name": "Nour Ahmed",
    "status": "active",
    "auth_provider": "local",
    "created_at": "2026-10-01T10:00:00Z"
  },
  "csrf_token": "base64url-token"
}
```

---

## 3. Storefront (Public & Guest/Customer Cart)

| Method | Path | Auth / Headers | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/storefront/config` | Public | Live store name, contact email, currency, shipping rate, free-shipping threshold, and `cod_enabled`. |
| `GET` | `/api/v1/storefront/products` | Public | List active products with studio images, primary SKU, and total stock. |
| `GET` | `/api/v1/storefront/products/:slug` | Public | Product detail with active variants (`sku`, `color`, `size`, `available_stock`) and gallery images. |
| `GET` | `/api/v1/storefront/cart` | Guest or Customer | Fetch active bag (automatically merges guest cart into customer cart upon login). |
| `POST` | `/api/v1/storefront/cart/items` | Guest or Customer | Add variant to bag (`{ "variant_id": "uuid", "quantity": 1 }`). |
| `PATCH` | `/api/v1/storefront/cart/items/:item_id` | Guest or Customer | Update item quantity (`{ "quantity": 2 }`; `0` removes item). |
| `DELETE` | `/api/v1/storefront/cart/items/:item_id` | Guest or Customer | Remove line item from bag. |
| `POST` | `/api/v1/storefront/discounts/validate` | Public | Validate promo code against subtotal (`{ "code": "WELCOME10", "subtotal_minor": 189000 }`). |
| `POST` | `/api/v1/storefront/checkouts` | Guest or Customer + `Idempotency-Key` | Atomic order placement (`FOR UPDATE` stock locking, ledger deduction, discount `used_count` increment, cart conversion). |
| `GET` | `/api/v1/storefront/orders/:order_number` | Public | Order confirmation receipt by order number (e.g. `VY-2048`). |

**Sample `POST /api/v1/storefront/checkouts` request (`Idempotency-Key: <uuid>`):**
```json
{
  "email": "nour@example.com",
  "first_name": "Nour",
  "last_name": "Ahmed",
  "address_line1": "24 Sample Street, Maadi",
  "address_line2": "Apt 12",
  "city": "Cairo",
  "postal_code": "11728",
  "country": "Egypt",
  "phone": "01000000000",
  "payment_method": "cod",
  "discount_code": "WELCOME10"
}
```
Responses: `201 Created` (order receipt), `409 INSUFFICIENT_STOCK`, `409 IDEMPOTENCY_CONFLICT`, `400 COD_DISABLED`, `422 VALIDATION_ERROR`.

---

## 4. Customer Account

| Method | Path | Auth / CSRF | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/account/orders` | Customer | Authenticated customer's order history with line items, shipping addresses, and status events. |

---

## 5. Admin Portal (Staff RBAC + CSRF on Mutations)

All `/api/v1/admin/*` endpoints require a valid `vayro_staff_session` cookie, the listed RBAC permission (or `owner` role), and `X-CSRF-Token` on `POST`/`PATCH`/`DELETE`.

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/admin/analytics/overview?days=30` | `analytics.read` | KPIs (with period deltas), daily revenue series, sales by category, bestsellers, recent orders, and alert counts. |
| `GET` | `/api/v1/admin/categories` | `catalog.read` | List product categories. |
| `GET` | `/api/v1/admin/collections` | `catalog.read` | List product collections. |
| `GET` | `/api/v1/admin/products` | `catalog.read` | Filterable/searchable/paginated admin product table (`status`, `search`, `sort`, `page`, `limit`). |
| `POST` | `/api/v1/admin/products` | `catalog.write` | Create product, variants, initial inventory levels, and primary media transactionally. |
| `PATCH` | `/api/v1/admin/products/:id` | `catalog.write` | Update product details, pricing, status, variants, stock, or media. |
| `DELETE` | `/api/v1/admin/products/:id` | `catalog.write` | Soft-archive a product (`status = 'archived'`). |
| `GET` | `/api/v1/admin/inventory` | `catalog.read` | List all variant inventory balances with live `low_stock_threshold` from `store_settings`. |
| `PATCH` | `/api/v1/admin/inventory/:variant_id` | `catalog.write` | Adjust stock (`delta` or `set_on_hand`) and append a double-entry row to `inventory_movements`. |
| `GET` | `/api/v1/admin/orders` | `orders.read` | Filterable/searchable/paginated admin orders with status tab counts. |
| `GET` | `/api/v1/admin/orders/:id` | `orders.read` | Full order detail with items, delivery address, and audit event timeline. |
| `GET` | `/api/v1/admin/orders/:id/verify` | `orders.read` | Cryptographically verify a single order against its SHA-256 ledger block, predecessor hash link, and server HMAC-SHA256 signature. |
| `GET` | `/api/v1/admin/ledger/verify` | `orders.read` | Audit the entire `order_ledger_blocks` chain from Block #1 (`GENESIS`) to head, returning integrity status and any tampered blocks. |
| `PATCH` | `/api/v1/admin/orders/:id/status` | `orders.write` | Update `fulfillment_status` / `payment_status` and append an audit row to `order_events`. |
| `GET` | `/api/v1/admin/customers?search=` | `customers.read` | Customer directory with order counts and lifetime spend. |
| `GET` | `/api/v1/admin/discounts` | `discounts.read` | List all promo codes and usage counts. |
| `POST` | `/api/v1/admin/discounts` | `discounts.write` | Create a new percentage or fixed-amount discount code. |
| `PATCH` | `/api/v1/admin/discounts/:id/status` | `discounts.write` | Toggle discount status between `active` and `paused`. |
| `GET` | `/api/v1/admin/settings` | `settings.read` | Retrieve singleton `store_settings`. |
| `PATCH` | `/api/v1/admin/settings` | `settings.write` | Update store details, shipping fees, free-shipping threshold, low-stock threshold, COD & notification toggles. |

**Sample `GET /api/v1/admin/orders/:id/verify` response:**
```json
{
  "verified": true,
  "status": "VERIFIED",
  "reason": "Order payload, SHA-256 hash chain, and HMAC-SHA256 signature match.",
  "block_index": 12,
  "order_id": "uuid",
  "order_number": "VY-2048",
  "recorded_at": "2026-10-16T14:22:00.000000Z",
  "order_hash": "64-char-sha256-hex",
  "expected_order_hash": "64-char-sha256-hex",
  "previous_hash": "64-char-prev-block-hash-or-GENESIS",
  "block_hash": "64-char-block-sha256-hex",
  "hmac_valid": true,
  "chain_link_valid": true
}
```
Possible `status` values: `VERIFIED`, `ORDER_DATA_TAMPERED`, `BLOCK_HASH_MISMATCH`, `HMAC_SIGNATURE_INVALID`, `CHAIN_LINK_BROKEN`, `UNRECORDED`.

**Sample `GET /api/v1/admin/ledger/verify` response:**
```json
{
  "valid": true,
  "total_blocks": 12,
  "verified_blocks": 12,
  "tampered_blocks": [],
  "blocks": [
    {
      "block_index": 1,
      "order_id": "uuid",
      "order_number": "VY-2037",
      "recorded_at": "2026-09-20T10:15:00.000000Z",
      "previous_hash": "GENESIS",
      "block_hash": "64-char-block-sha256-hex",
      "verified": true,
      "status": "VERIFIED"
    }
  ]
}
```
