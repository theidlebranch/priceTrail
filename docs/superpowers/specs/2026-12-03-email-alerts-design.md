# Email alerts

Same two paths as Slack and Discord. Sentences stay `siteAlertLines()`. Resend is one HTTPS POST to `https://api.resend.com/emails`. Tests pass a fake `fetch`. This does not call `publishPriceVersion()`.

## Site inbox

`postSiteEmail()` runs where `postSlackAlert()` already runs: a filed visit, the trigger drain, Confirm, and Add and publish. Same events. The same price, a rejection, and accept-retirement stay quiet.

It needs `RESEND_API_KEY`, `SITE_ALERT_FROM`, and `SITE_ALERT_INBOX`. A missing or blank value skips the send. A From or inbox with a line break, or an inbox that is not one plain address, is ignored and is not printed. From may be `alerts@example.com` or `PriceTrail <alerts@example.com>`.

## Follow email

`emailsAfterPublish()` runs beside `deliveriesAfterPublish()`, before the database connection closes. `postFollowEmails()` runs after `postFollowAlerts()`, after the connection closes. Only Confirm and Add and publish. The visit and the trigger drain do not call them.

One mail per account that follows that model or its lab, at `accounts.email`. Following both does not send twice. A blank email skips that account. A person with no Slack or Discord webhook still gets mail. A missing key or From skips every follow mail. The site inbox is not used here.

## Failure

A failed POST is logged with the status. The log does not include the API key, the recipient, the database URL, webhook URLs, or archive keys. The visit, the price, and the other channels stay as they were.

The subject is `PriceTrail`. The body is the existing alert line. `/alerts` does not gain an email switch.
