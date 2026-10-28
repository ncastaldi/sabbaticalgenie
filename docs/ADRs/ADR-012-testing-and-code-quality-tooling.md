# ADR-012: Testing and code-quality tooling

**Status**: Accepted
**Date**: 2026-10-28

## Context

The stack is TypeScript and Next.js (ADR-001) with Postgres (ADR-002). CI must be a real gate: jobsquatch once had a frontend that CI never built, so its green check meant nothing.

## Decision

- **Vitest** for unit and integration tests, as two projects (`pnpm test:unit`, `pnpm test:integration`; `pnpm test` runs both). Integration tests run against a real Postgres: a service container in CI, `docker compose up -d db` locally. No mock stands in for the database.
- **Playwright** for end-to-end tests, against the production build served the way the Docker image serves it (`scripts/start-standalone.mjs`).
- **ESLint** (`eslint-config-next`: core web vitals and TypeScript rules) with `eslint-config-prettier`, and **Prettier** for formatting. Prettier skips Markdown, `docs/` and the template-synced files, so upstream syncs stay readable.
- **TypeScript** checked separately with `pnpm typecheck` (`next typegen && tsc --noEmit`).
- **CI** (`.github/workflows/ci.yml`) runs lint, format, types, migrations, unit and integration tests in one job, and build, migration bundle and end-to-end tests in another. Node's version comes from `.nvmrc`, which the `Dockerfile` matches.

## Alternatives considered

- **Jest.** Slower with TypeScript and ESM; Vitest needs no transform setup.
- **Biome** instead of ESLint and Prettier. Faster, but its Next.js rule coverage is thinner than `eslint-config-next`.

## Consequences

- Contributors need Docker to run the integration tests.
- A test earns its place by failing when the line it guards is broken (see the `testing-standards` skill). The initial tests were checked this way: five deliberate breakages, each caught by a named test.
