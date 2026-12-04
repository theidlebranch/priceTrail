# Signed-in chrome on refresh

Brief: keep the left rail on refresh for a signed-in **Account**. This is chrome only. It does not change who may sign in, and it does not call `publishPriceVersion()`.

## Problem

`PageShell` puts the header in `Suspense`. While the Auth.js session is read, `SiteHeaderFallback` draws both the guest bar and the quiet signed-in rail. CSS shows one shape when `<html data-session>` is set.

The before-paint script tried to set that mark by reading `authjs.session-token` from `document.cookie`. Auth.js stores that cookie as **httpOnly**, so the script never sees it. A refresh therefore always shows the guest bar until the real header replaces the fallback.

## Approach

Add a second cookie, `price-trail-signed-in=1`, that JavaScript may read. It carries no name, email, or session bytes. It only tells the waiting header which shape to show.

`src/proxy.ts` runs on page requests and sees the httpOnly session cookie on the `Cookie` header. On each response:

| Session cookie | Paint cookie | Action |
|----------------|--------------|--------|
| present | missing | Set `price-trail-signed-in=1` (`httpOnly: false`, `SameSite=Lax`, `Path=/`, `Secure` on https) |
| absent | present | Clear the paint cookie (signed-out refresh must not flash the rail) |
| other | other | Leave cookies alone |

The browser applies `Set-Cookie` before body scripts run, so the same refresh can set `data-session` before paint.

Faking the paint cookie only shows the quiet rail until `SiteHeaderSlot` finishes. `/review` stays locked in the proxy. This is not an access check.

## Shared rules

Cookie name, session detection on the `Cookie` header, and set/clear/keep live in `src/core/auth/signed-in-paint-cookie.ts`. The proxy and `sessionInitScript` in `src/components/session-mark.ts` share that logic.

The dual fallback markup and CSS in `globals.css` stay unchanged.

## Proxy matcher

Sign-in lands on `/following` and sign-out on `/`. Those paths must pass through the proxy for paint sync. Widen the matcher to ordinary app pages. Skip `_next`, static images, and favicon/mark assets. Paint sync uses cookie names only; it does not call `auth()` or open the database.

Existing proxy duties (home redirect, model 404, review lock) stay as they are. Paint stamping wraps every proxy response.

## Tests

- Core: session header → set; paint only → clear; neither → none; session + paint → none.
- `sessionInitScript` embeds `price-trail-signed-in`.
- `SiteHeaderFallback` still hides Sign in when `data-session` is set.

## Checks

`pnpm check`, `npx fallow dead-code --format json` on touched files, update `PROGRESS.md`.