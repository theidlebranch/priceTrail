# UI group 2 — Loading

Brief: [docs/ui-next/02-loading.md](../../ui-next/02-loading.md). This changes what people see while a page waits. It does not change who is allowed in, and it does not change queries.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md). Routes, data fetching, and the review lock in `src/proxy.ts` stay as they are.

## Guest bar on refresh

A signed-in **Account** refreshes and briefly sees the guest bar (Sign in, Create account). That is wrong.

Cause: `PageShell` puts the header in `Suspense`. `SiteHeaderFallback` is always the guest bar. The cookie is not ready yet, so the fallback pretends nobody is signed in.

### Approach

A short script in the root layout (same idea as the theme script) looks for the Auth.js session cookie (`authjs.session-token` or `__Secure-authjs.session-token`) and marks `<html>` before paint when that cookie is present.

`SiteHeaderFallback` draws both shapes. CSS shows only the matching one:

1. **Guest shape** — today’s guest bar. No link marked current.
2. **Signed-in waiting shape** — quiet chrome: phone-height top bar (`h-14`) with the mark and PriceTrail, menu closed, plus a desktop rail spacer with class `signed-rail` (~`w-60`) so `.shell:has(.signed-rail)` still pads the page. No nav links, no Review badge, no account menu.

The fallback does not decrypt the cookie, does not read the allowlist, and does not open the database. When `SiteHeaderSlot` finishes, it replaces this fallback as today.

## Page skeletons

Every route that still shows a “Loading…” sentence gets a still skeleton instead. Markup only. No `connection()`, no database, no spinner essay.

Shared building blocks: muted bars (`bg-secondary`) sized like real rows, chips, and inputs.

| Page | Skeleton shape |
|------|----------------|
| `/models` | Existing heading (no count) + chip row + search-sized bar + ~6 table rows |
| `/labs` | Existing heading + list blocks |
| `/following` | Heading + Labs/Models tab bars + a few row blocks |
| `/alerts` | “Alerts” heading + short blurb bars + two short form blocks |
| `/contributions` | Heading + a few **Request** row blocks |
| Model detail | Breadcrumb bar + title bar + two price cards + chart-height block + short list |
| `/review` | Existing heading + search + chips + bordered list rows |
| Review item / **Untracked model** | Two-column hint: left source/table blocks, right status/form blocks (stack on narrow) |
| Sources / Signals / Requests / Accounts / Reports lists | Heading + summary bars where those pages have them + table/list rows |
| Source / **Witness** history detail | Heading + stat cards + history table rows |
| Sign-in pages | Heading + two button-sized blocks |

Real headings that already exist on the page stay. Counts and names that are still unknown stay unlabeled bars.

## Files

- Root layout: session-cookie init script beside the theme script.
- `site-header.tsx` / CSS: dual waiting chrome tied to the session mark.
- Small shared skeleton helper under `src/components/`.
- Each page’s local loading fallback swapped to a page-shaped skeleton.
- Tests: guest fallback stays guest-shaped; with the session mark, waiting chrome is the signed-in shape (no Sign in / Create account); models and at least one review skeleton render without “Loading…”.

## Checks

- Component tests for the header fallback and skeletons.
- Browser: refresh while signed out. If this browser is signed out, say so and cover the signed-in path with the component test.
- After code changes: `npx fallow dead-code --format json` (or `npx fallow audit` on a branch).
- `pnpm check` before calling the work done.

## Out of scope

- Route changes
- Query or data-fetching changes
- Review lock or allowlist changes
- Arena page restyles (group 3+)
