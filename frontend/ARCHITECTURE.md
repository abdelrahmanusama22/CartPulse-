# Frontend architecture

The frontend follows a **feature-first clean architecture**. Code is split by
*app* (storefront vs. admin), then by *feature module*, then by *layer*.

```
src/
├── main.tsx                 entry point
├── app/                     composition root: wires everything together
│   ├── App.tsx
│   ├── providers/           ErrorBoundary, React Query, auth + bag providers
│   └── router/AppRouter.tsx composes client + admin route trees
├── core/                    shared foundation, knows nothing about features
│   ├── network/             axios HttpClient, CSRF store, API error helpers, list types
│   ├── domain/              shared kernel: Product, Order, AuthUser, StorefrontConfig
│   ├── components/          ErrorBoundary
│   └── utils/               formatEGP
└── modules/
    ├── client/              customer storefront
    │   ├── routes.tsx
    │   ├── home/  catalog/  cart/  checkout/  account/  auth/
    │   ├── storeConfig/     public store settings (shipping, COD, ...)
    │   ├── content/         static pages (story, FAQs, legal, ...)
    │   └── layout/          storefront shell (navbar, footer, ...)
    └── admin/               staff dashboard
        ├── routes.tsx
        ├── dashboard/  products/  orders/  inventory/  customers/
        ├── discounts/  settings/  auth/
        ├── ledger/          tamper-evident order ledger verification
        └── layout/          admin shell + command palette
```

## Inside a feature module

```
catalog/
├── domain/                  pure TypeScript, no React, no axios
│   ├── entities.ts          types / models
│   ├── CatalogRepository.ts contract (interface)
│   └── productPresentation.ts  business rules (pure functions)
├── data/
│   └── CatalogRepositoryImpl.ts  implements the contract over HTTP
├── presentation/
│   ├── hooks/               React Query hooks (caching, loading state)
│   ├── pages/               route screens
│   └── components/          UI pieces
├── di.ts                    dependency injection: Impl(apiClient) → interface
└── index.ts                 the module's public API
```

Request flow: `Page → hook (React Query) → Repository interface → RepositoryImpl → apiClient → Go API`.

## Dependency rules

1. **`app` → `modules` → `core`.** Never the other way round. `core` never imports a module.
2. **Inside a module: `presentation` → `domain` ← `data`.** `domain` imports nothing from `data` or `presentation`.
3. **Presentation never calls HTTP directly.** It gets repositories from `di.ts`, typed as the domain interface,
   so an implementation can be swapped (mock, localStorage, another API) without touching UI.
4. **Cross-module imports go through the module's `index.ts`** (`@/modules/client/cart`), never deep paths.
5. Layers are only created when they have content: `home`, `content` and `layout` are presentation-only.

## Adding a feature

1. `domain/entities.ts` + `domain/XRepository.ts` (interface)
2. `data/XRepositoryImpl.ts` taking `HttpClient` in its constructor
3. `di.ts`: `export const xRepository: XRepository = new XRepositoryImpl(apiClient)`
4. `presentation/hooks`, `pages`, `components`
5. Export what others need from `index.ts`; register pages in `modules/<app>/routes.tsx`
