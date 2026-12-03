# Email alerts alongside Slack and Discord

A **Account** that follows a **Model** or a **Lab** can already hear about a new published price through personal Slack and Discord webhooks (step 45) and site-wide reviewer webhooks (step 42).

The next channel is email, on the same two paths as those webhooks. Sentences stay `siteAlertLines()`.

1. **Site inbox** — one address in the environment. Same events as the site Slack and Discord webhooks after a filed visit or a published price.
2. **Follow email** — after Confirm or Add and publish writes a new price, mail goes to each follower at the address stored on `accounts`. Following the model and the lab does not send twice.

A missing address skips that send. A failed send is logged and does not undo the visit, the price, or the follow.

The numbered checklist step is step 50 in [docs/build-plan.md](../build-plan.md). There is no on-site notification bubble in this plan.

Status: `postSiteEmail()` and `postFollowEmails()` send through Resend. A missing address skips the send. A failed send is logged and does not undo the visit, the price, or the other channels.
