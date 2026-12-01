# Witness Untracked model eligibility

Builds on [2026-12-01-review-inbox-and-signal-log-design.md](./2026-12-01-review-inbox-and-signal-log-design.md). No schema change. Nothing new publishes a price.

## When a Witness name is an Untracked model

A **Witness** never publishes a price. A card is still an **Untracked model** only when a reviewer could add a real **Model** the lab also lists.

A pending Witness **Untracked model** stays in **Review** only when both are true:

1. That **Lab** does not already have this slug as a **Model** slug or a **Witness** **Alias** (`witness_slug`).
2. That lab’s latest successful official model list (`platform_api` read, `witness_reads.seen_slugs`) includes the slug. If that lab has no successful list yet, this check waits so a missing API key does not hide every name.

Examples: `gpt-5-pro` stays eligible when the OpenAI list includes it and the catalog does not. `gpt-6.2-astra-pro` is not on the OpenAI list, so it is not an **Untracked model**.

## On each Witness read

`compareLiteLLMWitness` does not propose a new card when the list check fails. It also plans settlement for pending cards on that witness source:

- Already in the catalog: `approved`, `resolved_model_id` set, `reviewed_by` `system:already-tracked`.
- Not on the official model list when a list exists: `rejected`, `reviewed_by` `system:not-on-model-list`.

Neither settlement creates a **Model** or calls `publishPriceVersion()`.

## Inbox and Approve

The `/review` list and signal untracked counts apply the same two rules to Witness rows, so stale cards disappear without waiting for the next read.

`approveWitnessModel` refuses when a list exists and the slug is missing from it.

Official pricing page and official model list **Untracked model** rows are unchanged.