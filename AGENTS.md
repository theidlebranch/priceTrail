# Project Instructions

PriceTrail is an open, source-backed history of AI model API prices. Every published number must trace back to evidence.

Use the words in [GLOSSARY.md](GLOSSARY.md) in code, UI text, and replies. Decisions that the code can't explain live in [docs/adr/](docs/adr/). [docs/architecture.md](docs/architecture.md) is a short map of the code. [docs/build-plan.md](docs/build-plan.md) is history, not a source of truth.

## Stack

- Next.js 16.4.5, React 19.3, TypeScript 5, Tailwind 4
- Node 24 (see `.nvmrc`), pnpm 11.28.11
- Postgres on Neon, Drizzle, Zod, Vitest
- No Docker. The database is a Neon URL in `.env`.

## First run

```bash
pnpm install
cp .env.schema .env   # fill in DATABASE_URL
pnpm dev              # http://localhost:3000
pnpm db:ping
```

## Hard rules

- Dependency direction: `src/core` (pure logic, no I/O) <- `src/server` (DB, fetch, pipeline) <- `src/app` (thin routes, UI).
- Only `publishPriceVersion()` may write price rows. If a change would write a price any other way, stop and flag it.
- Never change a published number, a parser result, or a review decision without a person looking.
- A branch that adds a database table also updates `docs/price-tables.md` (diagram plus a filled example of every column).
- Use pnpm only. Use git for branches, commits, and push. Do not use the `gh` CLI. Open pull requests on the GitHub website.
- Never print or commit a database URL.
- Do not claim a test, build, or check passed unless it was run and passed.

## Commands

- `pnpm check` runs lint, type check, and tests. CI runs the same.
- Individual checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`.
- After code changes: `npx fallow dead-code --format json`.

## Sessions

Read [PROGRESS.md](PROGRESS.md) at the start. Update it before you finish: what is done, in progress, blocked. Do not copy the build plan into it.

## How to work with me

I am a junior developer. Explain the why and the trade-offs in plain language, not every line. Prefer small working examples. Do not silently make product or architecture decisions. Ask when my answer would change the work.

- For a substantial design or multi-step feature, wait for my approval before implementing.
- Keep changes small enough for me to review. No unrelated refactoring.
- Work in this session. No subagents or worktrees unless I ask.
- Label check-your-understanding questions as such. Keep them separate from direction questions.

## UI

Read [.agents/skills/frontend-design/SKILL.md](.agents/skills/frontend-design/SKILL.md) before building or reshaping UI.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->