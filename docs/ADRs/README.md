# Architecture Decision Records (ADRs)

This folder contains Architecture Decision Records for the project. Each ADR documents a significant technical or structural decision — what was decided, why, what was ruled out, and what the consequences are.

ADRs are written when a decision is made and updated if circumstances change. They are not deleted — superseded decisions are marked as such and kept for historical context.

## What belongs here

- Technology choices (language, framework, database, external APIs)
- Structural patterns (adapter pattern, repository pattern, module boundaries)
- Constraint decisions (no scraping, BYOK model, CLI-only scope)
- Anything where future-you (or a new collaborator) would ask "why did we do it this way?"

## What does not belong here

- Implementation details (those go in docs/specs/)
- Project timelines or milestones (those go in docs/plans/)
- Runbooks or procedures (those go in docs/SOPs/)

## Naming convention

`ADR-NNN-short-description.md` — e.g. `ADR-001-database-choice.md`

## Status values

| Status | Meaning |
|--------|---------|
| Accepted | In effect, follow this decision |
| Draft | Under discussion, not yet binding |
| Deprecated | No longer relevant but kept for history |
| Superseded | Replaced by a later ADR — link provided |

## Index

Every ADR file in this folder gets a row here — this table, plus `CLAUDE.md`'s `## Decision log`, is how a reader finds the right file without opening each one. Keep it in sync: add a row the moment a new ADR is written, and update the Status column the moment one changes. `CLAUDE.md` should never host a decision's actual content — only a link into this table.

| ADR | Title | Status |
|-----|-------|--------|
| [ADR-001](ADR-001-fullstack-typescript-nextjs.md) | Full-stack TypeScript on Next.js | Accepted |
| [ADR-002](ADR-002-postgresql-drizzle-zod.md) | PostgreSQL, Drizzle ORM and Zod as the data layer | Accepted |
| [ADR-003](ADR-003-deterministic-two-sided-search.md) | Deterministic two-sided search in Postgres; opt-in matching deferred | Accepted |
| [ADR-004](ADR-004-marketplace-scope-boundaries.md) | Marketplace scope boundaries | Accepted |
| [ADR-005](ADR-005-data-protection-constraints.md) | Data-protection constraints | Accepted |
| [ADR-006](ADR-006-hosting-synology-cloudflare-tunnel.md) | Hosting on the Synology NAS behind a Cloudflare Tunnel | Accepted |
| [ADR-007](ADR-007-image-publishing-and-gitea-mirror.md) | Image publishing to GHCR and the wingate-associates Gitea | Accepted |
| [ADR-008](ADR-008-feature-flags-flipt.md) | Feature flags with self-hosted Flipt, read over OpenFeature | Accepted |
| [ADR-009](ADR-009-admin-portal.md) | Admin portal modeled on the jobsquatch admin dashboard | Accepted |
| [ADR-010](ADR-010-adapter-boundary-for-undecided-services.md) | An adapter boundary for external services, with several vendors undecided | Accepted |
| [ADR-011](ADR-011-payments-stripe.md) | Payments through Stripe | Accepted |
| [ADR-012](ADR-012-testing-and-code-quality-tooling.md) | Testing and code-quality tooling | Accepted |
