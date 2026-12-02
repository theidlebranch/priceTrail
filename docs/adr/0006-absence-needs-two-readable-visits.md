# An Absence needs two visits that could be read

**Status (2026-12):** **Absence** is not a review-item kind anymore. The two-visit rule in the code applies to a **Retirement** opened by a silent pricing-page removal. The current decision is [0012-one-retirement-kind.md](./0012-one-retirement-kind.md). This ADR title is kept for history.

The two-visit rule now applies to a `Retirement` opened by a silent pricing-page removal; see [0012-one-retirement-kind.md](./0012-one-retirement-kind.md).

An `Absence` `Review item` opens only after two official-page `Visit` results that could be read and both missed the tracked model. We reject one-visit or unreadable-visit absence detection because it reduces delay, but it raises false alarms from temporary page issues.
