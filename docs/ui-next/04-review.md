# Group 4 — Review queue and one Witness page

Look only. Confirm, Reject, Add and publish, and the review lock stay as they are. Use glossary words: **Review item**, **Untracked model**, **Retirement**, **Price change**, **Witness**. Do not say “card” for a **Review item**, and do not say “aggregator”.

## Queue

[`/review`](../../src/app/review/page.tsx) and [`src/components/review-list.tsx`](../../src/components/review-list.tsx) (plus the official-candidate list on the same page).

Same quiet treatment as Alerts: a short title, a count of what is waiting, and tabs or a single segmented control for the kinds already on the page (waiting **Review item**s vs **Untracked model** / **Retirement** rows, if those lists are already separate). Retirements show each row’s hint. Do not invent a new queue. Do not merge two queries.

Rows stay links to the existing detail routes. Search and lab chips, if they already exist, keep their current filter behavior.

## Witness history

[`/review/signals/[id]`](../../src/app/review/signals/[id]/page.tsx) and [`src/components/signal-detail.tsx`](../../src/components/signal-detail.tsx) are dense and hard to scan.

Make one reading order:

1. Which **Witness** this is, and whether the last read worked.
2. The counts already on the page (disagree, new name, missing).
3. The findings list.
4. Older reads, paged the way they are now.

Drop repeated labels. Do not add a public fetch log. Do not add Wayback if the page does not already have it.

This browser is often signed out, so `/review` will redirect to review sign-in. Restyle from the components and tests. Say what you could not open.
