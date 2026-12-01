# Absence requires a prior pricing sighting

Builds on Phase 8 step 41 (gone / **Absence** cards). No schema change. Nothing new publishes a price.

## Problem

**Absence** opens when a tracked model misses two good official pricing visits in a row. The visit list only includes slugs the current pricing parser emits. OpenAI **Standard** tables do not include specialized configuration rows (legal, healthcare, life sciences, cyber). A model added from a **Witness** can be tracked with no price and never appear in those parses. Two good visits then look like two misses and open a false **Absence**.

## Rule

A **Review item** with kind **absence** opens only when all of the following hold:

1. The slug is already in the catalog for that **Lab**.
2. At least one earlier good visit’s parsed slug list included this slug (the model was on the official pricing page we read).
3. Two good visits since the most recent such sighting did not include the slug.
4. A `parser_suspect` or `fetch_error` visit still does not count and does not reset the miss streak.
5. A rejected **Absence** for this source and slug still blocks a second card.

A model the parser has never emitted does not become an **Absence**, even if it is tracked.

## Out of scope

- Parsing OpenAI grouped configuration tables.
- Removing witness-approved models without a reviewer decision (one-off cleanup is manual).

This does not call `publishPriceVersion()`.