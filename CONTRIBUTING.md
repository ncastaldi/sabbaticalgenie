# Contributing

Thanks for your interest in contributing to SabbaticalGenie. This document covers the expected workflow.

## Workflow

No issue required for a small fix. If you spot something wrong or missing, go straight to a branch. Planned work lives in GitHub Issues — see [`docs/SOPs/SOP-issue-tracking.md`](docs/SOPs/SOP-issue-tracking.md) for the labels and how to file one, or just tell Claude what to note.

### 1. Branch

Run `/branch-workflow` or follow the naming convention directly:

```
feature/short-description
fix/short-description
docs/short-description
refactor/short-description
test/short-description
experiment/short-description
```

Keep branch names short and descriptive.

### 2. Make your changes

Set up once (see the README's Quick Start for details):

```bash
pnpm install
cp .env.example .env
docker compose up -d
pnpm db:migrate
```

Work atomically, one logical change per commit. Run `/commit-msg` or follow Conventional Commits format directly:

```
feat(search): filter candidates by coverage-window overlap
fix(health): return 503 when Postgres is unreachable
docs(adr): record the matching opt-in decision
refactor(db): split the posting schema
```

Conventional Commits format is **expected**, not optional.

A change to `src/db/schema.ts` comes with its generated migration (`pnpm db:generate`) in the same commit. Never edit a migration that has already been applied.

### 3. Open a PR

CI must be green. [`.github/workflows/ci.yml`](.github/workflows/ci.yml) is the gate: lint, formatting, types, unit and integration tests against a real Postgres, the production build, and end-to-end tests against that build. Run the same checks locally before pushing:

```bash
pnpm lint
pnpm format:check              # `pnpm format` fixes it
pnpm typecheck
pnpm test                      # unit + integration; needs `docker compose up -d db`
pnpm build && pnpm build:migrate
pnpm test:e2e                  # first time: pnpm exec playwright install chromium
```

If you changed the `Dockerfile`, the compose files or anything the image depends on, also build the image (`docker build -t sabbaticalgenie:local .`). CI publishes it only after merge, so a broken image would otherwise surface at deploy time.

If you changed anything under `.claude/skills/` or `scripts/`, run the template-tooling checks too. [`.github/workflows/skills-ci.yml`](.github/workflows/skills-ci.yml) enforces them:

```bash
python3 -m pip install -r requirements-dev.txt   # pinned, same versions CI uses
bash scripts/validate_skills.sh
bash scripts/test_validate_skills.sh
bash scripts/check_doc_claims.sh
bash scripts/test_check_doc_claims.sh
bash scripts/test_check_scaffolded_project.sh
bash scripts/test_sync_labels.sh
bash scripts/test_check_issues.sh
bash .claude/hooks/test_session-start-hook.sh
bash .claude/skills/init-project/scripts/test_check_inherited_docs.sh
bash .claude/skills/sync-from-template/scripts/test_compare_template.sh
ruff check .claude/skills
python3 -m pytest .claude/skills -q
```

Fill in the PR template.

### 4. Merge

Squash or merge commit, your call. A merge to `main` publishes the image to GHCR and mirrors `main` to the business Gitea, which builds the same image into its registry (ADR-007).

---

## Keeping docs in sync

When you change the folder structure, add a command or skill, or change tooling — run `/sync-template` to check for drift between the structure and its documentation. To pull newer commands and skills from the upstream project template, use the `sync-from-template` skill instead. <!-- inherited-docs-ok -->

## What's in scope

- Application code under `src/`, with tests under `tests/`
- Database schema and migrations
- Docker, compose, CI and Dependabot configuration
- Documentation: ADRs, specs, SOPs, READMEs
- New or improved commands in `.claude/commands/` and skills in `.claude/skills/` — see [`.claude/README.md`](.claude/README.md)

## What's out of scope

These are product boundaries, not just preferences. Each has an ADR, and changing one needs a new ADR first:

- Payroll, employer-of-record, escrow or dispute arbitration ([ADR-004](docs/ADRs/ADR-004-marketplace-scope-boundaries.md))
- Open-ended, permanent-only job postings ([ADR-004](docs/ADRs/ADR-004-marketplace-scope-boundaries.md))
- Social features: feeds, likes, endorsements, follower counts ([ADR-004](docs/ADRs/ADR-004-marketplace-scope-boundaries.md))
- Storing SSNs or medical details, or showing why someone is on leave ([ADR-005](docs/ADRs/ADR-005-data-protection-constraints.md))
- Candidate scoring or auto-rejection ([ADR-003](docs/ADRs/ADR-003-deterministic-two-sided-search.md))
