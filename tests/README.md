# Tests

Three tiers, each with its own runner and its own command (ADR-012). `pnpm test` runs the first two; CI runs all three.

| Tier | Folder | Runner | Command | Talks to |
|---|---|---|---|---|
| Unit | `unit/` | Vitest | `pnpm test:unit` | Nothing outside the process, except throwaway local servers the test starts itself |
| Integration | `integration/` | Vitest | `pnpm test:integration` | A real PostgreSQL (`docker compose up -d db` locally, a service container in CI) |
| End-to-end | `e2e/` | Playwright | `pnpm test:e2e` | The production build (`pnpm build` first), served exactly as the Docker image serves it |

## What belongs here

- Tests of behaviour through a module's public interface: what `src/server/` returns for a given input, what a page shows, what an endpoint answers.
- Shared fixtures and helpers for these tests, beside the tests that use them.

## What does not belong here

- Tests of the template tooling under `.claude/skills/`. Those live beside the scripts and run in `skills-ci.yml`.
- Snapshot tests of markup. They pass on any change you accept, which is how a broken feature gets through a green suite.

## Conventions

- **No mock stands in for the database.** A query is tested against Postgres. Integration tests create what they need; a test that needs an empty database creates a throwaway one (see `integration/migrations.test.ts`).
- **External services are faked at the network edge, not at the function.** The feature-flag tests start a real HTTP server that speaks OFREP, instead of mocking `fetch`.
- **A test earns its place by failing.** Before relying on a new test, break the line it guards and watch it go red. The `testing-standards` skill has the full checklist.
- Integration tests read `DATABASE_URL` from `.env` locally (`cp .env.example .env`). They fail with a clear message, not a skip, when it is missing.
- Playwright uses its own Chromium (`pnpm exec playwright install chromium`). Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use a preinstalled one instead.
