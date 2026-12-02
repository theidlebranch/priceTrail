# One Retirement kind

Absence and Retirement both end with Accept setting `retired_at` and publishing no price. The queue and database stored two kinds; this change uses one **Retirement** kind and explains the proof in `hint`.

## Opens a Retirement

1. **Source says ending** — pricing-page note (`retired` / `deprecated`), official model-list lifecycle, or shutdown date. First good visit that shows it.
2. **Silent removal** — tracked model, slug seen on an earlier good official pricing visit, missing on two later good visits. Unreadable visits do not count. Parser must have listed the slug before (see prior absence sighting spec).

## One row per source and slug

`review_items` unique key is `(source_id, raw_slug, kind)`. With only `untracked_model` and `retirement`, at most one Retirement per source and slug. If a pending Retirement was opened for two misses and a later visit shows a retirement note, update that row’s `hint` to the note instead of inserting another row.

## Accept

All Retirement rows use the same Accept path. If `hint` is `Missing from two good pricing visits.`, the model must already be tracked and the source must be an official pricing page. Otherwise Accept may create the model already Retired.

## UI

`/review` has three tabs for model review items: Price changes, Untracked models, Retirements. The Retirements list shows each row’s `hint` under the model name.

## Alerts

Visit alerts treat silent removals as `retirement` events (same sentence as note-based retirements).

## Migration

Convert `absence` rows to `retirement`, keeping `hint`. Abort if any `(source_id, raw_slug)` has both an `absence` and a `retirement` row. Drop `absence` from `review_item_kind`.