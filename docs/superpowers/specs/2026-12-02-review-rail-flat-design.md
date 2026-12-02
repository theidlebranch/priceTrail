# Flat review rail

Brief: flatten reviewer navigation in the signed-in rail and page search. Routes, the review lock in `src/proxy.ts`, and `/review` page data stay the same.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md).

## Problem

A reviewer sees a parent **Review** link, then an indented block (`border-l`, extra left margin) with Queue, Sources, and the other review pages. **Review** and Queue both point at `/review`. **Review** is current on every review URL and shows a badge count. That count needs a database read on every page load via `countFlaggedReviewItems()`. The queue page already loads its own waiting total, so the badge can disagree and adds cost without much benefit.

## Target

For a reviewer, member links and review links share one column:

- Following, Models, Labs, Receipts, Alerts
- a horizontal rule (`border-t border-border`)
- Review queue, Sources, Signals, Requests, Price reports, Accounts (same indent as Following)

No parent **Review** link. No badge. Members see no rule and no review links.

The `/review` link label is **Review queue** in the rail and in Command/Ctrl+K. The URL stays `/review`. The page `<h1>` stays **Review**. Code names such as `ReviewQueue` stay.

**Review queue** is current only on `/review` and `/review/items/...`, not on other `/review/...` paths. Keep `reviewTabIsCurrent` for that href.

The review link group keeps `aria-label="Review"` for screen readers.

## Removed

- `ReviewLink` in `src/components/site-header.tsx`
- `waiting` on `HeaderViewer` reviewer shape in `src/core/auth/header-viewer.ts`
- `readWaitingCount()` and the second `headerViewer` call in `src/server/auth/header-session.ts`
- `countFlaggedReviewItems()` in `src/server/db/repositories/review-queue.ts` and its dedicated test case

`listFlaggedReviewItems()` and the rest of the review queue repository stay.

## Files

- `src/components/site-header.tsx`
- `src/core/auth/header-viewer.ts`
- `src/server/auth/header-session.ts`
- `src/server/db/repositories/review-queue.ts`
- `src/server/db/repositories/review-queue.test.ts`
- `src/components/page-shell.test.tsx`
- `src/core/auth/header-viewer.test.ts`

## Checks

- Reviewer rail: horizontal rule, no **Review** link, no left indent, **Review queue** label
- Sources current on `/review/sources`; Review queue not current there
- Member rail and page search: no Review queue link
- `pnpm check` or at least tests for the files above; `npx fallow dead-code --format json` on the change