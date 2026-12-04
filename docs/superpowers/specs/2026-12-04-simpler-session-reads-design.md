# Simpler session reads

Brief: one cached Auth.js read per React render, `connection()` only before Postgres, a shared app database client, and `/review` streams candidate tabs after price changes.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md). The review lock in [src/proxy.ts](../../../src/proxy.ts) stays as it is. This does not call `publishPriceVersion()`.

## Session

Add `readAuthSession()` in `src/server/auth/read-auth-session.ts`. It wraps `auth()` in React `cache()`. Callers check `AUTH_SECRET` first and return early without importing Auth.js when the secret is missing.

`readHeaderViewer()`, `readSignedInAccountId()`, `readReviewSession()`, and `/sign-in` use that helper. Remove duplicate `connection()` calls before cookie reads.

`/sign-in` reads the session only to show provider buttons versus “You are signed in.” It does not parse the reviewer allowlist or schedule `touchAccountActivity()`. The header keeps allowlist and activity bump.

Do not use `use cache: private` for the session.

## Database

Add `getAppDb()` in `src/server/db/app-db.ts`. It reuses one `postgres.js` client (`max: 1`) on `globalThis` for app routes, server actions that serve pages, `touchAccountActivity()`, and `recordSignIn` when invoked from a page render. App loaders do not call `close()` after reads.

`createDb()` and `close()` stay for scripts, API routes, cron, proxy 404 checks, and tests.

Every app loader that opens Postgres still calls `connection()` immediately before `getAppDb()` or the first query.

## Review queue page

Split [src/app/review/page.tsx](../../../src/app/review/page.tsx) into two Suspense loaders on one open database handle per segment:

1. Price changes: `listFlaggedReviewItems()` only.
2. Candidates: `listPendingOfficialCandidates()` (witness slug loop stays inside this query).

`ReviewQueue` accepts optional candidates (undefined while loading). The client shows price changes immediately; tab counts for untracked and retirements update when candidates arrive. Initial tab selection runs again when candidates load if price changes were empty and another tab has rows.

## Tests

Existing tests keep `createDb()`. Component tests that mock `readSignedInAccountId` stay unchanged unless the import path moves.

## Check

`pnpm check` and `npx fallow dead-code --format json`. Open `/models`, `/following`, `/sign-in`, and `/review` in the browser.