# Review sources and signals split

Words stay in [GLOSSARY.md](../../../GLOSSARY.md). No schema change. Nothing new publishes a price.

## Problem

`/review/sources` lists every `sources` row in one table: official pricing pages, official model lists, and witnesses. Their checks live in different tables (`fetch_log` vs `witness_reads`), and only pricing pages feed published prices.

## Routes

| Route | Rows | Detail |
| --- | --- | --- |
| `/review/sources` | `type = official` only | Existing pricing-page history |
| `/review/sources/<id>` | Official only; other types redirect to `/review/signals/<id>` | |
| `/review/signals` | Witnesses + the three official model-list URLs | Tabs `?tab=lists` (default) and `?tab=witnesses`; same status chips as Sources |
| `/review/signals/<id>` | Listed signal sources only | Grouped like source detail: header, stats, strip, findings, read table |

## Signals list UI

Copy the Sources chrome: summary cards, All / Needs attention / Healthy, bordered table. No Wayback or “last change” columns. Columns: name, last 24 reads, last read, short counts from the last good read. Third summary card counts reads that parsed (`witness_reads` outcome `ok`), not “visits that held”.

## Signals detail UI

Breadcrumb back to the tab. Type pill: Model list or Witness. Stat cards depend on type. Strip from `witness_reads`. Findings keep Approve / Reject / Accept. Older reads as a table.

## Tests

Official rows never appear on Signals list views. Witness and model-list rows never appear on Sources. Redirect on non-official `/review/sources/<id>`.