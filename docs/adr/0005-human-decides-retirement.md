# Nothing retires itself; a person decides

**Status (2026-12):** **Absence** is not a review-item kind anymore. Every ending is one **Retirement** on `review_items` with a `hint` sentence; see [0012-one-retirement-kind.md](./0012-one-retirement-kind.md). The body below still says `Absence` in places; read that as **Retirement** opened by a silent pricing-page removal.

Superseded in naming only by [0012-one-retirement-kind.md](./0012-one-retirement-kind.md): every ending is one `Retirement` kind; `Absence` is no longer a separate review-item kind.

A model becomes `Retired` only after a reviewer accepts a `Review item` (`Retirement` or `Absence`), and automated visits only open those items. We keep this human gate because auto-retiring from parser signals is faster, but the reversal cost is high when a model is mislabeled as ended.

## Considered options

- Auto-retire after heuristic signals (rejected: less review load, but too risky for public history accuracy).
