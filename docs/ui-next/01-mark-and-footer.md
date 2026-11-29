# Group 1 — Mark and footer

Look only. Do not change links, sign-in, or the theme storage key `price-trail-theme`.

## Mark

The current mark is the Arena pixel blob in:

- [`public/favicon.svg`](../../public/favicon.svg)
- [`src/app/icon.svg`](../../src/app/icon.svg)
- `TrailsniffMark` in [`src/components/site-header.tsx`](../../src/components/site-header.tsx)
- `FooterMark` in [`src/components/site-footer.tsx`](../../src/components/site-footer.tsx)

It looks bad in the navbar and in the browser tab. Replace it with one simple mark that still reads at 16×16 (the tab) and at 30×30 (the bar). Same drawing in all four places. No animation, no hero dog, no “pet the dog”. Keep hard corners and the paper / tan / ink palette already in [`src/app/globals.css`](../../src/app/globals.css).

## Shorter footer

[`src/components/site-footer.tsx`](../../src/components/site-footer.tsx) is too tall. Keep the links (Receipts, How it works, and Honest by design only on `/`). Cut the height: less padding, one short line instead of the long paragraph. The **Lab** sentence can stay, shorter. Do not say “provider”.

## Footer on a short page

A short page still makes you scroll to see the footer. Cause: in [`src/components/page-shell.tsx`](../../src/components/page-shell.tsx), `main` has `min-h-screen`, and the shell is already `min-h-screen`. That stacks a full screen of main on top of the footer.

The shell should be at least one viewport tall. `main` should grow to fill leftover space. The footer sits at the bottom of that viewport when the page is short. A long page (Tracked models) still scrolls, and the footer stays after the content.

Check a short page (`/receipts` or `/account`) and `/models` in light and dark, desktop and phone.
