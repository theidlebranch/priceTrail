# Code map

This is the shortest map of what each top-level code area is for, based on the current code.

## `src/core`

Purpose: shared domain rules and helpers for pricing, review, alerts, auth checks, and source health.

May import: other `src/core/*` modules and package dependencies.

Must not: import from `src/server` or `src/app`, open database connections, fetch pages, or write **Price version** rows.

## `src/server`

Purpose: database access, pipeline runs, signal reads, archive calls, and review operations.

May import: `src/core/*` and package dependencies.

Must not: import from `src/app` or put UI/page code here.

Rule: only `publishPriceVersion()` in `src/server/db/publish-price-version.ts` writes price rows (`price_versions`, `price_components`, `price_version_evidence`). Other server code may create **Observation** and **Review item** rows, but not published price rows.

## `src/app`

Purpose: routes, pages, server actions, and page-level wiring for the product UI.

May import: `src/server/*`, `src/core/*`, `src/components/*`, and package dependencies.

Must not: write price rows directly. It should call server modules for writes and reads.

## `src/proxy.ts`

Purpose: request-time guards before page shells render (home redirect, review lock, model/review 404 checks).

May import: selected helpers from `src/app`, `src/core`, and `src/server`.

Must not: write price rows or hold business logic that belongs in `src/core` or `src/server`.

`src/components`: shared UI components used by app routes and pages.

`src/lib`: small shared helpers (`utils`) for app/component code.
