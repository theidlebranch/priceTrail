# Receipts page

Routes, parsers, the review lock, and `publishPriceVersion()` stay unchanged. Words stay in [GLOSSARY.md](../../../GLOSSARY.md).

## Goal

[`/receipts`](../../../src/app/receipts/page.tsx) lists every published **Price change** across tracked **Model**s, newest first. Each row names the **Lab** and **Model**, the same day line and component moves as the model Change Log, proof (`Archived snapshot` or `No archived snapshot.`), and a link to the **Official pricing page**. Starting prices and never-changed models are not rows.

## Read

`listReceipts()` in `src/server/db/repositories/receipts.ts` is select-only. It does not select `raw_content`, `parsed_data`, or `grounding_result`.

It loads every global **Offering** with non-retracted **Price version** rows, **Price component** rows, `price_version_evidence` → **Observation** `archive_url` / `archive_status`, **Lab** / **Model** names and slugs, and official `sources.url` values from **Observation item** rows (same rule as `findModelDetail()`). Two evidence rows for one version throw. Two distinct official URLs throw.

## View

`toReceiptRows()` in `src/app/receipts/receipt-rows.ts` groups by **Offering**, runs `toPriceChanges()`, and attaches proof with the same Wayback rules as the model page. It sorts by the version `first_seen_at` for that change, newest first. It does not open a database or call `new Date()`.

## UI

`ReceiptsList` uses Vercel-dashboard styling scoped to receipts components only (no `globals.css` token changes). Geist Sans and Geist Mono, bordered panel, row hover, green/red direction text. Page width matches `/models`.

Empty: `No price changes are published.`

## Tests

- `receipt-rows.test.ts` unit tests
- `receipts-list.test.tsx` component tests
- `receipts.test.ts` Neon test, rolled back, skipped without `DATABASE_URL`