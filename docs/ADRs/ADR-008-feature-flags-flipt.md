# ADR-008: Feature flags with self-hosted Flipt, read over OpenFeature

**Status**: Accepted
**Date**: 2026-10-28

## Context

Features (opt-in matching first among them) need to ship hidden, be turned on for specific people, and be switched off without a redeploy. jobsquatch built its own flag table and admin page; for this project the maintainer chose Flipt, an open-source feature-flag service. Flipt v2 is Git-native: flags are stored as files in a Git repository rather than in a database.

## Decision

- **Flipt v2, self-hosted** (`docker.flipt.io/flipt/flipt:v2.14.1`) as a service in both compose files, on the internal network only.
- **Persistent local storage.** Flipt v2 defaults to *in-memory* storage, which loses every flag on restart. `deploy/flipt/config.yml` sets a `local` backend on a mounted volume, which Flipt keeps as a Git repository. The file must be mounted at `/etc/flipt/config/default.yml`; Flipt silently ignores a config file anywhere else. Both behaviours were verified against the real image while scaffolding.
- **Read through OFREP**, the OpenFeature Remote Evaluation Protocol, which Flipt serves at `/ofrep/v1`. `src/server/adapters/feature-flags.ts` is the only code that knows Flipt exists (ADR-010).
- **Fail closed.** An unknown flag, a non-boolean value, a timeout or an unreachable Flipt reads as "off".
- **Flipt Cloud** is used instead only if a free tier fits; checking that is an open question.

## Alternatives considered

- **A home-grown flag table** (jobsquatch's approach). Works, but it means building targeting, an admin UI and audit history that Flipt already has.
- **Flipt v1.** Database-backed. v2 is the current line, and its Git storage can later sync to the `wingate-associates` Gitea, which would put flag history under code review.
- **The OpenFeature SDK and Flipt provider packages.** Equivalent; a direct OFREP call needs no extra dependency. Adopt the SDK if hooks or multiple providers are needed.

## Consequences

- Flipt's UI and API have **no authentication configured**. They must never be routed through the tunnel. How admins reach the UI is an open question (for example, a separate Cloudflare Access-protected hostname, or Flipt's own OIDC auth).
- The admin portal's "Manage Feature Flags" entry (ADR-009) links to Flipt rather than reimplementing it.
- Flags live on the `flipt_data` volume, which must be included in backups.
