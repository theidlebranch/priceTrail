# Group 2 — Loading

This one changes what people see while a page is waiting. It does not change who is allowed in, and it does not change queries.

## Guest bar on refresh

A signed-in **Account** refreshes and briefly sees the guest bar (Sign in, Create account). That is wrong.

Cause: [`PageShell`](../../src/components/page-shell.tsx) puts the header in `Suspense`. [`SiteHeaderFallback`](../../src/components/site-header.tsx) is always `GuestHeaderBar`. The cookie is not ready yet, so the fallback pretends nobody is signed in.

The waiting header must not be the guest bar when this browser is signed in. A guest still waits with the guest shape. A signed-in **Account** waits with the rail shape (or a quiet bar the same height as the rail’s phone bar). Do not flash the other one.

The review lock in `src/proxy.ts` stays as it is. Do not read the allowlist in the fallback.

## Skeletons that match the page

Most pages fall back to a sentence such as “Loading models…” or “Loading alerts…”. Those look bad.

Each page’s `Suspense` fallback should be a still skeleton of that page: the same heading, the same rough blocks (table rows, chips, or a short form). No spinner essay. No layout jump when the real content arrives.

The skeleton follows who is waiting:

- Guest on `/models`: guest header + the models skeleton.
- Signed-in **Account** on `/models`: rail (or its waiting shape) + the same models skeleton.
- `/alerts`, `/review`, and a model page get their own skeletons, not a shared “Loading…” line.

`connection()` and the database reads stay inside the existing loaders. The fallback is markup only. It must not open the database.

Check a refresh while signed out and, if you can, while signed in. If this browser is signed out, say so and cover the signed-in path with the component test.
