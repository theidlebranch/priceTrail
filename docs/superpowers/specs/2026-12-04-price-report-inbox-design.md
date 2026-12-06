# Price report inbox

A signed-in **Account** can say the open **Price version** on a model page looks wrong. `/review/reports` lists those claims. Accept and Decline need a note. Accept does not retract a price and does not call `publishPriceVersion()`.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md). This is not a **Review item**.

## Who files

A guest sees a sign-in link and no field. A signed-in account files from `/models/<lab slug>/<model slug>` when that page has an open price. The control sits on the price-link row and opens a dialog. The dialog’s components, source link, and details are stored as one claim note. There is no suggested amount. The reviewer reads the note and looks up the right amounts. The dialog rules are in [2026-12-04-price-report-dialog-design.md](2026-12-04-price-report-dialog-design.md). A blank note writes nothing. An account may file at most five **Price report** rows per hour.

The stored row is refused when that id is missing, retracted, not the open version (`last_seen_at` still blank), not a global offering, or not the model those slugs name. A second pending row for the same version is refused. After Accept or Decline, a new claim on that same open version is allowed.

## Review

`/review/reports` stays behind the review lock. It lists pending rows: lab, model, the version day line, the reporter, the claim note, and the time. Accept and Decline need a note. A blank note writes nothing and puts the typed note back. A second decision throws and leaves the row as it was.

Accept sets `accepted`. Decline sets `declined`. Neither inserts a **Price version**, sets `retracted_at`, or calls `publishPriceVersion()`.

## Account list

`/contributions` lists that account's **Price report** rows next to lab **Request** rows. Each row shows the lab, the model, the status, and the reviewer note when one exists.

## Quiet

Filing and deciding do not send a site alert or a follow alert.

## Out of this slice

Retract and replace on Accept. Reporting a closed period from the change log. Request a new source.
