# ADR-004: Marketplace scope boundaries

**Status**: Accepted
**Date**: 2026-10-28

## Context

Adjacent products drift into staffing-agency, social-network and job-board territory, and each drift erodes what makes this one useful: a focused tool for finding fixed-term leave cover. These boundaries are recorded as a decision so a feature request can be checked against them, and so changing one requires a new ADR rather than a quiet commit.

## Decision

SabbaticalGenie is **an introduction and discovery engine**. It does not do the following:

1. **No employer-of-record role and no payroll.** Payroll, benefits administration, tax compliance and W-2 liability would turn a software platform into a low-margin staffing agency. Employers hire the candidate onto their own payroll or contract them through their existing vendor-management systems.
2. **No open-ended, permanent-only postings.** Every posting has a defined end date or a maximum duration. A role may convert to permanent later, but it cannot be posted as permanent on day one; otherwise the site becomes another general job board.
3. **No social features.** No feeds, likes, articles, endorsements or public follower counts. Profiles exist only to make a hire.
4. **No escrow and no financial dispute arbitration.** The platform does not mediate wage claims, contract breaches or performance disputes between employer and candidate. The Coverage Continuity Credit (offered when a placed candidate leaves early) is a platform credit, not arbitration.
5. **No algorithmic candidate scoring and no auto-rejection.** See ADR-003 for the search model and the narrow terms under which opt-in matching may be added later.

## Alternatives considered

- **A full staffing-agency model** (employer of record, markup billing). This is the incumbent model the product exists to replace: high markups and temp-to-perm buyout fees.
- **General job board with a "temporary" tag.** This is the failure mode described in the founding brief: stopgap applicants and misread search intent.

## Consequences

- No code under `src/` pays people, holds funds, or arbitrates. Stripe is used only for the platform's own fees (ADR-011).
- The posting model enforces an end date or maximum duration at the schema and validation level.
- Profile and UI design never add engagement mechanics.
