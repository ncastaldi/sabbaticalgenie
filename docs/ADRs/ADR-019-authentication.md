# ADR-019: Authentication with Better Auth

**Status**: Draft
**Date**: 2026-10-28

## Context

Auth blocks every signed-in feature (CLAUDE.md, open question 2). The three roles want different things:

- **Candidates** should face the lowest possible bar: no password and no sign-up form, ideally using an account they already have. Many are employed while they look, so privacy matters (ADR-013).
- **Employers** must prove they are a real company (ADR-018).
- **Admins** need strong, provider-independent access to the admin portal (ADR-009).

The personal Authentik instance is ruled out (ADR-006).

## Decision

**Library: Better Auth**, an open-source (MIT) npm library that runs inside the Next.js app and stores users, sessions and linked accounts in our Postgres through its Drizzle adapter. No external auth service. It sits behind an adapter (ADR-010) so domain code depends on our interface, not on the library. Each sign-in provider needs a free developer app (Google Cloud OAuth client, Microsoft Entra app registration, LinkedIn developer app), whose client ID and secret go in the environment.

**No passwords for anyone.** Every role signs in with a provider, an email magic link or a passkey.

**Candidates**

- Sign-in methods: **Google, Microsoft, LinkedIn, email magic link and passkey.** Apple is deferred (it costs $99 a year, and the outbound email domain must be registered with Apple for its relay addresses).
- The first sign-in creates the account; there is no separate sign-up form.
- **Work accounts: warn, don't block.** A Google Workspace sign-in (detected from the `hd` claim) or a Microsoft work account shows a one-time notice that the employer's IT may see the sign-in. Microsoft is configured for both personal and work accounts. The candidate chooses.
- **Passkey-only sign-up** also confirms an email once, by magic link, as the recovery route and notification channel.
- **Minimal claims.** Request email and name only. Never import a provider's profile photo; candidates upload their own (ADR-013).
- **Account linking.** Sign-ins whose providers report the same verified email join one account automatically. A signed-in candidate can link a method with a different email from settings, and unlink any method except the last one.

**Employers**

- Sign-in methods: **email magic link, Google and Microsoft** (work accounts count toward ADR-018's sign-up step), and a **passkey** added after the first sign-in. No LinkedIn: it proves nothing about the company domain.

**One person, separate profiles.** A single sign-in may hold a candidate profile and an employer membership. Nothing on the employer side may reveal that the same person has a candidate profile, so colleagues never learn someone is looking for work.

**Admins**

- Admin status comes from `ADMIN_EMAILS`, a comma-separated environment variable. It starts with one address and grows by editing the list. A later `admins` table managed from the admin portal may replace it, keeping the variable as the bootstrap and break-glass list.
- Admins sign in by magic link and **must also use a passkey** for the admin area, so taking over the email account alone is not enough.
- Admin accounts are separate: an admin email is never also a candidate or employer account.

**Sessions:** 30 days rolling for candidates and employers; 12 hours for admins.

**Deleting an account** is immediate and real: the profile, availability, photo and every linked sign-in are removed. Message threads (ADR-014) stay readable to the other party, showing "Deleted user". Payment records are kept for accounting without personal data.

**Development:** with no email provider configured, magic links are printed to the server console. Choosing the email provider (CLAUDE.md, open question 3) is a launch blocker, not a blocker for building auth.

## Alternatives considered

- **Auth.js (NextAuth).** The long-standing default for Next.js; its maintainers have since joined the Better Auth project, which covers passkeys, magic links, account linking and organizations as first-party plugins.
- **Hosted auth (Clerk, Auth0, WorkOS).** Fast to integrate, but candidate identities would live with a third party, costs grow per user, and it adds an external dependency to the NAS deployment.
- **Personal Authentik.** Ruled out by ADR-006.
- **Passwords.** More to secure (hashing, resets, breach exposure) and more friction, for no gain over magic links and passkeys.
- **Blocking work accounts for candidates.** Safer by default, but the choice belongs to the candidate.
- **More providers** (Facebook, X, GitHub). Past four or five buttons, choice slows sign-in and returning users pick a different button, creating duplicate accounts. Each can be added later.
- **An admin email file.** Needs mounting into the container and keeping out of git, without offering more than a list in one variable.

## Consequences

- A migration adds Better Auth's tables (users, sessions, accounts, verification tokens, passkeys) and links `employers` and `candidate_profiles` to users.
- Before acceptance, confirm Better Auth's current support for each piece: the Drizzle adapter with our snake_case casing, the passkey and magic-link plugins, account linking by verified email, unlink protection for the last method, and the organization plugin for employer teams.
- The sign-in providers' developer apps must be registered, and their secrets added to `.env.example` (placeholders) and production.
- Server-side photo blurring before a reveal belongs to ADR-013 and depends on file storage (CLAUDE.md, open question 4).
- ADR-018's employer verification builds on the employer sign-in here.
