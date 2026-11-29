# UI group 2 — Loading Implementation Plan

> Inline execution in this session (no subagents). Spec: `docs/superpowers/specs/2026-11-29-ui-loading-design.md`.

**Goal:** Stop the guest-bar flash for a signed-in Account, and replace every “Loading…” Suspense line with a page-shaped skeleton.

**Architecture:** A before-paint script marks `<html data-session>` when the Auth.js session cookie exists. `SiteHeaderFallback` renders guest and signed-in waiting chrome; CSS shows one. Page fallbacks use shared skeleton bars only (no DB).

**Tech Stack:** Next.js App Router, React 19, Tailwind 4, Vitest + Testing Library.

## Global Constraints

- Do not change routes, data fetching, or the review lock.
- Do not read the allowlist in the fallback.
- Use GLOSSARY.md words in user-visible copy.
- Commit only when the user asks.

## Tasks

1. Session script + dual header fallback + CSS + tests  
2. Shared `Skeleton` bars helper  
3. Replace every page “Loading…” fallback with a matching skeleton  
4. `npx fallow dead-code --format json`, `pnpm check`, browser refresh signed out, update PROGRESS.md  
