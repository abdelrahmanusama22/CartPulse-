<div align="center">

# VAYRO<span style="color:#3B4FE4">.</span>

**A High-Performance, Secure, Modular Monolith E-Commerce Platform**

*Graduation Project 2026 — Computer Science & Engineering*

[![Go](https://img.shields.io/badge/Go-1.25.0-00ADD8?style=for-the-badge&logo=go&logoColor=white)](https://go.dev/)
[![Gin](https://img.shields.io/badge/Gin-v1.12.0-008ECF?style=for-the-badge&logo=go&logoColor=white)](https://gin-gonic.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![sqlc](https://img.shields.io/badge/sqlc-v2_Type--Safe_SQL-141414?style=for-the-badge)](https://sqlc.dev/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=141414)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[Architecture](#system-architecture--project-structure) · [Local Setup](#local-setup--running-the-project) · [Testing & Live Tamper Demo](#testing-concurrency--live-tamper-detection-demo) · [API Reference](docs/api-reference.md) · [Project Poster (PDF)](docs/VAYRO-Infographic.pdf)

</div>

---

## Overview

**VAYRO** is a full-stack editorial fashion e-commerce platform engineered as a production-grade **Go Modular Monolith** paired with a **React 19 + TypeScript** Storefront and Staff Admin Portal. Rather than hiding transactional complexity behind an ORM or unnecessary microservices, VAYRO uses explicit **PostgreSQL 17** transactions, compile-time type-safe **sqlc** queries over `pgx/v5`, cryptographic order integrity proofs, and strict cookie/CSRF/RBAC isolation to deliver strong consistency, auditability, and sub-millisecond read/write ergonomics.

---

## Key Engineering Pillars & Features

### 1. Atomic Inventory Protection (Zero Overselling)
- Concurrent checkouts touching overlapping SKUs acquire row locks in deterministic UUID order (`SELECT ... FROM inventory_levels WHERE variant_id = ANY($1) ORDER BY variant_id FOR UPDATE`) inside a single ACID PostgreSQL transaction.
- Eliminates deadlocks and race conditions even when multiple buyers race for the final unit in stock (verified by `TestConcurrentLastUnitCheckout`).

### 2. Private Tamper-Evident Order Ledger (Hash-Chained Blockchain)
- Every order sealed at checkout appends an immutable block to `order_ledger_blocks` (`000013_create_order_ledger`), chaining `prev_hash -> order_hash -> block_hash`.
- **Canonical Order Hashing**: Deterministic SHA-256 fingerprint over immutable order identity, financial totals (`subtotal_minor`, `shipping_minor`, `discount_minor`, `total_minor`), sorted line items, and shipping address—allowing legitimate post-purchase status updates (`processing -> shipped -> delivered`) without invalidating the block.
- **Server-Side HMAC-SHA256 Signing**: Every block is signed with `LEDGER_SIGNING_SECRET` (kept outside PostgreSQL) so even a rogue DBA modifying a row and recomputing SHA-256 hashes cannot forge a valid chain.
- **Fork-Free Linear Chaining**: Uses a transaction-scoped `pg_advisory_xact_lock` so concurrent checkouts serialize strictly at the ledger tip (`block_index = 1, 2, 3...`) with zero gaps or forks.
- **Live Admin Verification**: Staff can inspect cryptographic proofs and trigger `Verify Order` or full `Verify Chain` audits directly inside `/admin/orders`.

### 3. Idempotent Checkouts
- `POST /api/v1/storefront/checkouts` enforces client-provided `Idempotency-Key` headers backed by `checkout_idempotency_keys`, safely replaying the original order response (`200 OK`) on network retries without creating duplicate orders or double-deducting inventory.

### 4. Double-Entry Inventory Ledger
- Every stock adjustment, checkout sale, and cancellation restock writes an append-only row into `inventory_movements` (`000006_create_inventory_movements`) recording reason, actor, reference order, and signed quantity delta for full auditability.

### 5. Zero-Trust Auth & Security
- **Hybrid Authentication**: Local password hashing with **Argon2id** (`golang.org/x/crypto`) alongside **Google OAuth 2.0 Authorization Code flow** (`Continue with Google`) with single-use `HttpOnly` state cookie validation and safe passwordless account guards (`USE_GOOGLE_LOGIN`).
- **Audience-Isolated Cookies**: Strict separation between `vayro_customer_session`, `vayro_staff_session`, and `vayro_guest_cart` (`HttpOnly`, `SameSite=Lax`, SHA-256 hashed session tokens stored in PostgreSQL).
- **CSRF & Staff RBAC**: Constant-time `X-CSRF-Token` verification on mutating endpoints and granular permission-based Staff RBAC (`owner`, `manager`, `support`, `fulfillment`).

### 6. Cart Persistence & Eager Guest-to-Customer Merge
- Enforces partial unique indexes on active customer carts (`idx_carts_active_user`) and active guest carts (`idx_carts_active_guest_token`, migration `000014_cart_merge_lifecycle`), minting fresh cryptographic guest tokens after checkout so converted/merged carts never collide.
- **Eager Atomic Merge**: Logging in (local or Google OAuth) or registering atomically merges guest cart items into the customer's active cart inside a transaction, combines shared variant quantities with stock clamping, marks the guest cart `'merged'`, and expires `vayro_guest_cart`.
- **Safe Logout Persistence**: Logging out revokes the session and clears browser cookies without deleting the customer's persisted DB cart, so saved items return intact on the next sign-in.

### 7. Editorial Storefront & Live Admin Portal
- **Storefront (`/`, `/shop`, `/products/:slug`, `/cart`, `/checkout`, `/account`)**:
  - Minimalist editorial design system (`#F5F3EE` bone, `#E8E5DE` sand, `#141414` ink, `#3B4FE4` cobalt accent) with zero dead links and dedicated editorial pages (`/our-story`, `/shipping-returns`, `/size-guide`, `/contact`, `/faqs`, `/privacy-policy`, `/terms-of-service`).
  - `/account` hub with **Orders** (live line-item breakdown), **Saved pieces** (wishlist), and **Saved address** (auto-prefills checkout).
  - Checkout supporting **Cash on Delivery (COD)** & **Sandbox Card UX**, live promo codes (`WELCOME10`, `THEWEEKENDEDIT`, `VAYRO10`), and global React `ErrorBoundary`.
- **Admin Portal (`/admin`)**:
  - Live revenue/order KPIs & analytics charts, **`⌘K` / `Ctrl+K` Command Palette**, live **Notification Bell** (unfulfilled orders & low-stock alerts), CSV exports, Catalog/Variant/Inventory management, Discounts, Customer directory, Order Ledger proofs, and live **Store Settings** sync (shipping rates, free-shipping threshold, COD toggle).

---

## System Architecture & Project Structure

```mermaid
flowchart LR
    subgraph Client["React 19 + Vite 6 + Tailwind v4 Frontend"]
        SF["Editorial Storefront<br/>/, /shop, /cart, /checkout, /account"]
        AD["Staff Admin Portal<br/>/admin, ⌘K Palette, Ledger Verify"]
    end

    subgraph Backend["Go 1.25 Modular Monolith"]
        API["HTTP API Binary (cmd/api)<br/>Gin v1.12 · Auth · CSRF · RBAC<br/>Catalog · Cart · Checkout · Ledger<br/>Inventory · Orders · Discounts · Reporting"]
        WRK["Background Worker (cmd/worker)<br/>Periodic Maintenance Loop<br/>Expired Sessions & Stale Guest Carts"]
        MIG["Migration Runner (cmd/migrate)<br/>14 SQL Migrations + Idempotent Seed"]
    end

    subgraph External["Data & Identity Providers"]
        PG[("PostgreSQL 17<br/>pgx/v5 + sqlc v2<br/>Row Locks · Advisory Locks<br/>order_ledger_blocks")]
        GOA["Google OAuth 2.0<br/>Authorization Code Flow"]
    end

    SF -- "HTTPS/JSON + Cookies + X-CSRF-Token" --> API
    AD -- "HTTPS/JSON + Staff Cookie + X-CSRF-Token" --> API
    API -- "ACID Transactions & sqlc" --> PG
    API -- "Token Exchange & UserInfo" --> GOA
    WRK -- "Cleanup Queries" --> PG
    MIG -- "Schema Up + Seed" --> PG
```

### Repository Layout

```text
.
├── cmd/
│   ├── api/                 # Primary HTTP API server binary
│   ├── worker/              # Background maintenance worker (expired sessions & stale guest carts)
│   └── migrate/             # Go SQL migration & idempotent seed runner (golang-migrate compatible)
├── internal/
│   ├── app/                 # Composition root, router wiring, graceful shutdown, worker loop
│   ├── cart/                # Guest & customer cart lifecycle, eager atomic merge, regression tests
│   ├── catalog/             # Storefront & admin products, categories, variants, media
│   ├── checkout/            # Idempotent atomic checkout, FOR UPDATE locking, ledger sealing
│   ├── content/             # Editorial content domain placeholder
│   ├── customers/           # Admin customer directory & order summaries
│   ├── dbgen/               # Generated sqlc v2 type-safe Go queries (pgx/v5)
│   ├── discounts/           # Promo code validation, usage caps & atomic redemption
│   ├── identity/            # Argon2id local auth, Google OAuth 2.0, CSRF, Optional/Require RBAC
│   ├── inventory/           # Stock levels, double-entry inventory_movements audit log
│   ├── ledger/              # Tamper-evident order_ledger_blocks (SHA-256 + HMAC-SHA256 + advisory lock)
│   ├── orders/              # Customer account orders & admin fulfillment/status transitions
│   ├── payments/            # Payment domain scaffolding
│   ├── platform/            # Config loader, pgxpool helper, slog logger, Gin HTTP transport helpers
│   ├── reporting/           # Admin KPI metrics, period deltas, notifications, CSV exports
│   └── store/               # Live store settings (shipping rates, thresholds, COD toggle)
├── db/
│   ├── migrations/          # 14 sequential up/down migration pairs (000001..000014)
│   ├── queries/             # Hand-authored SQL files compiled by sqlc
│   └── seed.sql             # 100% idempotent dev & graduation demo seed
├── frontend/
│   └── src/
│       ├── api/             # Typed Axios + TanStack Query hooks (client, auth, cart, catalog, ledger, etc.)
│       ├── components/      # Editorial layout, BagDrawer, LedgerProofPanel, LedgerChainModal, AdminCommandPalette
│       ├── context/         # AuthContext & BagContext (synchronized across login/OAuth/logout)
│       └── pages/           # Storefront, Account, Editorial, Infographic & 8 Admin Portal pages
├── scripts/
│   └── dev-up.ps1           # One-command Windows dev bootstrap (Docker/local PG + migrate + seed + API)
├── docs/
│   ├── api-reference.md     # Complete REST API contract reference
│   ├── architecture.md      # Modular monolith design notes
│   ├── vayro-infographic.html # Standalone print-ready A3 graduation poster
│   └── VAYRO-Infographic.pdf  # Exported submission-ready A3 infographic PDF
├── compose.yaml             # Docker Compose stack (PostgreSQL 17 + API + Worker)
├── sqlc.yaml                # sqlc v2 codegen configuration
└── .env.example             # Documented environment variable template
```

### Database Schema Highlights (14 Migrations)
| Range | Migrations | Purpose |
| :--- | :--- | :--- |
| `000001` – `000004` | Categories, Collections, Products, Product Variants | Core apparel catalog and SKU hierarchy |
| `000005` – `000007` | Inventory Levels, Inventory Movements, Product Images | Row-lockable stock counts, append-only ledger, gallery media |
| `000008` – `000009` | Identity Tables, Cart / Checkout / Orders | Users, staff memberships, sessions, carts, orders, idempotency keys |
| `000010` – `000011` | Discounts, Store Settings | Promo codes & dynamic storefront/shipping configuration |
| `000012` | `000012_add_google_oauth` | Nullable `password_hash`, `auth_provider`, unique `google_sub`, `avatar_url` |
| `000013` | `000013_create_order_ledger` | Sequential `order_ledger_blocks` with `prev_hash`, `order_hash`, `block_hash`, `hmac_signature` |
| `000014` | `000014_cart_merge_lifecycle` | `'merged'` cart status & partial unique index `idx_carts_active_guest_token` |

---

## Local Setup & Running the Project

### Prerequisites
- **Go `1.25+`**
- **Node.js `20+`** & **npm**
- **PostgreSQL `17`** (local installation) **or Docker Desktop** (uses `postgres:17-bookworm` via `compose.yaml`)

### Environment Variables (`.env.example`)
Copy `.env.example` to `.env` (or let `.\scripts\dev-up.ps1` create it automatically):

| Variable | Default (`.env.example`) | Description |
| :--- | :--- | :--- |
| `APP_ENV` | `development` | Runtime environment (`development`, `test`, `production`) |
| `HTTP_ADDR` | `:8080` | Go API bind address |
| `HTTP_PORT` | `8080` | Published API port |
| `LOG_LEVEL` | `info` | Structured `slog` level (`debug`, `info`, `warn`, `error`) |
| `HTTP_READ_TIMEOUT` / `HTTP_WRITE_TIMEOUT` / `HTTP_IDLE_TIMEOUT` / `SHUTDOWN_TIMEOUT` | `10s` / `15s` / `60s` / `10s` | HTTP server & graceful shutdown timeouts |
| `DATABASE_URL` | `postgres://vayro:vayro_local_only@localhost:5432/vayro?sslmode=disable` | PostgreSQL connection string (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` used by Compose) |
| `LEDGER_SIGNING_SECRET` | `vayro-dev-ledger-secret-change-in-prod` | Server-side HMAC-SHA256 signing key for `order_ledger_blocks` (set a strong random secret in production) |
| `GOOGLE_CLIENT_ID` | *(empty — optional)* | Google Cloud OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | *(empty — optional)* | Google Cloud OAuth 2.0 Client Secret |
| `GOOGLE_REDIRECT_URL` | `http://localhost:8080/api/v1/auth/google/callback` | Backend OAuth callback URL |
| `FRONTEND_URL` | `http://localhost:5173` | Frontend origin for OAuth redirect back to `/account` or `/login` |

> **Google OAuth 2.0 Setup Note**: When enabling **Continue with Google** in Google Cloud Console (*APIs & Services → Credentials → OAuth 2.0 Client ID — Web application*), configure:
> - **Authorized JavaScript origins**: `http://localhost:5173` and `http://localhost:8080`
> - **Authorized redirect URIs**: `http://localhost:8080/api/v1/auth/google/callback`
>
> If `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are left empty, local email/password auth works normally and `/api/v1/auth/google/login` gracefully redirects to `/login?error=google_not_configured`.

---

### Option A: One-Command Windows Bootstrap (Recommended)

**Terminal 1 — Start PostgreSQL, run all 14 migrations + idempotent seed, and launch the Go API:**
```powershell
.\scripts\dev-up.ps1
```
Useful flags:
- `.\scripts\dev-up.ps1 -SkipDocker` — use an already running local PostgreSQL instance instead of Docker Compose
- `.\scripts\dev-up.ps1 -NoSeed` — apply schema migrations without running `db/seed.sql`
- `.\scripts\dev-up.ps1 -NoStart` — prepare and migrate the database without starting the API process

**Terminal 2 — Start the React + Vite frontend:**
```powershell
cd frontend
npm install
npm run dev
```

**Terminal 3 *(optional)* — Start the background maintenance worker:**
```powershell
go run ./cmd/worker
```

### Option B: Manual Startup (macOS / Linux / Windows)
```bash
# 1. Start PostgreSQL 17 via Docker Compose (or use local PostgreSQL)
docker compose up -d postgres

# 2. Export environment variables (copy .env.example -> .env first)
export DATABASE_URL="postgres://vayro:vayro_local_only@localhost:5432/vayro?sslmode=disable"
export LEDGER_SIGNING_SECRET="vayro-dev-ledger-secret-change-in-prod"

# 3. Run all 14 migrations and apply the idempotent demo seed
go run ./cmd/migrate -dir db/migrations -seed db/seed.sql

# 4. Run the Go API server (:8080)
go run ./cmd/api

# 5. (Optional) Run the background cleanup worker in another terminal
go run ./cmd/worker

# 6. Run the React frontend (:5173) in another terminal
cd frontend && npm install && npm run dev
```

---

### Demo Credentials, URLs & Promo Codes

| Surface / Resource | URL or Credential | Notes |
| :--- | :--- | :--- |
| **Editorial Storefront** | `http://localhost:5173` | Home (`/`), Catalog (`/shop`), Account (`/account`) |
| **Staff Admin Portal** | `http://localhost:5173/admin/login` | Press `⌘K` / `Ctrl+K` anywhere in `/admin` for Command Palette |
| **Seeded Owner Account** | `admin@vayro.local` / `Admin123!` | Full `owner` RBAC permissions (local development seed only) |
| **Graduation Infographic** | `http://localhost:5173/infographic` | Live interactive view of the A3 graduation poster |
| **API Health Readiness** | `http://localhost:8080/health/ready` | Verifies live PostgreSQL pool connectivity |
| **Active Promo Codes** | `WELCOME10` (10% off, min EGP 500)<br/>`THEWEEKENDEDIT` (15% off, min EGP 1,500)<br/>`VAYRO10` (10% off, no minimum) | Seeded in `db/seed.sql` (`FIRSTORDER` is seeded as `paused` to demo validation errors) |

---

## Testing, Concurrency & Live Tamper-Detection Demo

### Run Full Backend & Frontend Verification
```bash
# Full Go backend test suite (all packages, no test cache)
go test -count=1 -v ./...

# Static analysis & binary compilation check
go vet ./...
go build ./...

# Frontend TypeScript check + production Vite bundle
cd frontend && npm run build
```

### Targeted Showcase Tests (Defense Demonstrations)
```bash
# 1. Concurrency: multiple shoppers racing for the last 1 unit in stock (exactly 1 succeeds, zero negative stock)
go test -count=1 -v ./internal/checkout -run TestConcurrentLastUnitCheckout

# 2. Tamper-Evident Order Ledger: detects direct DB row mutation & rogue DBA SHA-256 rehashing
go test -count=1 -v ./internal/ledger -run "TestOrderLedgerDetectsOrderTampering|TestOrderLedgerDetectsRogueDBARehashing"

# 3. Cart Lifecycle: logout/login persistence & eager guest merge on local login + Google OAuth
go test -count=1 -v ./internal/cart -run "TestCartPersistenceAcrossLogoutAndLogin|TestGuestCartMergeOnLoginAndGoogleOAuth|TestAddToCartAfterPreviousOrderCheckout"
```

### Live Order Ledger Tamper-Detection Demo (4 Steps)
Demonstrate cryptographic tamper detection live against PostgreSQL during the defense:

1. **Place a real order** on the Storefront (`http://localhost:5173`), then open **`/admin/orders`**, click the new order (e.g., `VY-2049`), and click **Verify Order** — observe the green **`VERIFIED`** cryptographic proof (`Block #`, `prev_hash`, `order_hash`, `block_hash`, `HMAC-SHA256`).
2. **Simulate a malicious database edit** via `psql` (note the original `total_minor` first):
   ```sql
   SELECT order_number, total_minor FROM orders WHERE order_number = 'VY-2049';
   UPDATE orders SET total_minor = 100 WHERE order_number = 'VY-2049';
   ```
3. **Re-verify in `/admin/orders`**: Click **Verify Order** (or **Verify Chain** in the page header) — VAYRO recomputes the canonical SHA-256 hash against the sealed ledger block and immediately raises a red **`TAMPERING DETECTED`** alert showing the exact hash mismatch.
4. **Restore the original order total** and re-click **Verify Order** to confirm the status returns to **`VERIFIED`**:
   ```sql
   UPDATE orders SET total_minor = <ORIGINAL_TOTAL_MINOR> WHERE order_number = 'VY-2049';
   ```

---

## Documentation & Project Artifacts

| Document | Description |
| :--- | :--- |
| [docs/api-reference.md](docs/api-reference.md) | Complete REST API contract (Storefront, Auth/OAuth, Cart, Checkout, Admin & Order Ledger endpoints) |
| [docs/architecture.md](docs/architecture.md) | Modular monolith boundaries, transaction patterns, and design principles |
| [docs/vayro-infographic.html](docs/vayro-infographic.html) | Standalone editorial A3 Graduation Project Infographic Poster |
| [docs/VAYRO-Infographic.pdf](docs/VAYRO-Infographic.pdf) | Print-ready, single-page A3 PDF export of the Graduation Project Poster |

---

## Team Credits

**Graduation Project 2026 — Computer Science & Engineering**

| | Team Members | |
| :--- | :--- | :--- |
| **Abdelrahman Usama Abdelrahman Mohamed** | **Ahmed Ossama Ahmed Khalil** | **Ali Ahmed Mohamed Elmorshedy** |
| **Huda Gaber Saad Hidar** | **Mahmoud Abdelnaser Mahmoud Ahmed** | **Waheed Ashraf Waheed Dabash** |
