# ADR-006: Hosting on the Synology NAS behind a Cloudflare Tunnel

**Status**: Accepted
**Date**: 2026-10-28

## Context

The project starts small, and the maintainer already runs jobsquatch in production on a Synology NAS behind a Cloudflare Tunnel, deployed with Komodo from a `docker-compose.prod.yml`. SabbaticalGenie is a business, and the maintainer wants it kept separate from the personal homelab.

## Decision

- **Production runs on the same Synology NAS as jobsquatch**, as its own compose stack, from `docker-compose.prod.yml`.
- **Four services on one internal bridge network** (`sabbaticalgenie-internal`): `app`, `db` (Postgres 18), `flipt` and `cloudflared`. No service binds a host port; `cloudflared` dials out to Cloudflare, which routes the public hostname to `http://app:3000`.
- **Required secrets fail fast.** `POSTGRES_PASSWORD` and `TUNNEL_TOKEN` use `${VAR:?...}`, so a missing value stops the deploy.
- **Business separation.** The stack does not depend on personal-homelab services: not the personal Authentik, and not other shared homelab tooling. Business services are chosen per need; open choices are listed in `CLAUDE.md`.
- **The app's health is real.** The image's `HEALTHCHECK` and post-deploy checks call `/api/health`, which returns JSON and a 503 when Postgres is unreachable. A proxy answering 200 proves nothing.

## Alternatives considered

- **A VPS (Hetzner, DigitalOcean)** or **a container platform (Fly.io, Railway, Render).** Better isolation from home power and network outages, at a monthly cost. Because the app ships as one Docker image, moving later means changing where the image runs, not rebuilding it.
- **Vercel / Cloudflare Workers.** Serverless, no Docker, and a poor fit for self-hosted Flipt beside the app.

## Consequences

- Uptime, backups and security of a public marketplace holding personal data and taking payments are the maintainer's responsibility. A backup and restore procedure for this stack's Postgres needs an SOP before launch.
- One tunnel token runs one connector. Two stacks started with the same token split traffic between hosts, so any future migration must stop the old connector before starting the new one.
- Image tags pin deploys: `IMAGE_TAG` takes the full commit SHA (ADR-007).
