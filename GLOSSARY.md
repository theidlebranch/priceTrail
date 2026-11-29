# PriceTrail

PriceTrail is an open, source-backed history of AI model API prices. Every published number must trace back to evidence.

## Language

### Review

**Review item**:
A decision waiting for a reviewer. An **Untracked model**, a **Retirement**, an **Absence**, and a **Price change** are review items, and so is a saved official page with no readable amount.
_Avoid_: Card, candidate, candidate row, flagged row

**Untracked model**:
A **Review item** for a model this catalog does not track yet. The model may have existed at the lab for a long time. A source note that the model is ending is a **Retirement** instead.
_Avoid_: New name, new model

**Retirement**:
A **Review item** opened because a source says a model is ending, by a pricing-page note, a lifecycle, or a shutdown date. The model may or may not be in the catalog yet. Accepting it makes the model **Retired** and publishes no price.
_Avoid_: Deprecation, retirement hint, gone, absence

**Absence**:
A **Review item** for a tracked model missing from the official pricing page on two visits that could be read. A visit that could not be read does not count. Accepting it makes the model **Retired**, and the published price stays.
_Avoid_: Gone, left the pricing page

**Retired**:
A model a reviewer has accepted as ended, through a **Retirement** or an **Absence**. It may never have been current in this catalog. Published prices stay.
_Avoid_: Deprecated, deprecation

**Price change**:
A **Review item** for an official amount on a tracked model that we have not published. The public page keeps the last published price. The same amount never becomes a price change.
_Avoid_: Possible change, flagged row, card

### Signals and evidence

**Witness**:
A third-party price list we compare against as a hint. A **Witness** never publishes a price in this catalog.
_Avoid_: Aggregator, signal source, third-party list, external list

**Missing**:
A tracked model a **Witness** named on its previous readable list and did not name on this one. This is not an **Absence**, which is about the official pricing page.
_Avoid_: Witness gap, gap, gone, absence

**Not linked**:
A tracked model a **Witness** did not name on this readable list and did not name on the previous readable list. This term does not mean lifetime history.
_Avoid_: Never named, unmatched, untracked, unseen

**Observation**:
A saved official page record created when a readable visit differs from the previous saved page. An **Observation** is evidence content, not the visit itself.
_Avoid_: Snapshot, visit, fetch, page copy

**Fetch outcome**:
The result label for one official-page visit: `changed`, `unchanged`, `parser_suspect`, or `fetch_error`. This is distinct from witness read outcomes.
_Avoid_: Status, visit status, check result, witness outcome

**Unreadable amount**:
A **Review item** for a saved official page where an expected amount cannot be read as a number. This is not the same thing as a fetch or parser failure.
_Avoid_: Parser failure, suspect parse, broken fetch, no price
