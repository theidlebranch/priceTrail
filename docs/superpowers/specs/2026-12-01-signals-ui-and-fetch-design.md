# Signals list and detail polish

Builds on [2026-12-01-review-sources-signals-split-design.md](./2026-12-01-review-sources-signals-split-design.md). No schema change. Nothing publishes a price.

## List (`/review/signals`)

- Model lists / Witnesses tabs sit directly under the page intro, above summary cards.
- The server loads only the open tab’s job URLs (three model lists or two witnesses), not all five jobs and not `listSourceHealth()` for every source type.
- One repository read returns source rows, the newest 24 `witness_reads` per source (capped in SQL), and per-source counts for the table column.
- Tab switch stays a full navigation (`?tab=witnesses`).

## Detail (`/review/signals/<id>`)

- Header, pills, attention, stat cards, and “Last 24 reads” strip are unchanged.
- Remove the repeated `SignalsBoard` prose (second title, description, count sentence, empty finding sections).
- Between strip and history, show finding lists only when that list has rows. Approve / Reject / Accept stay.
- Replace “Older reads” flat table with a **History** section like pricing pages: grouped rows (outcome, note, agree count, not-compared count), expandable groups, 50 reads per page, “Older reads” pagination link.
- Detail loader loads full finding rows only (no extra work solely for the removed count sentence). Stat card numbers may still use aggregate counts.

## Tests

Tab nav before cards. Empty sections hidden. Grouping collapses two identical reads. Approve still on a pending untracked model.