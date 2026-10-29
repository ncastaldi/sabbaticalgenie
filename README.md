# SabbaticalGenie

A talent marketplace for fixed-term cover of extended leave (parental, medical, sabbatical). Employers find interim professionals by coverage window, and candidates find cover roles that fit their availability: a candidate-first, transactional utility with no social-network noise.

"SabbaticalGenie" is the working name; the public name is still being decided.

For why this exists and what it deliberately does not do, read [`docs/foundation.md`](docs/foundation.md) first.

## Stack

- **Language / runtime**: TypeScript on Node.js 24 LTS, managed with pnpm
- **Framework**: Next.js 16 (App Router, server rendering, `output: "standalone"`)
- **UI**: React 19, Tailwind CSS 4
- **Database**: PostgreSQL 18 with Drizzle ORM; Zod for shared data contracts
- **Feature flags**: Flipt v2 (self-hosted), read over OpenFeature's OFREP protocol
- **Payments**: Stripe (not yet integrated)
- **Tests**: Vitest (unit, integration against real Postgres), Playwright (end-to-end)
- **Lint / format**: ESLint (Next.js + typescript-eslint), Prettier
- **Deployment**: one Docker image behind a Cloudflare Tunnel, published to GHCR and the Gitea registry

Auth is Better Auth, passwordless ([ADR-019](docs/ADRs/ADR-019-authentication.md)). Email, file storage, analytics and error tracking are still open. See `CLAUDE.md`'s Open questions and [ADR-010](docs/ADRs/ADR-010-adapter-boundary-for-undecided-services.md).

## Quick Start

Prerequisites: Node.js 24 (`.nvmrc`), pnpm (`corepack enable`), and Docker.

```bash
pnpm install
cp .env.example .env
docker compose up -d           # Postgres 18 and Flipt, on localhost only
pnpm db:migrate
pnpm dev                       # http://localhost:3000
```

Flipt's UI is at http://localhost:8080.

Before pushing, run what CI runs:

```bash
pnpm lint && pnpm format:check && pnpm typecheck
pnpm test                      # unit + integration (needs the db container)
pnpm build && pnpm test:e2e    # end-to-end against the production build
```

The first `test:e2e` run needs a browser: `pnpm exec playwright install chromium`.

To run the production image locally, see `docker-compose.prod.yml` and `.env.prod.example`.

## Project Structure

```
src/app/        Next.js routes: (public) SEO pages, signed-in areas, admin, api/
src/server/     Domain logic, and adapters/ for every external service
src/db/         Drizzle schema, migrations, connection and migration runner
src/lib/        Shared Zod schemas and utilities, safe on client and server
tests/          unit/ and integration/ (Vitest), e2e/ (Playwright)
deploy/         Config files mounted into containers (Flipt)
public/         Static files served as-is
scripts/        Dev-time utilities and repo checks (not shipped)
docs/           All project documentation
.claude/        Claude Code commands and skills
.github/        CI, image publishing, Gitea mirror, Dependabot, issue forms
.gitea/         The Gitea-side image build
```

For architecture decisions, see `docs/ADRs/`.
For the frontend design system (UI copy, color, type, spacing), see [`docs/design-system/`](docs/design-system/README.md). It is exported from a claude.ai artifact, which is the source of truth: don't edit the files here by hand (`CLAUDE.md`, Design system).
For technical specs, see `docs/specs/`.
For SOPs and runbooks, see `docs/SOPs/`.
For the founding brief, see `docs/foundation.md`.

`.template-version` records which version of the project template this repo was scaffolded from. Leave it in place: the **sync-from-template** skill reads it when pulling newer tooling. <!-- inherited-docs-ok -->
