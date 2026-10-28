# CLAUDE.md

This file is the primary context document for Claude (and other LLM assistants) working in this repository. Keep it current: the best time to update it is at the end of a working session, before you close the repo.

Read [`docs/foundation.md`](docs/foundation.md) for why this project exists. Read `AGENTS.md` before writing Next.js code: Next.js 16 differs from most training data, and its docs ship in `node_modules/next/dist/docs/`. Read [`docs/design-system/README.md`](docs/design-system/README.md) before writing any UI, copy or styles.

---

## Project identity

SabbaticalGenie (working name; the public name is still being decided) is a utility-driven talent marketplace. It connects employers directly with professionals at every experience level for fixed-term cover of extended leave: parental, medical or sabbatical, typically 3 to 9 months. It is built around structured timeline search and a candidate-first philosophy, and works as a purely transactional utility with no social-networking noise.

It serves both sides. Employers need a critical role covered for a defined window; candidates want cover roles that fit their availability. The platform is open to everyone, but the initial marketing beachhead is **mid-career professionals**, to establish a baseline of high-autonomy, trusted talent. Marketing to graduate students and entry-level candidates widens closer to launch.

## Stack

- **Language / runtime**: TypeScript 5 on Node.js 24 LTS (`.nvmrc`), pnpm 10
- **Framework**: Next.js 16, App Router, Cache Components on, `output: "standalone"` (ADR-001)
- **UI**: React 19, Tailwind CSS 4
- **Database**: PostgreSQL 18; Drizzle ORM with `pg`; extensions `pg_trgm` and `btree_gist` (ADR-002, ADR-003)
- **Validation / contracts**: Zod 4
- **Feature flags**: Flipt v2.14 (self-hosted, Git-backed local storage), read over OFREP (ADR-008)
- **Payments**: Stripe, not yet integrated (ADR-011)
- **Test runners**: Vitest (unit and integration), Playwright (end-to-end) (ADR-012)
- **Lint / format**: ESLint 9 with `eslint-config-next` and `eslint-config-prettier`; Prettier 3
- **Packaging / deploy**: one Docker image (`node:24-alpine`), GHCR plus the `wingate-associates` Gitea registry; production on the Synology NAS behind a Cloudflare Tunnel (ADR-006, ADR-007)
- **Auth**: Better Auth 1.7, passwordless, behind `src/server/adapters/auth.ts` (ADR-019)
- **Undecided, behind adapters** (ADR-010): email (Resend leaning), file storage, error tracking (Sentry leaning), event analytics (Cloudflare Web Analytics for traffic)

## Architecture

One Next.js application, one Docker image, one Postgres. Flipt runs beside it as a separate container.

- `src/app/`: routes. `(public)/` holds server-rendered pages anyone can reach, search-indexable except `/sign-in`. `(employer)/`, `(candidate)/` and `admin/` are the three roles' areas, still to be built. `api/` holds route handlers, not pages: `api/health`, `api/auth/[...all]` (Better Auth's endpoints, reached from magic links and the browser), and later the Stripe webhook. Route files parse input, call `src/server/`, and render.
- `src/server/`: domain logic (search, postings, profiles, billing) and `adapters/`, one interface per external service. **Adapter pattern is enforced**: nothing outside `adapters/` imports a vendor SDK, and composition points (e.g. `src/server/feature-flags.ts`) build adapters from config.
- `src/db/`: Drizzle schema, generated migrations, `getDb()`, and the migration runner `migrate.ts`. That runner is used by `pnpm db:migrate`, and the Docker image bundles it and runs it before `server.js`.
- `src/lib/`: Zod contracts and pure utilities, safe on client and server. The exception is `env.ts`, which is server-only.
- `tests/`: `unit/` and `integration/` (Vitest, real Postgres), `e2e/` (Playwright against the standalone build via `scripts/start-standalone.mjs`).
- `deploy/flipt/config.yml`: Flipt's server config, mounted at `/etc/flipt/config/default.yml`.
- `docs/design-system/`: the frontend design system, exported from a claude.ai artifact. See Design system below.

Data flow: a request hits a route, the route calls a domain module in `src/server/`, and that module uses `getDb()` and adapters. Search is deterministic Postgres: `daterange` overlap with GiST, full-text `ts_rank_cd`, trigram similarity, and a skills taxonomy (ADR-003).

Production (`docker-compose.prod.yml`): `app`, `db`, `flipt` and `cloudflared` on the internal bridge `sabbaticalgenie-internal`, with no host ports. The tunnel routes the public hostname to `http://app:3000`.

## Constraints (non-negotiable)

Product boundaries (ADR-004). Changing any of these needs a new ADR first:

- **Never act as employer of record or handle payroll**, benefits, tax compliance or W-2 liability. The platform is strictly an introduction and discovery engine; employers hire directly or through their own vendor-management systems.
- **Never offer algorithmic candidate scoring or "AI matching" in the MVP.** Search is deterministic (dates, skills, location). Human hiring managers evaluate human applicants. **Never auto-reject a candidate**, and **never show employers a hidden score**. Both rules hold even after the planned opt-in matching ships (ADR-003).
- **Never permit open-ended, permanent-only postings.** Every posting has a defined end date or maximum duration. It may convert to permanent later, but cannot be posted as permanent.
- **Never add social features**: no feeds, likes, articles, endorsements or public follower counts. Profiles exist solely to facilitate a hire.
- **Never provide escrow or financial dispute arbitration.** No wage claims, contract-breach or performance arbitration. The Coverage Continuity Credit is a platform credit, not arbitration.

Data protection (ADR-005):

- **Never store Social Security numbers.**
- **Never store medical details.**
- **Never disclose why someone is on leave.** Postings have no leave-type field; no page, URL, metadata or email may state or imply the reason.

Engineering:

- **Keep the business separate from the personal homelab.** Do not depend on personal-homelab services (e.g. the personal Authentik instance) (ADR-006).
- **Never commit `.env`** or any secret. `.env.example` (local dev) and `.env.prod.example` (production) are the only committed env files, and they differ on purpose. Keep them separate.
- **Never route Flipt's UI or API through the tunnel.** It has no authentication configured (ADR-008).
- **Never bypass the adapter boundary** for an external service (ADR-010).
- **Never edit an applied migration.** Change `src/db/schema.ts` and generate a new one.
- **Never mock the database in tests.** Integration tests use a real Postgres.

## Session Config

The single source of truth for values the commands in `.claude/commands/` and the skills in `.claude/skills/` need. They are read from here rather than repeated per file, so a changed test command is a one-line edit.

| Value | Setting |
|---|---|
| `TEST_COMMAND` | `pnpm test` |
| `LINT_COMMAND` | `pnpm lint && pnpm format:check && pnpm typecheck` |
| `SRC_ROOT` | `src/` |
| `DOCS_ROOT` | docs/ |
| `ADR_PATH` | docs/ADRs/ |
| `SNAPSHOT_PATH` | docs/session-history/ |

`pnpm test` needs Postgres (`docker compose up -d db`, `cp .env.example .env`). End-to-end tests are separate: `pnpm build && pnpm test:e2e`.

## Code style

- TypeScript `strict`. Prefer inferred types from Zod (`z.infer`) over restating a shape.
- **Files**: kebab-case (`cover-role-card.tsx`). **React components**: PascalCase. Variables and functions: camelCase.
- **Database**: snake_case tables and columns (Drizzle `casing: "snake_case"`).
- **Imports**: `@/` maps to `src/`. `src/db/migrate.ts` is the exception: it is self-contained, so Node and esbuild can run it without aliases.
- **Formatting**: Prettier defaults; ESLint for correctness. Run `pnpm format` before committing.
- **Errors**: validate input at the boundary with Zod. Adapters fail safely in the way their feature needs (flags fail closed). Never swallow an error silently in domain code.
- **Commits**: Conventional Commits (`feat(search): ...`).
- **Product language**: say "cover role" and "coverage window", never "temp job" or "gig". UI copy follows the design system's content rules (see Design system).
- Comments explain *why*, not what. Header blocks on scripts say what they do, when to use them, and what they need.

## Design system

Every page, component and line of UI copy follows [`docs/design-system/README.md`](docs/design-system/README.md): content rules, color, type, spacing, timeline phases, focus states and imagery. The tokens are in `tokens.json` (with a usage note for each) and `tokens.css` (CSS custom properties and type classes generated from it).

- Use the tokens by name. Do not introduce colors, spacing steps or radii the system does not define; if one is missing, add it to the design system first.
- The design system's product terms (Handover Overlap, Solo Coverage, Return Buffer, Coverage Statement, Reveal Toggle, Continuity Credit, Mark as Filled) are used exactly as written, alongside "cover role" and "coverage window".
- The tokens are not wired into the app yet: `src/app/globals.css` still has the Next.js starter styles.

**Source of truth: the artifact.** The design system is maintained on a claude.ai Design System artifact, "Interim Leave Marketplace" (https://claude.ai/artifact/Qw955zht3YB9gdeoyiVERH), and `docs/design-system/` is an export of it. The artifact and the repo copy don't sync automatically. If you edit tokens on the artifact page, export the files and commit them again. Keep one of the two as the source of truth. While the backend is still taking shape, the artifact is the simpler choice. So do not hand-edit the files in `docs/design-system/`: change the artifact, re-export, and commit the export, or the next export overwrites the edit.

## Scoring / ranking logic

There is no scoring. Search results are ordered deterministically and explained as plain facts (ADR-003):

1. **Hard filters** (pass/fail): availability overlaps the coverage window, location within the stated distance, work arrangement.
2. **Default order** among results that pass: keyword relevance (`ts_rank_cd`), with trigram similarity for typos and taxonomy IDs for synonyms.
3. **Display**: each result shows facts like "available for the full window" or "4 of 5 required skills". The searcher can re-sort by any single factor (overlap, skills matched, distance, recency).

No combined score is computed for display, stored, or shown to employers, and nothing is ever auto-rejected. Opt-in matching is a later feature that needs its own ADR first.

## Current state

### Done

- Repo scaffolded from template, `docs/foundation.md` and `CLAUDE.md` written. <!-- inherited-docs-ok -->
- Next.js 16 app skeleton: public landing page, `/api/health` (JSON, 503 when Postgres is down).
- Drizzle setup with the first migration (enables `pg_trgm`, `btree_gist`); migration runner bundled into the image.
- Feature-flag adapter for Flipt over OFREP, fail-closed, with tests.
- Dockerfile, dev and prod compose files, CI, GHCR publish, Gitea mirror and Gitea build workflows, Dependabot.
- 12 ADRs (see Decision log), plus 5 Draft ADRs (013-017) derived from the concept spec, `docs/specs/spec-interim-leave-marketplace-concept.md`.
- First data model (migration `0001_first_data_model`): `employers`, `cover_roles`, `cover_role_skills`, `candidate_profiles`, `candidate_availability`, `candidate_skills` and a stub `skills` taxonomy. ADR-004's "every cover role ends" is a database CHECK plus a Zod contract (`src/lib/cover-role.ts`). Candidate location is coarse (region and country) and profiles hold no identity fields; ADR-013's addendum records this interim choice. Distance search is not modelled yet.
- Design system v1 exported to `docs/design-system/` from its claude.ai artifact (the source of truth). Not yet applied to the app.
- Auth foundation (#11, ADR-019 and ADR-018 accepted): migration `0002_auth` adds `users`, `sessions`, `accounts` and `verifications`, with CHECKs that refuse passwords and provider photos. Magic-link sign-in works end to end at `/sign-in`, with tokens stored hashed. Sessions last 30 days rolling; admins (`ADMIN_EMAILS`, verified email) get 12 hours from sign-in, never refreshed. Links print to the server console until an email provider is chosen; production refuses to send them. Better Auth's telemetry is off.
- Passkeys and ownership (#11, migration `0003_passkeys_and_ownership`): a `passkeys` table, `candidate_profiles.user_id` (one profile per user) and `employer_members` (`owner` or `member`); deleting a user removes all three. Passkeys work server-side (no UI yet) and need their PIN or biometric. Admin access needs a passkey session as well as `ADMIN_EMAILS`, recorded in `sessions.signed_in_with` (ADR-019 addendum). Integration tests drive real WebAuthn through a software authenticator (`tests/integration/software-authenticator.ts`).

Verified while scaffolding:

- Lint, format and typecheck are clean. 11 unit and integration tests pass, and each guarded line was broken once to confirm a test fails. 2 Playwright tests pass against the standalone build.
- The image builds. The prod compose stack (app, db, flipt) comes up healthy and runs migrations, and compose refuses to start without `POSTGRES_PASSWORD`.
- Not yet verified: the GitHub workflows, the Gitea workflow, and cloudflared with a real token.

### In progress

### Not started

- Finish auth (#11): the passkey UI and passkey-first candidate sign-up, Google, Microsoft and LinkedIn sign-in, account deletion, and keeping admin accounts separate. Then employer verification (ADR-018).
- Apply the design system: map its tokens into `src/app/globals.css` and the Tailwind theme, and load Newsreader and Public Sans.
- Choose the external skills taxonomy (open question 12) and seed `skills` from it.
- Add identity fields behind the Reveal Toggle (ADR-013, #14).
- Two-sided search (ADR-003): candidates by coverage window for employers, and cover roles for candidates.
- Admin portal (ADR-009): metric tiles, users table and actions, link to Flipt.
- Stripe billing and the Coverage Continuity Credit (ADR-011), once pricing is decided.
- Production readiness: backup and restore SOP for Postgres and the Flipt volume, the deploy runbook, and Gitea runner registration and secrets (ADR-007).

## Open questions

1. **Public name.** "SabbaticalGenie" is the working name; the maintainer is actively deciding.
2. **Auth provider.** Decided: Better Auth (ADR-019). Magic links and passkeys are built; providers, the passkey UI and deletion remain (#11). Remove this question when #11 closes.
3. **Email provider.** Resend is the leaning; more research first. Now a launch blocker: production refuses to send magic links until it is wired into `src/server/auth.ts`.
4. **File storage** (résumés, attachments). Needs research on pricing, features, and pros and cons.
5. **Error tracking.** Sentry is the leaning; more research needed.
6. **Event and funnel analytics.** Cloudflare Web Analytics covers traffic only. PostHog or Plausible are candidates for funnels; jobsquatch's Plausible is on the personal domain, so check it against business separation.
7. **Flipt Cloud vs self-hosted.** Self-host unless Flipt Cloud has a free tier that fits. Not yet checked.
8. **Reaching Flipt's UI.** It has no auth configured. Options include a Cloudflare Access-protected hostname or Flipt's own OIDC.
9. **Opt-in matching.** Who opts in (candidates, employers, both), what each side sees, and whether semantic search is used. Needs its own ADR.
10. **Optional posting labels.** May an employer *optionally* label a posting "sabbatical cover"? Currently no leave-type field at all (ADR-005).
11. **Pricing model**, and how the Coverage Continuity Credit is earned, valued and redeemed.
12. **Skills taxonomy.** ESCO, O*NET or another. The `skills` table exists with a `source`/`external_id` pair reserved for it; the choice is still open.
13. **Gitea runner.** A new `sabbaticalgenie`-labelled runner is assumed; reusing jobsquatch's runner is possible.
14. **Success metric.** Not yet defined; revisit before first release.

## Decision log

- [ADR-001: Full-stack TypeScript on Next.js](docs/ADRs/ADR-001-fullstack-typescript-nextjs.md): one Next.js 16 app, Node 24 LTS, pnpm, standalone output
- [ADR-002: PostgreSQL, Drizzle ORM and Zod](docs/ADRs/ADR-002-postgresql-drizzle-zod.md): Postgres 18, Drizzle migrations run before the server starts, Zod contracts
- [ADR-003: Deterministic two-sided search](docs/ADRs/ADR-003-deterministic-two-sided-search.md): Postgres filters, keyword and trigram matching, and a taxonomy; opt-in matching deferred
- [ADR-004: Marketplace scope boundaries](docs/ADRs/ADR-004-marketplace-scope-boundaries.md): introduction engine only; fixed-term postings only; no social features
- [ADR-005: Data-protection constraints](docs/ADRs/ADR-005-data-protection-constraints.md): no SSNs, no medical details, no leave reasons
- [ADR-006: Hosting on the Synology NAS](docs/ADRs/ADR-006-hosting-synology-cloudflare-tunnel.md): Docker stack behind a Cloudflare Tunnel, separate from the personal homelab
- [ADR-007: Image publishing and Gitea mirror](docs/ADRs/ADR-007-image-publishing-and-gitea-mirror.md): GHCR plus the `wingate-associates` Gitea, deploys pinned by SHA
- [ADR-008: Feature flags with Flipt](docs/ADRs/ADR-008-feature-flags-flipt.md): self-hosted Flipt v2 with persistent storage, read over OFREP, fail-closed
- [ADR-009: Admin portal](docs/ADRs/ADR-009-admin-portal.md): modeled on the jobsquatch admin dashboard
- [ADR-010: Adapter boundary](docs/ADRs/ADR-010-adapter-boundary-for-undecided-services.md): every external service behind an interface while vendors are researched
- [ADR-011: Payments through Stripe](docs/ADRs/ADR-011-payments-stripe.md): platform fees only, hosted surfaces, idempotent webhooks
- [ADR-012: Testing and code-quality tooling](docs/ADRs/ADR-012-testing-and-code-quality-tooling.md): Vitest, Playwright, ESLint, Prettier, CI as the gate
- [ADR-013: Candidate privacy and the Reveal Toggle](docs/ADRs/ADR-013-candidate-privacy-reveal-toggle.md) (Draft): anonymized employer-facing profiles, identity shown only on candidate approval
- [ADR-014: In-platform messaging](docs/ADRs/ADR-014-in-platform-messaging.md) (Draft): messaging after a double opt-in, no email leakage; video interviewing on the roadmap
- [ADR-015: Continuity Credit and conversion badging](docs/ADRs/ADR-015-continuity-credit-and-conversion-badge.md) (Draft): 30-day repost credit, no temp-to-perm fees, self-reported conversion badge
- [ADR-016: Internal AI moderation boundary](docs/ADRs/ADR-016-backend-ai-moderation-boundary.md) (Draft): backend AI flags for human review, never user-facing
- [ADR-017: Jobsquatch partnership boundary](docs/ADRs/ADR-017-jobsquatch-partnership-boundary.md) (Draft): sole advertiser, first-party placements, no candidate data shared
- [ADR-018: Employer verification](docs/ADRs/ADR-018-employer-verification-tiers.md): Standard (work email, domain age, payment, first-posting review) for all; Verified badge (DNS or registry proof) required for enterprise, free in-app for others
- [ADR-019: Authentication with Better Auth](docs/ADRs/ADR-019-authentication.md): passwordless; candidates via Google, Microsoft, LinkedIn, magic link or passkey; admins from `ADMIN_EMAILS` plus a passkey

---

*Last updated: 2026-10-28 | Session: Initialized the project with `init-project`. Ran the interview, scaffolded the Next.js/Postgres/Flipt skeleton, Docker and CI, re-pointed the inherited docs, and wrote the ADRs and the founding brief.*
