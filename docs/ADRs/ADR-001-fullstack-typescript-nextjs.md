# ADR-001: Full-stack TypeScript on Next.js

**Status**: Accepted
**Date**: 2026-10-28

## Context

SabbaticalGenie is a two-sided web marketplace (employers, candidates, admins). Public cover-role listings and landing pages must be indexable by search engines, so server rendering is required. The maintainer already works in React, TypeScript and Tailwind CSS, and marketplace data contracts (rates, coverage windows, role tags, compliance statuses) are wide and expected to change often. The app runs as a Docker container (ADR-006).

## Decision

- **One Next.js application (App Router) in TypeScript**, serving pages, server actions and route handlers from a single deployable. No separate backend service.
- **Next.js 16**, with Cache Components on (the `create-next-app` default for this version). A page or GET handler is prerendered unless it reads request data or calls `connection()`.
- **`output: "standalone"`**, so the Docker image ships only `server.js` and the traced dependencies.
- **Node.js 24 LTS**, pinned by major in `.nvmrc` and the `Dockerfile`. CI reads `.nvmrc`, so the two cannot drift.
- **pnpm** as the package manager, pinned through `packageManager` in `package.json`.
- **Tailwind CSS 4** for styling.

## Alternatives considered

- **React Router v7 (framework mode).** Simpler loader/action model and very easy to self-host. Rejected narrowly: the auth, email and storage vendors are all undecided (ADR-010), and their guides and libraries lean heavily toward Next.js, which makes that research cheaper. Docker hosting does not favour either.
- **A separate API backend (e.g. FastAPI) plus an SPA.** Rejected: two deployables, two languages and a hand-maintained contract between them, with no SEO benefit.
- **Vercel or another serverless host.** Rejected for now by ADR-006: the app runs in Docker beside a self-hosted Flipt.

## Consequences

- Shared Zod schemas validate the same input in the browser and in server actions (ADR-002).
- Next.js 16 behaves differently from older versions that most examples describe; `AGENTS.md` directs contributors and agents to the docs bundled in `node_modules/next/dist/docs/`.
- With Cache Components, anything that must be fresh per request has to opt out explicitly (`src/app/README.md`). Forgetting ships a build-time answer.
- `next start` is not what production runs; `scripts/start-standalone.mjs` serves the build the way the image does, and the end-to-end tests use it.
