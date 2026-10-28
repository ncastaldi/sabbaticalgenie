# ADR-018: Employer verification: Standard and Verified

**Status**: Accepted
**Date**: 2026-10-28

## Context

Candidates give a cover-role marketplace their availability, skills and, after a reveal, their identity (ADR-013). A fake employer could harvest that, so employers must prove they are real before candidates see their postings. Candidates face the opposite bar: sign-in is as light as possible (ADR-019).

A company email address alone proves little: anyone can register a domain for a few dollars and receive mail at it. No single cheap check is enough, but several together are. The concept spec's two pricing tiers (section 5), self-serve listings for hiring managers and bulk packages for HR, suggest two matching levels of verification.

## Decision

Employers must create an account and verify a work email. There are two levels.

**Standard**, for every employer (the self-serve buyer):

| Step | Checks | Unlocks |
|---|---|---|
| Sign-up | Work email confirmed by magic link (ADR-019). Free webmail domains are refused (an open-source list such as `free-email-domains`). The domain has MX records and a website that resolves. | Account, drafting cover roles. |
| First publish | Domain registered at least **90 days** ago, from RDAP. Payment through Stripe (ADR-011), which brings Stripe Radar's fraud screening. An admin approves the employer's first cover role. | Publishing cover roles. |

- **Pay, then review.** The employer pays at "Publish"; an admin reviews within a stated time; a rejection refunds automatically. Reviewing before payment would invite free review spam.
- A domain younger than 90 days is not rejected: it goes to the admin queue.

**Verified**, which earns a "Verified employer" badge shown to candidates:

- Either check suffices: a **DNS TXT record** with a platform-issued token on the employer's domain, proving control of the domain itself; or a **business-registry match** (OpenCorporates, SEC EDGAR, a state Secretary of State).
- **Required for enterprise customers** (bulk and annual packages), as part of their onboarding: the platform runs the registry match and helps their IT add the DNS record.
- **Free and self-serve for Standard employers**, offered inside the app as a way to earn the badge.

Also:

- **No negative label.** A posting without the badge shows nothing like "Unverified": every published posting has passed Standard, so the badge is only an extra signal.
- **Work-account sign-in** (Google Workspace, Microsoft Entra; ADR-019) counts toward the sign-up step: the provider asserts the person belongs to that organization's domain.
- **One employer per domain.** Colleagues join by invitation, and only at the verified domain.
- **Re-checks.** DNS TXT records are re-checked monthly. A failure removes the badge and notifies the employer and an admin. Standard status is never revoked automatically; an admin decides.
- **Automate where possible, queue the rest.** MX, webmail and DNS TXT checks run in-process. RDAP (the free, keyless successor to WHOIS, located through IANA's bootstrap file) runs in the background at sign-up. A check that cannot decide (no RDAP server for the TLD, rate limiting, redacted data, an outage) sends the employer to an admin review queue in the admin portal (ADR-009); it never auto-approves. The registry match starts as a manual admin check and is automated later.
- **Behind adapters** (ADR-010): domain intelligence (RDAP, DNS) and business-registry lookups, so a paid data source can replace either without touching domain logic.
- **Not collected:** EINs or other tax identifiers, and SMS verification. Neither is reliably automatable or proves much about a business, and tax identifiers sit uncomfortably close to ADR-005.

## Alternatives considered

- **Company email only.** Too easy to fake with a fresh domain.
- **Three tiers** (sign-up, vetted, verified). Splitting sign-up from vetting added a level employers would have to understand without changing what they can do; drafting before publish covers the gap.
- **Manual review of every employer.** Strong, but does not scale and delays the self-serve listing the concept spec relies on.
- **Charging for the badge.** It mainly protects candidates, so a paywall works against its purpose.
- **A paid business-verification vendor** (e.g. Middesk, Persona KYB). Strong and automated, with per-check cost. Kept behind the registry adapter as the upgrade path.

## Consequences

- Depends on ADR-019 for magic-link and work-account sign-in, and on the email provider (CLAUDE.md, open question 3) for magic links.
- The data model gains employer verification state (level, each check's result and time) and a domain column with a uniqueness constraint, in a new migration.
- The admin portal needs a verification review queue and a first-posting approval queue; ADR-016's moderation flags can feed the latter later.
- The stated review time for a first posting, and the refund flow, need defining with the pricing model (CLAUDE.md, open question 11).
