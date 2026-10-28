# Security Policy

## Supported versions

SabbaticalGenie is a web application under active development, not yet publicly launched. It is deployed as a single Docker image from `main`, and only the latest `main` is supported. There are no versioned releases to patch.

Once live, it will hold employers' and candidates' account and profile data, and take payments through Stripe. Card details are handled by Stripe and never touch this app. By design (ADR-005), the app never stores Social Security numbers or medical details, and never records why someone is on leave. Reports that any of these can leak, or that one person can read another's data, are the most important kind to send.

## Reporting a vulnerability

Please report security issues privately rather than opening a public issue. That covers the application, the Docker image, a misconfiguration in `.github/` or the compose files, or a vulnerable dependency.

**How to report:**
Use GitHub's private vulnerability reporting feature:
`Security` tab → `Report a vulnerability`

**Response time:**
This is a solo-maintained project. Expect an initial response within 7 days. Critical issues will be prioritized.

## Dependency vulnerabilities

Dependabot is enabled on this repo and runs weekly. It watches the ecosystems listed in [`.github/dependabot.yml`](.github/dependabot.yml):

- `npm`: the app's dependencies in `package.json` and `pnpm-lock.yaml`
- `docker`: the `Dockerfile`'s base image
- `docker-compose`: the images pinned in `docker-compose.yml` and `docker-compose.prod.yml`
- `github-actions`: the workflows
- `pip`: the pinned lint and test tooling in `requirements-dev.txt`, used only for the scripts under `.claude/skills/`

`scripts/check_doc_claims.sh` verifies that the ecosystems named in this section match what `.github/dependabot.yml` actually configures, so this paragraph cannot quietly drift out of date. If you spot a vulnerable dependency that Dependabot hasn't caught, please report it using the process above.
