# PriceTrail

An open, source-backed history of AI model API prices. Every published number must trace back to evidence. The order of work is in [docs/build-plan.md](docs/build-plan.md).

## What it is

PriceTrail tracks a public history of API prices for **Models** from Anthropic, OpenAI, and Google (**Labs**). A published amount is a **Price version**. It is written only through `publishPriceVersion()` in [src/server/db/publish-price-version.ts](src/server/db/publish-price-version.ts). A **Witness** (LiteLLM or OpenRouter) compares prices as a hint. It never publishes a **Price version**.

## How evidence works

```mermaid
flowchart TD
  startNode[Schedule or pending trigger] --> visit[Visit the official pricing page]
  visit --> outcome{Fetch outcome}
  outcome -->|fetch_error or parser_suspect| logOnly[fetch_log only]
  outcome -->|unchanged| logSame[fetch_log unchanged]
  outcome -->|changed| observation[Observation and Review items]
  observation --> wayback[Ask Wayback]
  observation --> compare{Today's amount vs open price}
  compare -->|same| samePrice["Stamp system:same-price. No new Price version"]
  compare -->|different| person[Reviewer Confirm or Reject]
  person -->|Confirm a new price| publish[publishPriceVersion]
  person -->|Reject| noWrite[No price write]
```

- A **Visit** always writes `fetch_log`. It writes an **Observation** only when the page was readable and the fingerprint is new.
- The same amount as the **Open price version** is stamped `system:same-price`. That stamp does not open a new **Price version**. `publishPriceVersion()` refuses it.
- A different amount stays a **Review item** until a **Reviewer** confirms it. Confirm calls `publishPriceVersion()`. Reject writes no price.
- A **Witness** disagreement can insert one `fetch_triggers` row. The drain route runs the same **Visit**. It still does not publish.

## Architecture

```mermaid
flowchart TD
  app[src/app pages and actions] --> server[src/server database and pipeline]
  server --> core[src/core rules with no database]
  server --> publish["publishPriceVersion writes price rows"]
```

`src/core` has domain rules and must not open the database. `src/app` has routes and UI and must not write price rows. Only [src/server/db/publish-price-version.ts](src/server/db/publish-price-version.ts) may insert into `price_versions`, `price_components`, and `price_version_evidence`. The layer map is [docs/code-map.md](docs/code-map.md).

## Run it

Use Node 24 (see `.nvmrc`) and pnpm 11.28.11.

```bash
pnpm install
cp .env.schema .env
```

Set `DATABASE_URL` in `.env` to your Neon Postgres URL (`postgres://` or `postgresql://`). Then:

```bash
pnpm db:migrate
pnpm db:ping
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

`pnpm seed` is optional. It inserts a few hand-checked **Models** and **Price version** rows. A second run throws if those **Labs** are already in the database.

For local development, `DATABASE_URL` is enough to browse the public site. Other variables in [.env.schema](.env.schema) can stay empty until you need them: review sign-in (`AUTH_SECRET`, OAuth clients, `REVIEWER_ALLOWLIST`), scheduled **Visits** on Vercel (`CRON_SECRET`, `IA_ACCESS_KEY`, `IA_SECRET_KEY`), site or follow alerts (`DISCORD_WEBHOOK_URL`, `SLACK_WEBHOOK_URL`, `ALERT_WEBHOOK_KEY`, `RESEND_API_KEY`, `SITE_ALERT_FROM`, `SITE_ALERT_INBOX`), and lab API keys for official model lists. Do not commit real secrets.

Optional: set `TEST_DATABASE_URL` to an empty-schema Neon branch URL if you want the seed database tests to run. Do not reuse `DATABASE_URL` after `pnpm seed`.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm check
```

`pnpm check` runs the same three commands as CI.

## Where to read next

- [GLOSSARY.md](GLOSSARY.md) — product words used in the UI and docs
- [docs/code-map.md](docs/code-map.md) — what each top-level code area may do
- [docs/price-tables.md](docs/price-tables.md) — table shapes and example rows
- [docs/build-plan.md](docs/build-plan.md) — ordered checklist
- [docs/architecture.md](docs/architecture.md) — longer design notes aligned with this README; includes a **Not built yet** list for deferred ideas