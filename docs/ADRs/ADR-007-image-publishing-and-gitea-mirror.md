# ADR-007: Image publishing to GHCR and the wingate-associates Gitea

**Status**: Accepted
**Date**: 2026-10-28

## Context

The app ships as one Docker image (ADR-001). jobsquatch already publishes to both GHCR and a self-hosted Gitea registry under the `wingate-associates` organization, mirroring `main` there and building on a Gitea Actions runner. The maintainer wants the same setup here, in the same organization.

## Decision

- **GHCR**: `.github/workflows/docker-publish.yml` builds the image on every push to `main` and pushes `ghcr.io/<owner>/<repo>`, tagged `latest` and with the full commit SHA. The image name comes from the repository, so it follows the repo if it moves to another owner.
- **Gitea mirror**: `.github/workflows/mirror-to-gitea.yml` pushes `main` to `git.castaldifamily.com/wingate-associates/sabbaticalgenie` using the `GITEA_TOKEN` secret (the `ci-bot` account).
- **Gitea build**: `.gitea/workflows/build.yml` runs on a Gitea Actions runner labelled `sabbaticalgenie` and pushes `git.castaldifamily.com/wingate-associates/sabbaticalgenie:<full SHA>` using the `REGISTRY_TOKEN` secret.
- **Deploys pin by SHA.** `docker-compose.prod.yml` reads `APP_IMAGE` (GHCR by default) and `IMAGE_TAG` (`latest` by default). Production should set `IMAGE_TAG` to a full SHA, so a rollback is a one-line change.
- **One image**, unlike jobsquatch's separate backend and frontend images.

## Alternatives considered

- **GHCR only** or **Gitea only.** Both were offered; the maintainer chose both, matching jobsquatch.
- **Reusing jobsquatch's Gitea runner.** Possible, but a dedicated `sabbaticalgenie` runner label keeps the two businesses' builds independent. Registering that runner is a setup step.

## Consequences

- Setup before the first publish: create `wingate-associates/sabbaticalgenie` on Gitea, register a runner with the `sabbaticalgenie` label, and add the `GITEA_TOKEN` (GitHub) and `REGISTRY_TOKEN` (Gitea) secrets.
- If the GHCR package is private, the NAS needs a classic personal access token with `read:packages` to pull it. Fine-grained tokens have no Packages permission (jobsquatch's SOP-008 records that lesson).
- Neither workflow had run at the time of writing.
