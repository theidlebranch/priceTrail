# Price report dialog

A signed-in **Account** files a **Price report** from the model page. The form is a dialog, not a box above the prices. The stored row is still one claim note on the open **Price version**. Accept and Decline do not change.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md). This is not a **Review item**. The inbox rules stay in [2026-12-04-price-report-inbox-design.md](2026-12-04-price-report-inbox-design.md).

## Where it sits

On `/models/<lab slug>/<model slug>`, the open-price line is one row: the version day, the official pricing page, the archived snapshot, and the report control.

On a wide screen the report control sits on the right. On a narrow screen it wraps under the links. The price cards and the Price Components table stay where they are.

A guest sees “Sign in to report a wrong price.” and no dialog. A signed-in account with a pending report for this open version sees “A Price report is already waiting for this price.” and no dialog. Anyone else who is signed in sees a quiet button: a flag icon and “Report a wrong price”. That button is not a filled amber button.

## Dialog

The button opens a dialog. Escape, the overlay, and Cancel close it and put focus back on the button. The dialog keeps keyboard focus inside while it is open.

The title is “Report a wrong price”. The subtitle is the model name and the open version day, for example “Claude Fable 5.2 · version since 2026-11-11”. The day is `sinceDay` when the page has one. Otherwise it is the `YYYY-MM-DD` inside the version day line.

Fields:

- “Which price is wrong?” is a multi-select of the open price’s component labels. A repeated label is shown once. A condition is part of the label when the row has one. “Other / not sure” is always last.
- “Source link” is an optional `http` or `https` URL.
- “Details” is optional, at most 500 characters, with a counter.

There is no suggested amount. One number cannot stand for several prices, and Accept does not change the published price. The reviewer reads the note and looks up the right amounts.

Submit stays disabled until at least one component is selected or Details has non-blank text. It also stays disabled while the report is being sent. The filled amber button is only this Submit button.

A bad link shows a short error under that field. The dialog stays open and the typed values stay. A server refusal does the same. When the refusal is not about one field, the message sits in the footer with “Try again”, and Submit stays available.

A successful file closes the dialog and shows one toast: “Thanks — your report was sent to our review queue.”

## What is stored

No new columns. The action turns the fields into one claim note and `filePriceReport()` stores that note.

Filled lines only, in this order, separated by newlines:

```
Components: Input, Output
Source: https://example.com/pricing
Details: The page says input is $3 and output is $15.
```

A blank claim writes nothing. The server checks the link, the 500-character cap, and the component labels again. A label with a line break, or more than 12 labels, is refused.

`/review/reports` still shows that note. Newlines stay visible. Accept and Decline are unchanged.

## Limit

A signed-in account may file at most five **Price report** rows in the hour before `requestedAt`, decided rows included. The sixth throws and writes nothing. This is counted by account id. Guests still cannot file.

## Out of this slice

Guest filing. A limit by IP. New columns for components or URL. Reporting a closed period. Changing a price on Accept.
