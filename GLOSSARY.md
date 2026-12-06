# PriceTrail

PriceTrail is an open, source-backed history of AI model API prices. Every published number must trace back to evidence.

## Language

### Pricing data

**Lab**:
A company that releases models. A **Lab** is not a sales channel, and it is not a source page.
_Avoid_: Provider, vendor

**Model**:
One model identity from one **Lab**. A **Model** can have more than one **Alias** and more than one **Offering**.
_Avoid_: SKU, listing

**Alias**:
A different name that still points to the same **Model**.
_Avoid_: Variant, sibling model

**Offering**:
One way a **Model** is sold. One model sold through two channels is two offerings and one model.
_Avoid_: Provider, endpoint

**Price version**:
One published price period for one **Offering**.
_Avoid_: Price point, record row

**Price history**:
The ordered set of published, non-retracted **Price version** periods for one **Offering**.
_Avoid_: Timeline row set, audit chain

**Open price version**:
The current **Price version** for an **Offering**. It is not retracted.
_Avoid_: Live row, active record

**Closed price version**:
An earlier **Price version** that is no longer current.
_Avoid_: Stale row, old snapshot

**Price component**:
One amount line inside a **Price version**, such as input, output, or cache pricing.
_Avoid_: Column, field

**Announced**:
Price timing where a source names the start day.
_Avoid_: Effective in system, inferred start

**Observed**:
Price timing where we first see the new amount and only know it changed on or before that day.
_Avoid_: Exact change day, announced

**Retracted price version**:
A published **Price version** later marked wrong and replaced. This is not a normal price change, and it is left out of public history.
_Avoid_: Edited row, overwritten price

### People and alerts

**Account**:
A person who has signed in to PriceTrail.
_Avoid_: User, member, person

**Reviewer**:
An **Account** that can decide **Review item** outcomes.
_Avoid_: Admin, moderator, reviewer account

**Follow**:
One saved link from an **Account** to one **Model** or one **Lab**.
_Avoid_: Following, watch, subscription, bookmark

**Site alert**:
The shared alert sent for site-wide events.
_Avoid_: Global alert, reviewer alert, member alert

**Follow alert**:
A personal alert sent to an **Account** because that account has a matching **Follow**.
_Avoid_: Personal alert, member alert, user alert

**Alert line**:
One sentence in an alert message.
_Avoid_: Alert message, notice, sentence

**Request**:
Something an **Account** asks PriceTrail to consider, such as a lab suggestion.
_Avoid_: Suggestion, proposal, contribution

**Price report**:
A claim from an **Account** that one published **Price version** is wrong. Accepting it records the reviewer and does not change the price. It is not a **Review item**.
_Avoid_: Wrong price ticket, price bug, correction request

### Review

**Review item**:
A decision waiting for a reviewer. An **Untracked model**, a **Retirement**, a **Price change**, and an **Unreadable amount** are review items.
_Avoid_: Card, candidate, candidate row, flagged row

**Untracked model**:
A **Review item** for a model this catalog does not track yet. The model may have existed at the lab for a long time. A source note that the model is ending is a **Retirement** instead.
_Avoid_: New name, new model

**Retirement**:
A **Review item** for a model that may have ended. It opens when a source says the model is ending (pricing-page note, lifecycle, or shutdown date), or when a tracked model was on the official pricing page on an earlier good visit and is missing on two later good visits. A visit that could not be read does not count toward the two misses. The review page shows a **hint** sentence that says which case opened the item. The model may or may not be in the catalog yet. Accepting it makes the model **Retired** and publishes no price. Published prices that were already published stay.
_Avoid_: Deprecation, retirement hint, gone, absence, Absence

**Retired**:
A model a reviewer has accepted as ended through a **Retirement**. It may never have been current in this catalog. Published prices stay.
_Avoid_: Deprecated, deprecation

**Price change**:
A **Review item** for an official amount on a tracked model that we have not published. The public page keeps the last published price. The same amount never becomes a price change.
_Avoid_: Possible change, flagged row, card

### Signals and evidence

**Witness**:
A third-party price list we compare against as a hint. A **Witness** never publishes a price in this catalog.
_Avoid_: Aggregator, signal source, third-party list, external list

**Missing**:
A tracked model a **Witness** named on its previous readable list and did not name on this one. A silent removal from the official pricing page is a **Retirement**, not Missing.
_Avoid_: Witness gap, gap, gone, absence

**Not linked**:
A tracked model a **Witness** did not name on this readable list and did not name on the previous readable list. This term does not mean lifetime history.
_Avoid_: Never named, unmatched, untracked, unseen

**Observation**:
A saved official page record created when a readable visit differs from the previous saved page. An **Observation** is evidence content, not the visit itself.
_Avoid_: Snapshot, visit, fetch, page copy

**Visit**:
One check of an official pricing page, whether or not it saves anything.
_Avoid_: Observation, snapshot

**Fetch outcome**:
The result label for one official-page visit: `changed`, `unchanged`, `parser_suspect`, or `fetch_error`. This is distinct from witness read outcomes.
_Avoid_: Status, visit status, check result, witness outcome

**Unreadable amount**:
A **Review item** for a saved official page where an expected amount cannot be read as a number. This is not the same thing as a fetch or parser failure.
_Avoid_: Parser failure, suspect parse, broken fetch, no price

