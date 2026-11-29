# Group 3 — Alerts

`/alerts` is a heading and two stacked forms. It reads as a wall of text. Restyle it. Do not change what gets saved.

Files: [`src/app/alerts/page.tsx`](../../src/app/alerts/page.tsx), [`src/components/alert-channels.tsx`](../../src/components/alert-channels.tsx).

## Look

Follow the quiet Vercel settings pattern, in this site’s paper-and-ink tokens (hard corners, ink border, tan for the selected tab). Not a new palette.

- One page title: Alerts.
- One short line: a **Follow alert** is sent only after a followed **Model** or **Lab** gets a published price. A **Review item** does not send one. Email is not on this page.
- Two tabs: Slack, Discord. One channel visible at a time. The tab says whether that channel is saved (saved / not saved). It never shows the URL.
- The open tab is a small panel: status, the URL field, Save, and Remove when a URL is already stored.
- A guest still sees a sign-in line and no fields. Same rule as now.

Keep `saveWebhookAction`, the sealed URL, and the “do not print the URL” rule. Tabs are client state only. They do not add a route.

Use **Follow alert**, **Account**, **Lab**, and **Model**. Do not say “user”, “member alert”, or “webhook config” in the UI.

Check guest and, if you can, signed-in Save / Remove. If this browser is signed out, cover Save and Remove with the existing component test and say so.
