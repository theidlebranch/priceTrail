# UI group 5 — Theme row in Cmd+K

Brief: [docs/ui-next/05-command-palette.md](../../ui-next/05-command-palette.md). This adds one light / dark control inside the page search dialog. It does not change who is allowed in, and it does not change queries.

Words stay in [GLOSSARY.md](../../../GLOSSARY.md). Routes, data fetching, and the review lock in `src/proxy.ts` stay as they are.

## What changes

`PageSearchDialog` lists pages. Typing filters those names. That list stays the same.

Under the list, one action row stays visible even when no page matches. It looks like a page row: icon, then a label, same padding and hover. It is a button, not a link.

The label follows the page that is showing now:

- Dark page: Sun icon and “Switch to light”.
- Light page: Moon icon and “Switch to dark”.

One press stores `light` or `dark` under `price-trail-theme`, sets the `dark` class, and fires `price-trail-theme-change`. That is the same flip as `ThemeToggle`. A missing saved choice still follows the device until that press. There is no “system” control.

The guest bar toggle stays. The account menu toggle stays. A press in the dialog updates any toggle that is already open, because they share that event. Closing the dialog and opening the account menu shows the same appearance.

## Keyboard

Focus still starts in the search field.

Arrow keys and Tab move through the search field, then the page links, then the theme row. Enter in the search field still opens the first matching page. It does not press the theme row. Escape still closes the dialog.

## Files

- `src/components/theme-toggle.tsx`: shared flip and appearance hook. `ThemeToggle` calls the same flip.
- `src/components/site-header.tsx`: the row inside `PageSearchDialog` only.
- Tests in `src/components/theme-toggle.test.tsx` and `src/components/page-shell.test.tsx`.

## Checks

- The helper stores the opposite appearance and notifies other controls.
- The dialog row is present, the page list is unchanged, a filter does not hide the row, and Enter still picks a page.
- After a press, storage and the `dark` class match. Close, open the account menu, and the header control matches. Open the dialog again: focus is in the search field, and the row label matches.

## Out of scope

- Arena page restyles after this group
- Moving or removing the guest-bar or account-menu toggles
- Route, query, or review-lock changes
- A “system” theme option
