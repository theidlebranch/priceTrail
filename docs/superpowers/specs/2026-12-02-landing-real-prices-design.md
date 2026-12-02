# Landing page real prices

Build-plan step 47. Routes, parsers, and the review lock stay. This does not call `publishPriceVersion()`.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md).

## Goal

The home page hero and the receipts section stop showing `Example Provider · example-model-1`. They show one real tracked **Model** from the database. The review section stays a labeled illustration. The sentence “All prices shown on this page are examples.” goes away.

## Which model

One **Model** everywhere on those two sections:

1. Among **Offering**s that have a price change (two or more non-retracted **Price version** periods), pick the **Offering** whose newest change has the greatest `first_seen_at`, then the greater id.
2. If no **Offering** has changed yet, pick the **Open price version** with the greatest `first_seen_at`, then the greater id.
3. If nothing is published, show “No prices are published yet.” No fake dollars.

The spotlight **Price version** is that newest change in case 1, or the open version in case 2.

## Read

`findLandingPrice()` in `src/server/db/repositories/landing-price.ts` is select-only. It does not select `raw_content`, `parsed_data`, or `grounding_result`.

It reuses `findModelDetail()` for the chosen lab and model slugs. It adds:

- Official source URL and `sources.last_checked_at`
- For the spotlight version, opening snapshot `fetched_at`, `archive_url`, and `raw_content_hash` through `price_version_evidence`
- Two evidence rows for one version throw

## View

`toLandingPriceView()` in `src/app/landing/landing-price-view.ts` does not open a database or call `new Date()`. The page passes `asOf`.

- Headline tiles: short-tier input, output, and cache read when present. Amounts stay decimal strings with a `$` prefix.
- Price timing uses the same history helpers as the model page (`toPriceHistories`, `toPriceChanges`).
- Last checked uses `relativeTime()` when `last_checked_at` is set.
- Receipts chart: `PriceHistoryChart` on the input series for the short tier. No hand-drawn SVG.
- Change caption uses the previous version’s `last_seen_at` and the spotlight version’s `first_seen_at`. No invented check window.
- `no_change_yet`: one flat line plus a sentence.
- Model title links to `/models/<lab slug>/<model slug>`.

## UI files

- `price-preview-card.tsx` takes the view props.
- `receipts-section.tsx` takes the view props.
- `review-section.tsx` gets an illustration label.
- `final-cta-section.tsx` drops the examples line.
- `page.tsx` loads inside `Suspense` with `connection()` before `createDb()`.

## Tests

- View unit tests: real change, no change yet, missing archive, missing hash, empty catalog.
- Neon test for `findLandingPrice()`, rolled back, skipped when `DATABASE_URL` is missing.
- Update `page-shell.test.tsx` for the removed examples sentence.

## Docs

Same branch: mark step 46 skipped, step 47 `_Done:_`, replace old steps 50–51 with email step 50, update ADR and `PROGRESS.md` per the implementation plan.