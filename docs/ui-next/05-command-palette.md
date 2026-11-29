# Group 5 — Theme inside Cmd+K

The page search dialog is `PageSearchDialog` in [`src/components/site-header.tsx`](../../src/components/site-header.tsx). Cmd+K or Ctrl+K opens it. It lists pages. Typing filters by name. Esc closes it.

Add a light / dark switch inside that dialog. Use the same behavior as [`src/components/theme-toggle.tsx`](../../src/components/theme-toggle.tsx): one press stores `light` or `dark` under `price-trail-theme` and sets the `dark` class. System (no saved choice) still follows the device until a press.

Do not add a third “system” button unless it is one quiet line. Do not change which pages the dialog lists. Do not move the existing header toggle off the guest bar. The dialog switch is an extra place, not a replacement, until we say otherwise.

The header toggle stays. Both must stay in step after a press (the existing `price-trail-theme-change` event already does this for the header button).

Check: open Cmd+K, switch theme, close, open again, and confirm the header control matches. Keyboard focus still starts in the search field.
