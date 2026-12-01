# Review inbox and signal log

Builds on [2026-12-01-signals-ui-and-fetch-design.md](./2026-12-01-signals-ui-and-fetch-design.md). No schema change. Nothing new publishes a price except the existing official Add and publish path.

## Review (`/review`)

One inbox for every **Review item** that can change the public catalog.

- **Price changes** stay on `observation_items`.
- **Untracked models**, **Retirements**, and **Absences** stay on `review_items` from any allowed source: official pricing page, official model list (`platform_api`), or **Witness** (`witness`).

The list query no longer keeps only `sources.type = official`. Witness and model-list rows appear on the same tabs as official rows. Each row shows its source URL.

The detail URL stays `/review/candidates/<id>`. The form follows the source:

- Official pricing page, **Untracked model**: Add and publish (unchanged).
- Witness or model list, **Untracked model**: Approve / Reject (`approveNewName`). No price table.
- **Retirement** or **Absence**: Accept / Reject (unchanged).

The heading count is every waiting item across all tabs, not only **Price changes**.

## Signals (`/review/signals` and `/review/signals/<id>`)

These pages are the log of signal jobs. They keep header, status, stat cards, the 24-read strip, and grouped history.

They do not show Approve, Reject, or Accept. They do not list **Missing**, **Not linked**, or open **Disagreement** rows. A witness with disagreements may show one sentence that an official pricing check was already asked.

Non-zero **Untracked models** or **Retirements** on a stat card link to `/review`.

## Tests

Queue includes a witness **Untracked model**. Signal detail has no decision form. Review header count includes candidates.