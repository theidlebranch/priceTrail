Change the site-wide alert sentence for an **Absence** review item to use glossary language instead of "Missing models".
Use one shared sentence in `siteAlertLines` for both Slack and Discord so both channels send identical wording.
Target wording: `Absence: <model> is no longer on the <lab> pricing page.`

This change is text-only. It must not change when alerts are sent, which events send alerts, or any price, parser, review, or publish behavior.
Do not change `publishPriceVersion()`.
