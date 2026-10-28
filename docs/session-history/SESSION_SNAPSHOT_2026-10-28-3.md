# Session snapshot: 2026-10-28 (3)

Branch: `docs/session-snapshot-triage` (work to move to its own branch before
pushing; see Next Steps)

## Session Goals

Mission 1 from `/session-start`: #11, build authentication with Better Auth.
Scoped to the foundation: confirm Better Auth's support, accept ADR-019 and
ADR-018, add the auth tables, and get magic-link sign-in working end to end.
OAuth providers, passkeys and account deletion stay in #11 for later.

## Accomplishments

- **ADR-019 support check** (addendum) against `better-auth` 1.7.14: every
  item supported; the one gap, per-role session length, is ours to enforce.
  ADR-019 and ADR-018 accepted (ADR files, `docs/ADRs/README.md`, CLAUDE.md).
- **Auth environment** (`src/lib/env.ts`): `getAuthEnv()`, parsed apart from
  `getServerEnv()` so health and CI need no auth secrets.
  `BETTER_AUTH_SECRET` (32+ chars), `BETTER_AUTH_URL`, `ADMIN_EMAILS`
  (trimmed, lowercased, each an email), `MAGIC_LINK_DELIVERY` (`console`).
  Placeholders in both env examples; prod compose requires all three secrets
  and never passes `MAGIC_LINK_DELIVERY`.
- **Migration `0002_auth`**: `users`, `sessions`, `accounts`,
  `verifications` with UUIDv7 ids. CHECKs refuse a stored password and a
  provider photo; one provider identity belongs to one user.
- **Auth adapter** (`src/server/adapters/auth.ts`), the only importer of
  `better-auth`: `handler`, `getSession`, `requestMagicLink`.
  - Magic-link tokens stored hashed (Better Auth's default is plain).
  - Linking by verified email only (`trustedProviders` empty).
  - Provider photos stripped on user create and update.
  - Telemetry explicitly off, with the reason in the comment and a warning
    in `.env.prod.example` not to set `BETTER_AUTH_TELEMETRY`.
  - Sessions 30 days rolling; admins (in `ADMIN_EMAILS`, verified email)
    12 hours from sign-in, never refreshed, and refused once 12 hours old.
- **Composition point** (`src/server/auth.ts`): links print to the console
  in development, or from a production build with
  `MAGIC_LINK_DELIVERY=console`; otherwise sending fails, so production can't
  log working sign-in links.
- **Route** `src/app/api/auth/[...all]/route.ts` (dynamic, `connection()`).
- **`/sign-in` page**: email form via `useActionState` and a server action;
  contract in `src/lib/sign-in.ts`; errors announced; focus moves to the
  confirmation; `noindex`.
- **Tests**: 51 unit and integration, 4 Playwright. Each guard was broken
  once to confirm a test fails: admin creation hook, no-refresh read, the
  non-admin refresh read, the 12-hour age check, hashed tokens, and the three
  database constraints.
- **Bug found by the tests and fixed:** Better Auth's refresh treated a
  12-hour session as overdue and stretched admin sessions to 30 days on the
  first read. `getSession` now reads without refreshing first.
- **Docs**: CLAUDE.md (stack, `api/` wording, current state, open questions 2
  and 3), `src/app`, `src/server` and `src/db` READMEs.
- **Issues**: #26 filed (accessibility and small-screen baseline, backlog).
  #11 updated: 4 of 9 criteria done, remaining work listed.

## Technical Debt / Pending

- **#11 is not finished**: passkeys table plus linking employers and candidate
  profiles to users; passkeys with the admin-area requirement; Google,
  Microsoft and LinkedIn sign-in with their tests (no provider photo stored;
  unverified admin email gets no admin); account deletion.
- **Email provider is now a launch blocker** (open question 3): production
  refuses to send magic links until one is wired into `src/server/auth.ts`.
- Non-admin requests read the session twice (no-refresh read, then a
  refreshing one). Fine now; Better Auth's cookie cache can remove it later.
- Admin accounts are not yet kept separate from candidate and employer
  accounts (ADR-019).
- **Local environment**: only Node 22 is installed (project wants 24, no
  version manager); every check this session ran on 22. Playwright's own
  Chromium isn't installed; local e2e ran with
  `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome-stable`.
- Snap `gh` drops API output on this machine; `curl` with `gh auth token`
  works (saved to memory).
- Carried over: #19's Gitea mirror failure is still undiagnosed; the stale
  local branches `docs/design-system` and `dependabot/pip/ruff-0.17.2`.

## Next Steps

1. Merge this session's PR (it says "Part of #11", not "Closes").
2. Continue #11: the passkeys migration and linking users to employers and
   candidate profiles, then passkeys with the admin requirement.
3. Register the Google, Microsoft and LinkedIn developer apps (needs the
   maintainer), then add those providers.
4. Choose the email provider (open question 3) before launch.
5. Install Node 24 and run `pnpm exec playwright install chromium` locally.
6. Still waiting from before: #13 (skills taxonomy) and #15 (candidate-profile
   spec), which unblock #16; #19's mirror failure.
