Where this disagrees with the code or [docs/code-map.md](code-map.md), the code wins. The short visit picture is also in [README.md](../README.md).

# PriceTrail — Project Brief & Architecture (v3)

How the code works today, in small diagrams: the [`/docs`](../src/app/docs/page.tsx) pages.

An open, source-backed historical pricing database for AI models: how API costs change over time, with evidence for every price.

**Core principle:** Don't track prices. Track pricing _evidence_ and the _periods_ a price was effective for. Every number must trace back to a source. This is non-negotiable, even at MVP scale.

**Second principle:** A price is never written to the database on the strength of our own parser or an LLM extraction alone. It's written when it's either (a) a clean parse of a structured official page that passed sanity checks, (b) an LLM extraction that passed a strict, column-aware grounding check, or (c) a human approved it in the review queue. Aggregator data (LiteLLM, OpenRouter) and feeds (changelogs, commit feeds) are _signals that something may have changed_, never a source of truth we publish directly.

**What the visit does today:** path (a) does not call `publishPriceVersion()` by itself. After a readable parse and a new fingerprint, each tracked offering gets an `observation_items` row. If today's parsed amount matches the **Open price version**, the visit stamps `reviewed_by` `system:same-price` and does not open a new **Price version**. `publishPriceVersion()` refuses that stamp. If the amount differs, the item stays a **Price change** (`review_status` `needs_review`) until a **Reviewer** confirms it. Reject publishes nothing.

**Third principle (new in v3):** Be honest about precision. We usually know a price changed _between two observations_, not at an exact instant. The data model stores what we know (a bracket, plus an announced date when a source gives one) and the UI says so.

> **Note for AI coding agents working on this repo:** the principles above are the actual product. Exactly one function, `publishPriceVersion()`, may insert into `price_versions` / `price_components`, and it refuses any observation item whose `review_status` is not `ok` or `confirmed`. If you're implementing a feature that would let a number reach those tables any other way, stop and flag it. That is the one invariant this project can't compromise on. A CI test enforces it (see "Enforcing the invariant").

---

## The three-tier pipeline

```
Witness reads (LiteLLM, OpenRouter, official model lists)  ──►  review_items / witness_disagreements
Witness disagreement  ──►  fetch_triggers  ──┐
scheduled poll (every ~6h)    ─────────────┤
                                           ▼
                             Tier 2: Visit the official pricing page
                             ├─ hash unchanged → fetch_log unchanged, stop
                             └─ hash changed  → Observation + observation_items
                                                 ├─ Tier 3: archive (Wayback)
                                                 ├─ same price → system:same-price (no publish)
                                                 └─ different → Price change → Reviewer Confirm
```

The schedule and trigger drain never call `publishPriceVersion()`.

---

## How a check is filed

The program is the **Visit**. The tables are where each ending is filed. `vercel.json` starts three schedules about every 6 hours, one **Lab** each: Anthropic at minute 0, OpenAI at minute 10, and Google at minute 20, plus witness and model-list jobs on other minutes. Each official schedule sends POST to `/api/verify/<lab>`. The route checks `CRON_SECRET`, then calls `verifyOfficialSource()`. The route does not call `publishPriceVersion()`.

A visit always writes `fetch_log`. It writes `observations` and `observation_items` only when the download worked, mechanical checks passed, and the fingerprint of `parsed_data` is new. `raw_content` and `parsed_data` are both kept on that **Observation**. Public pages do not load `raw_content`.

```mermaid
flowchart TD
  startNode[Schedule or pending trigger] --> visit[Visit the official pricing page]
  visit --> outcome{Fetch outcome}
  outcome -->|fetch_error or parser_suspect| logOnly[fetch_log only]
  outcome -->|unchanged| logSame[fetch_log unchanged]
  outcome -->|changed| observation[Observation plus one item per tracked Offering]
  observation --> wayback[Ask Wayback]
  observation --> compare{Today amount vs Open price version}
  compare -->|same| samePrice["Stamp system:same-price. No new Price version"]
  compare -->|different| person[Reviewer Confirm or Reject]
  person -->|Confirm a new price| publish[publishPriceVersion]
  person -->|Reject| noWrite[No price write]
```

Tables in the database today are `labs`, `models`, `model_aliases`, `offerings`, `price_versions`, `price_components`, `price_version_evidence`, `sources`, `fetch_log`, `observations`, `observation_items`, `witness_reads`, `witness_disagreements`, `review_items`, `model_signals`, `model_limits`, `fetch_triggers`, `requests`, `price_reports`, `accounts`, `follows`, and `alert_webhooks`. The row picture of the tables that exist is [price-tables.md](price-tables.md).

```mermaid
flowchart TD
  labs --> models
  models --> model_aliases
  models --> offerings
  offerings --> price_versions
  price_versions --> price_components

  sources --> fetch_log
  sources --> observations
  fetch_log -->|"only when changed"| observations
  observations --> observation_items
  offerings --> observation_items
  observation_items -->|"confirmed or ok"| publishPriceVersion
  publishPriceVersion --> price_versions
  publishPriceVersion --> price_version_evidence

  witnesses[LiteLLM OpenRouter model lists] --> review_items
  witnesses --> witness_disagreements
  witnesses --> fetch_triggers
  fetch_triggers --> sources
  review_items -->|"Approve Accept Add and publish"| models
  witness_disagreements --> offerings

  accounts --> follows
  accounts --> alert_webhooks
  models --> model_limits
```

When something looks wrong, start at the table for that step. A failed download or `parser_suspect` is only a `fetch_log` row, and the page text was not kept. A **Price change** is an `observation_items` row with `review_status` `needs_review`. An **Untracked model** or **Retirement** is a `review_items` row. A wrong published number starts at `price_versions`, then the item that was allowed to publish, then the snapshot's `raw_content`.

### Tier 1 — Witness signals (detection only, never writes a price)

Cheap signals that tell Tier 2 _where to look sooner_ or open **Review item** rows. None of them calls `publishPriceVersion()` or writes `price_versions`.

Signal sources in the running app:

- **LiteLLM** `model_prices_and_context_window.json` (witness read on a schedule).
- **OpenRouter** `/models` API.
- **Official model list** sources per **Lab** (`platform_api`): token limits and new slugs, not prices.

Diff logic (today):

- Unrecognized slug on a witness or model list → `review_items` **Untracked model** when rules in code allow it.
- Known **Offering**, witness amount differs from our **Open price version** → `witness_disagreements` **and** one pending `fetch_triggers` row for that **Lab**'s official page (`witness_disagreement`).
- Official pricing visit after a trigger does not publish; it files the same outcomes as a scheduled visit.

Triggers are idempotent: a duplicate trigger causes one extra harmless **Visit**.

### Tier 2 — Verify & detect (the evidence chain; the official page is the real change detector)

Runs on a schedule (every ~6 hours) and when `POST /api/triggers/drain` processes pending `fetch_triggers` rows.

For each active official `sources` row:

1. **Fetch** the page with a hand-wired parser map keyed by URL (PriceTrail user agent, timeout, throw on non-2xx or blank body).
2. **Parse** into `parsed_data` (`{ rows, warnings }`) with the lab's parser in `src/core/pricing/`.
3. **Sanity-check** with `checkParsedPrices()` against tracked model slugs. Zero rows or a missing tracked slug → `fetch_log` `parser_suspect`; the page text is not kept. **A parser break is not a price change.**
4. **Hash** `parsed_data` and compare to the latest **Observation** for this source.
   - **Same hash:** `fetch_log` `unchanged`, bump `sources.last_checked_at`. No new **Observation**, no Wayback call.
   - **Different hash:** one `observations` row, one `observation_items` row per tracked offering (`needs_review` by default), `fetch_log` `changed`, then Tier 3.
5. **After save:** compare each item's parsed amount to the **Open price version** for that offering on the visit day. Same amount → stamp `confirmed` with `reviewed_by` `system:same-price`. Different amount → stay `needs_review` for **Confirm** / **Reject** on `/review`.
6. **Sync cards:** `syncOfficialCandidates()` may add **Untracked model** or **Retirement** rows on `review_items` from the same snapshot. That does not publish a price.

The visit does not call `publishPriceVersion()`.

**Effective dates when a human confirms:** `publishPriceVersion()` fills `last_seen_at` on the prior **Open price version** and opens a new row. `announced_on` stays empty unless a future source supplies a day. Chart copy uses **Observed** wording when `announced_on` is blank.

### Tier 3 — Archive (evidence capture, same visit as Tier 2)

- Runs only when the fingerprint changed.
- Submit the fetched URL to the Wayback Machine's Save Page Now API → store `observations.archive_url` when a permalink returns.
- If capture fails, `archive_status` is `failed`, `raw_content` stays the fallback proof.
- Missing Internet Archive keys throw after the snapshot is stored; the row can stay `pending`.

### The review queue: authenticated UI

A **Reviewer** signs in with Google or GitHub. Only accounts in `REVIEWER_ALLOWLIST` can open `/review`. The decision is [adr/0001-review-login.md](adr/0001-review-login.md).

`/review` lists pending **Review items** from official pricing pages, official model lists, and **Witness** reads:

| Kind | Table | Actions |
| --- | --- | --- |
| **Price change** | `observation_items` | Confirm → `publishPriceVersion()`; Reject → no price |
| **Untracked model** | `review_items` | Add and publish (official price), Approve (witness or list name), Reject |
| **Retirement** | `review_items` | Accept → `retired_at`; Reject |

`/review/signals` is a health and history board for **Witness** jobs and model lists. Counts link back to `/review`; Approve, Reject, and Accept on signal pages are not offered (decisions live in the queue).

`/review/sources` lists official pricing **sources** only. **Witness** sources live under `/review/signals`.

`/labs` lists tracked **Labs**. A signed-in **Account** can file a **Request**. `/review/requests` accepts or declines without inventing a parser. The same account can file a **Price report** from a model page. `/review/reports` accepts or declines that claim and does not call `publishPriceVersion()`.

Every human decision records `reviewed_by`, `reviewed_at`, and a note.

**What the public site shows while something is pending:** the last confirmed price plus a banner such as "A possible change is under review." Never silently show stale data, and never show the unreviewed number.

**Corrections are new rows, not edits.** Set `retracted_at` on the wrong **Price version** and insert a fix whose `replaces_version_id` points at it. Public history skips retracted rows.

---

## Not built yet (documented intent, not current behavior)

These items appear in older design notes or the second principle's paths (a) and (b). They are **not** part of the running visit or review UI today:

- **Cell check** — per-cell match in raw text that would set `review_status` `ok` and auto-publish.
- **Column-aware grounding / LLM extraction** — `grounding_result` on items; the detail view throws if it is set.
- **Playwright** or rendered-page fetch for official pricing (MVP parsers use markdown or static docs; Google uses the markdown pricing URL).
- **Provider changelog / RSS feeds** and **LiteLLM commit Atom feed** as `fetch_triggers` reasons (only `witness_disagreement` is wired).
- **>10x jump** sanity rule against the previous snapshot (`checkParsedPrices()` defers this).
- **Review UI** that highlights raw source text beside extracted values.

When one of these ships, update this section and [README.md](../README.md) together.

---

## Data model (v3)

Column-level examples and diagrams are in [price-tables.md](price-tables.md). Summary:

```sql
labs (id, name, slug)
models (id, lab_id, name, slug, retired_at)   -- unique(lab_id, slug)
model_aliases (id, model_id, alias, kind)
offerings (id, model_id, platform, region)

sources (id, url, type, active, last_checked_at)
  -- type includes official, witness, platform_api

fetch_log (id, source_id, fetched_at, http_status, outcome, observation_id, note)
fetch_triggers (id, source_id, reason, created_at, processed_at)

observations (id, source_id, fetched_at, content_hash, raw_content,
              raw_content_hash, parsed_data, archive_url, archive_status)

observation_items (id, observation_id, offering_id, grounding_result,
                   review_status, reviewed_by, reviewed_at, review_note)
  -- Price change and Unreadable amount Review items live here.
  -- review_status: ok | needs_review | confirmed | rejected
  -- only ok and confirmed may be passed to publishPriceVersion()

price_versions, price_components, price_version_evidence
witness_reads, witness_disagreements, model_signals
review_items (kind: untracked_model | retirement, hint for Retirements)
model_limits (per model, from official model list reads)
requests (lab suggestions)
price_reports (claim that one price version is wrong; accept does not publish)
accounts (google:… or github:… ids)
follows (account_id text, not FK to accounts — see adr/0003)
alert_webhooks (sealed personal Slack/Discord URLs, not FK to accounts)
```

### Enforcing the invariant

- All writes to `price_versions`, `price_components`, and `price_version_evidence` live in `publishPriceVersion()`. It refuses items that are not `ok` or `confirmed`, including `system:same-price` stamped rows when a new price was expected.
- `findForbiddenPriceWrites()` in CI fails if any other production file inserts into those tables. Seed scripts go through the same function.

---

## Stack

- Next.js + TypeScript, Postgres + Drizzle, Zod, Tailwind, Recharts
- Vercel Schedules (`CRON_SECRET` on `/api/verify/<lab>` and trigger drain)
- No Playwright in the MVP pipeline (see Not built)

---

## Scope

**Shipped in the MVP checklist (Phases 1–8 and Phase 9 steps 47–48):**

- Three **Labs**: OpenAI, Anthropic, Google; hand-written pricing parsers; scheduled **Visits** and Wayback on change
- **Witness** reads: LiteLLM, OpenRouter; official model lists; trigger-driven early visits on disagreement
- Human **Review** for **Price change**, **Untracked model**, **Retirement**; same-price auto-stamp without publish
- Public model list and detail with history chart, pending banner, accounts, **Follow**, personal and site Slack/Discord alerts, and email on those same two paths

**Explicitly out of MVP (defer):**

- Regional pricing, extra dimensions beyond what parsers emit, cloud marketplace APIs
- Public REST API, npm package, cost calculator
- Changelog/commit **fetch_triggers**, cell check, grounding auto-publish

**First things after the MVP (highest value):**

1. **Change feed** (RSS + JSON)
2. **Wayback backfill** and announcement sources for coarse history (labeled **Observed**)
3. Cloud platform catalog APIs as structured sources
4. **Request a new source** and **Report a wrong price** (lab **Request** exists; a **Price report** is an inbox only — Accept does not retract or publish)
5. **Email alerts** — [adr/0002-personal-notifications.md](adr/0002-personal-notifications.md), build-plan step 50

Rule of thumb: if a decision only matters once you have 6+ providers or regional pricing, don't make it yet.

---

## Build order (pre-spike history)

**For what to do next, follow [docs/build-plan.md](build-plan.md).** This section is the coarse weekend plan from before the source spike; the numbered checklist there is the source of truth for acceptance.

0. Source spike — formats, parsers, no Playwright for MVP
1. Schema + seed through `publishPriceVersion()`
2. Tier 2 + 3 visit, then schedule
3. Tier 1 witnesses + review UI
4. Polish

---

## Known risks

- **Official page fetch** — bot protection or format drift; mitigated by fixtures and `parser_suspect` without publishing
- **Parser breaks** — sanity checks gate diffing; suspect parses do not create **Observations**
- **Schedule slack** — Hobby may start within a 15-minute window; repeated visits are safe
- **Archive.org** — failures keep `raw_content`; retries on a later run
- **Review backlog** — pending banner keeps public pages honest

---

## Framing / positioning

- Don't claim "the source of truth for AI pricing". The provider is still authoritative for billing.
- Do claim: "an independently maintained historical record of AI model pricing, backed by provider sources and archived evidence, where nothing is published without a human review (or an explicit same-price stamp that refuses publish)."
- Be explicit about precision: "changed on or before" when only **Observed**, exact dates only when a source announced one.
- Differentiator: evidence-backed, effective-dated LLM pricing with a visible human-in-the-loop safety net.