# VAYRO — Modern E-Commerce Platform

Full-stack single-store commerce platform built with a **Go + Gin + PostgreSQL** Modular Monolith backend and a **React 19 + TypeScript + Vite + Tailwind CSS v4** frontend (Storefront & isolated Staff Admin Portal).

## Architecture Overview

VAYRO follows a **Modular Monolith** architecture with strict domain boundaries, shared PostgreSQL ACID transactions, and dual runtime binaries (`api` + `worker`):

```text
cmd/
  api/                  HTTP API server (Gin, graceful shutdown, health probes)
  worker/               Periodic background worker (expired sessions & stale guest carts cleanup)
  migrate/              Pure-Go pgx SQL migration runner (compatible with schema_migrations)
internal/
  app/                  Dependency wiring, HTTP router composition, and worker lifecycle
  platform/             Config, pgxpool + shared WithTx helper, structured slog, JSON HTTP helpers
  identity/             Argon2id passwords, opaque SHA-256 sessions, CSRF, RBAC middleware
  catalog/              Products, variants, categories, collections, media (Storefront & Admin)
  inventory/            Stock balances, double-entry inventory_movements ledger, low-stock alerts
  cart/                 Guest & authenticated shopping bags with automatic login merge
  checkout/             Atomic server-side pricing, FOR UPDATE stock locking, Idempotency-Key replay
  orders/               Order lifecycle, payment/fulfillment transitions, customer history, CSV export
  discounts/            DB-backed promo codes (percentage/fixed, min-order, max-uses, pause/resume)
  customers/            Staff customer directory with lifetime spend & order metrics
  reporting/            Admin overview analytics (KPIs, revenue time series, category breakdown, bestsellers)
  store/                Dynamic singleton store_settings synced live to storefront & checkout
  dbgen/                Typed pgx/v5 sqlc query layer
db/
  migrations/           11 ordered SQL migration pairs (000001..000011)
  queries/              Named SQL queries grouped by domain module
  seed.sql              Idempotent demo seed (4 products, variants, 12 historical orders, discounts, owner)
frontend/
  src/pages/            Storefront (Shop, PDP, Cart, Checkout, Confirmation, Account, Auth)
  src/pages/admin/      Admin Portal (Overview, Products, Orders, Inventory, Customers, Discounts, Settings)
scripts/
  dev-up.ps1            One-command Windows local startup (Postgres + migrations + seed + API)
```

## Tech Stack

- **Backend**: Go (`1.25+`), Gin, PostgreSQL 16, `pgx/v5` (`pgxpool`), `sqlc`-typed queries, `golang.org/x/crypto/argon2`, structured `log/slog`.
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, TanStack Query, Axios, Lucide icons.
- **Infrastructure**: Docker Compose (`postgres`, `api`, `worker`), Vite `/api` dev proxy (`:5173` -> `:8080`).

## Quick Start (Local Development)

### Prerequisites
- Go 1.25+
- Node.js 20+ & npm
- Docker Desktop (for PostgreSQL) or a local PostgreSQL instance

### 1. Start PostgreSQL, Apply Migrations, Seed Demo Data, and Boot API
```powershell
.\scripts\dev-up.ps1
```
This script ensures `.env` exists, starts PostgreSQL via Docker Compose, applies all migrations in `db/migrations/*.up.sql` via `cmd/migrate`, loads the idempotent `db/seed.sql`, and starts `cmd/api` on `http://localhost:8080`.

### 2. Start the Frontend (Storefront & Admin Portal)
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
- **Storefront**: `http://localhost:5173`
- **Admin Portal**: `http://localhost:5173/admin/login`
- **API Health**: `http://localhost:8080/health/ready`

### 3. Run the Background Cleanup Worker (Optional)
In a third terminal:
```powershell
go run ./cmd/worker
```
Configure the cleanup cadence with `WORKER_CLEANUP_INTERVAL` (defaults to `15m`; e.g. `1m` for live demo observation).

## Demo Credentials & Promo Codes

| Resource | Credentials / Code | Notes |
| --- | --- | --- |
| **Admin Portal Owner** | `admin@vayro.local` / `Admin123!` | Full staff permissions (`catalog`, `inventory`, `orders`, `customers`, `discounts`, `reporting`, `settings`) |
| **Promo Codes** | `WELCOME10` | 10% off orders over EGP 500 |
| | `THEWEEKENDEDIT` | 15% off orders over EGP 1,000 |
| | `VAYRO10` | EGP 100 flat discount on orders over EGP 800 |
| | `FIRSTORDER` | 20% off (paused by default; toggleable in `/admin/discounts`) |

## Key Engineering Highlights

1. **Zero-Oversell Atomic Checkout (`FOR UPDATE` Concurrency Control)**
   - Order placement runs inside a single PostgreSQL transaction (`database.WithTx`) that sorts variant IDs deterministically (preventing deadlocks), locks `inventory_items` rows with `SELECT ... FOR UPDATE`, verifies stock availability, deducts `on_hand`, appends `order_deduct` rows to `inventory_movements`, increments discount `used_count`, converts the cart, and records `orders`, `order_items`, `order_addresses`, and `order_events`.
   - Verified by `TestConcurrentLastUnitCheckout` in `internal/checkout/checkout_test.go`, which launches 10 concurrent goroutines racing for the final 1 unit in stock and asserts exactly 1 succeeds (`201 Created`) and 9 fail (`409 INSUFFICIENT_STOCK`) with final stock `0`.

2. **Idempotent Checkout Replay (`Idempotency-Key`)**
   - Every checkout request carries an `Idempotency-Key` header persisted in `idempotency_keys` with a SHA-256 request payload hash. Retries with the same key safely replay the original `201` order response without double-charging or double-deducting inventory; reusing a key with a different payload returns `409 Conflict`.

3. **Strict Session Isolation & CSRF Protection**
   - Passwords are hashed with **Argon2id** (`64 MiB`, `3` iterations, `2` threads).
   - Customer sessions (`vayro_customer_session`) and staff sessions (`vayro_staff_session`) use separate `HttpOnly`, `SameSite=Lax` opaque cookies whose raw tokens are never stored in PostgreSQL (only SHA-256 digests).
   - State-changing requests require a matching `X-CSRF-Token` header, and admin endpoints enforce granular RBAC permissions via `RequireStaff("...")`.

4. **Integer Minor-Unit Accounting & Live Store Settings**
   - All monetary amounts are stored as `BIGINT` minor units (piasters, e.g., `EGP 890` = `89000`) to eliminate floating-point rounding drift.
   - Singleton `store_settings` powers live shipping fees, free-shipping thresholds, low-stock alert thresholds, and Cash on Delivery (COD) availability across the backend (`cart`, `checkout`, `inventory`, `reporting`) and storefront UI (`AnnouncementBar`, `BagDrawer`, `ProductDetailPage`, `CartPage`, `CheckoutPage`).

5. **Resilient Background Worker**
   - `cmd/worker` executes a periodic cleanup loop removing expired rows from `sessions` and abandoned guest `carts` older than 7 days, emitting structured `slog` telemetry and shutting down cleanly on `SIGINT`/`SIGTERM`.

## Verification & Quality Checks

```powershell
# Backend formatting, static analysis, unit/concurrency tests, and binary builds
gofmt -w .
go vet ./...
go test -v ./...
go build ./...

# Frontend TypeScript typecheck & production Vite bundle
cd frontend
npm run build
```
