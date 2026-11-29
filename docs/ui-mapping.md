# Arena → PriceTrail UI mapping

Agreed mapping from the Arena design draft
(`downloads/workspace-01a226fe-f545-7187-8d0c-46e1c16c3e7f`) to the live app.
This file is the redesign brief. It does not change routes, data, parsers, or
the review lock by itself.

The draft’s pixel-archival look (paper, tan, hard corners, offset shadows)
**overrides** the aesthetic defaults in
[`.agents/skills/frontend-design/SKILL.md`](../.agents/skills/frontend-design/SKILL.md).
UI copy must still use the words in [GLOSSARY.md](../GLOSSARY.md).

## Purpose and non-goals

**Purpose:** Record how draft tokens, components, and pages map onto the
current UI so a later implementation can restyle or replace without guessing.

**Non-goals for this document (and for work that only follows this file):**

- Do not change app code under `src/` as part of writing this mapping.
- Do not add, remove, or rename routes.
- Do not change parsers, publish rules, or the review lock in `src/proxy.ts`.
- Do not ship fake live pipeline demos (run-a-check, ticker) as real product UI.

## Design tokens

Apply site-wide: public, member, and review. Remap draft values into the app’s
existing CSS variable names in [`src/app/globals.css`](../src/app/globals.css)
so Tailwind `@theme` keeps working. Keep the theme storage key
`price-trail-theme` (not the draft’s `pt-theme`).

### Color map (light)

| Draft token | Hex (light) | App variable (target) |
|-------------|-------------|------------------------|
| `--paper` | `#f6f4ee` | `--background` |
| `--card` | `#fffdf7` | `--card`, `--popover` |
| `--ink` | `#191a20` | `--foreground`, `--card-foreground` |
| `--ink-2` / `--ink-3` | `#43474f` / `#6b7078` | `--muted-foreground`, `--tertiary-foreground` |
| `--line` | `#191a20` | `--border`, `--input` (2px ink borders in components) |
| `--tan` | `#d99554` | `--primary`, `--ring`, `--primary-fill` (primary buttons) |
| `--tan-d` | `#8a4f22` | deeper tan for hover / emphasis where needed |
| `--mint` | `#157a52` | `--status-ok` (and chart “announced” marks) |
| `--red` | `#c0392b` | `--destructive`, `--status-error` |
| `--amber` | `#b4720a` | `--status-warning` |
| `--blue` | `#4f78c4` | `--status-info`, focus outline |
| `--violet` | `#6a5ac7` | optional accent (e.g. backfilled tint) |
| `--panel` / `--panel-2` | `#e9e5d8` / `#f0ede2` | `--secondary`, `--muted`, `--accent` |
| Tints (`--tint-ok`, etc.) | see draft `:root` | status chip / row backgrounds |

Dark: use the draft `html.dark` palette (paper `#16150f`, card `#1e1c14`, ink
`#ece7d8`, line `#5b5340`, brighter mint/blue/red, shadow on `#000`). Map those
into the same app variable names under `.dark`.

### Typography

| Role | Draft | App today | Mapping |
|------|-------|-----------|---------|
| Body | system-ui stack (`--sans`), 16px | Geist Sans, 14px | Prefer draft stacks and sizing when restyling |
| Headings | Iowan Old Style / Palatino / Georgia (`--serif`) | Geist Sans | Add serif for `h1`–`h4` |
| Data / UI chrome | ui-monospace / JetBrains Mono (`--mono`) | Geist Mono | Keep mono for prices, tables, kickers |

### Radius, shadow, surface

| Token | Draft | App today | Mapping |
|-------|-------|-----------|---------|
| Radius | `0` (hard corners) | `--radius: 6px` (4–8px utilities) | Set radius tokens to `0` |
| Shadow | `4px 4px 0` ink / `2px 2px 0` sm | almost none | Add `--shadow` / `--shadow-sm` as real tokens |
| Page surface | paper + 28px graph-paper grid (`--paper-2`) | flat white / black | Graph paper on the page background site-wide |
| Max width | `.wrap` ~1180px, gutter 22px | `max-w-7xl`, `px-4`… | Restyle toward draft gutter; keep shell structure |

### Dark mode

- Mechanism stays class-based (`.dark` on `html`) with
  [`src/components/theme.ts`](../src/components/theme.ts).
- Storage key stays `price-trail-theme`.
- Values follow the draft dark remap, not the current pure black / teal set.

## Components

Actions: **keep** (unchanged role), **restyle** (same component, draft look),
**replace** (swap for a draft pattern), **new**, or **out of scope** /
**reference-only**.

| Draft | Closest current | Action | Notes |
|-------|-----------------|--------|-------|
| Topbar / brand | `SiteHeader`, `PageShell` | restyle | Keep guest links, signed-in rail, reviewer tabs, search, theme. Draft three-link topbar is visual reference only. |
| Sub topbar / crumb | header on inner pages | restyle | No route change. |
| Footer + brand mark | `SiteFooter` | restyle | Trailsniff mark allowed in footer. |
| Trailsniff (beagle) | — | new | **Scoped:** header mark, favicon, and footer only. No hero dog, no “pet the dog,” no gallery demo for now. |
| Theme toggle | `ThemeToggle` | restyle | Keep light / dark / system behavior. |
| Buttons | `ui/button` | restyle | Primary fill = tan; ink / go / no variants from draft. Hard border + press offset. |
| Badges / pills / chips | status chips, lab chips | restyle | Glossary words on labels (see Gaps). |
| Cards | `ui/card`, bordered panels | restyle | 2px ink, offset shadow, no radius. |
| Tables | `ui/table`, list tables | restyle | Ledger look: mono, panel header row, hover row. |
| Inputs / search | `ui/input`, model search | restyle | |
| Lab chips + search | `model-list` filters | restyle | Client filter stays. |
| Snap card | `landing-page/price-preview-card` | replace | New **SnapCard** pattern (faux bar + KV + foot). Static or demo content OK; not a live visit runner. |
| Step chart + bracket KV | `price-history-chart`, model bracket copy | restyle | Deepen if price-version / evidence rows already exist. |
| Price cards / dimension + tier tabs | `tiered-prices` | restyle | First context tier remains the default selection. |
| Review decision chrome | `review-detail`, `review-decision-form` | restyle | Tokens + primitives only; lock and actions unchanged. |
| Source health / signals boards | `source-health/*`, `signals-board` | restyle | No Arena layout invention. |
| `#components` gallery (pipeline, schema, codebox, feed, claims, defers, review mirror) | — | reference-only | Informs restyles elsewhere. Do **not** add a component inventory section to `/`. |
| Hero ticker | — | out of scope | |
| “Run a check now” demo | — | out of scope | |
| Pet-the-dog / hero dog motion | — | out of scope | Trailsniff only in header / favicon / footer. |
| Public fetch_log table | review source history | out of scope | Visits stay on review source health. |
| Identity meta grid / prev–next pager / public review mirror | — | out of scope | On the model page for now. |

## Pages

Public pages first. Draft HTML → live route.

### Public

| Draft | Route | Action | Notes |
|-------|-------|--------|-------|
| `index.html` | `/` | replace | Section stack becomes draft **hero + principles + evidence/chart demo**. Drop current problem / receipts / how-it-works / review / feed / CTA stack as the landing composition. No `#components` section. No ticker or run-check. Keep signed-in redirect to `/following`. |
| `catalog.html` | `/models` | restyle | Draft ledger look (search, lab chips, bordered table). Title stays **Tracked models** (not “The catalogue”). **Show** open prices (input / output / cache) like the draft; if multiple context tiers exist, use the **first** tier (same default as the model page). Implementation will need open-price data on the list query. |
| `model.html` | `/models/[labSlug]/[modelSlug]` | restyle | Restyle prices, tier tabs, chart, change log, review callout, evidence links. Optional deepen only when the draft shows it **and** the DB already has the rows (e.g. richer evidence / price-version table). Not fetch_log, not public review mirror, not identity meta, not prev/next. |

### Member / auth (no draft page)

| Route | Action | Notes |
|-------|--------|-------|
| `/labs` | restyle | Tokens + shared primitives. |
| `/receipts` | restyle | Still a placeholder until Receipts ship; look only. |
| `/following` | restyle | |
| `/alerts` | restyle | |
| `/sign-in` | restyle | |
| `/account` | restyle | Placeholder; look only. |
| `/contributions` | restyle | |

### Review (no draft page; lock unchanged)

| Route | Action | Notes |
|-------|--------|-------|
| `/review` | restyle | Queue list; tokens + primitives. |
| `/review/sign-in` | restyle | |
| `/review/items/[id]` | restyle | Confirm / Reject behavior unchanged. |
| `/review/candidates/[id]` | restyle | |
| `/review/sources`, `/review/sources/[id]` | restyle | |
| `/review/signals`, `/review/signals/[id]` | restyle | |
| `/review/requests` | restyle | |
| `/review/reports` | restyle | Placeholder. |
| `/review/accounts` | restyle | |

## Gaps

### Behavior or data the draft implies that we are not mapping into public UI

- Live ingestion demo (“run a check now”) and scrolling ticker.
- Public `fetch_log` on the model record.
- Public read-only review-queue mirror on the model record.
- Identity meta grid and prev/next model pager.
- Trailsniff anywhere except header mark, favicon, and footer.
- Landing `#components` gallery as a production section.

### Implementation follow-ups (intent only here)

- `/models` list needs open **Price version** amounts for the first context tier.
- SnapCard may later bind to a real **Observation** / Wayback link; until then static or curated demo content is fine.
- Chart / change-log presentation may deepen using existing price-version and evidence rows.

### Glossary rewrites (draft look, glossary words)

| Draft wording | Use instead |
|---------------|-------------|
| provider (for the company) | **Lab** |
| snapshot (for saved page evidence) | **Observation** |
| candidate / flagged card (for queue work) | **Review item**, or the specific kind (**Price change**, **Untracked model**, …) |
| aggregator (for a third-party price list) | **Witness** |
| deprecated | **Retired** |
| catalogue (as page title) | **Tracked models** |

“Card” as a layout word (SnapCard, price card) is fine. Do not call a **Review item** a card in UI copy.

### Out of scope for work that only implements this mapping’s chrome

- Route changes
- Parser or publish-path changes
- Review lock / allowlist changes
