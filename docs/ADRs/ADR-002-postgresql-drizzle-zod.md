# ADR-002: PostgreSQL, Drizzle ORM and Zod as the data layer

**Status**: Accepted
**Date**: 2026-10-28

## Context

The marketplace is relational at its core: employers post cover roles, candidates hold availability windows and skills, applications join the two, and billing records attach to employers. Search depends on date-range overlap and text matching (ADR-003). The stack is TypeScript end to end (ADR-001).

## Decision

- **PostgreSQL 18** (stock `postgres:18-alpine` image) as the only database.
- **Drizzle ORM** with the `node-postgres` (`pg`) driver for schema and queries. The schema lives in `src/db/schema.ts`; `drizzle-kit generate` writes SQL migrations into `src/db/migrations/`.
- **snake_case** tables and columns, via Drizzle's `casing: "snake_case"`; TypeScript stays camelCase.
- **Migrations run before the server starts.** `src/db/migrate.ts` is the single runner: `pnpm db:migrate` locally and in CI, and bundled to `dist/migrate.cjs` for the Docker image, which runs it before `server.js`. A failed migration stops the container.
- **Zod** for every data contract that crosses a boundary (forms, server actions, environment variables), defined once in `src/lib/`.

## Alternatives considered

- **Prisma.** Mature, but generates a client and runs a query engine. Drizzle stays closer to SQL, which matters for range and full-text queries.
- **SQLite.** Lacks `daterange`, GiST and the full-text features ADR-003 relies on.
- **A document database.** The data is relational, and search needs joins and range indexes.
- **`drizzle-kit migrate` in the container.** It would ship the whole dev toolchain in the image; a bundled single-file runner is smaller and uses the same code path as CI.

## Consequences

- Extensions cannot be declared in a Drizzle schema, so they are enabled by hand-written migrations (`0000_enable_search_extensions.sql`).
- Applied migrations are never edited; a change is a new migration.
- Integration tests run against a real Postgres, never a mock (`tests/README.md`).
