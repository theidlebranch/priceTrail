# Price change site alerts

A visit that flags a **Price change** tells the same site channels as an **Untracked model** or a **Retirement**: the Discord webhook, the Slack webhook, and the one site inbox. Follow mail and a personal Discord URL stay on the path that runs after a price is published. This does not call `publishPriceVersion()`.

## When a line is sent

`recordSourceCheck()` returns one model name for each tracked model this visit stored as `needs_review`. The name is `models.name`. A model whose prices for the visit day match the open price is left off that list, including the `system:same-price` stamp. An unchanged fingerprint, a failed download, and an unreadable page return an empty list.

`verifyOfficialSource()` copies that list onto the `changed` result. `eventsFromVisit()` turns each name into a `price_change` event. The schedule visit and the trigger drain already post that event list to Discord, Slack, and the site inbox.

One line per model, in the same message as any other lines from that visit:

`Anthropic: Claude Fable 5.1 has a price change waiting for review.`

The line has no amount and no page address. A blank name is refused when the line is built. A blank name on the visit list is skipped so the other lines can still be sent.

A later visit whose page text is new flags the model again and sends again, because that visit inserts a new review row. Rows that are already waiting are not sent when this ships.

If the Discord body is over 2,000 characters, the existing summary is used. Its label is `Price changes`. Slack uses that same label when its body is too long.

Confirm and Add and publish still send only `price_published`.
