# ADR-005: Data-protection constraints

**Status**: Accepted
**Date**: 2026-10-28

## Context

Every cover role exists because someone is away: often for parental or medical leave. That reason is sensitive for the person on leave, who is not a user of this platform and never consented to being described on it. Candidates' profiles will hold personal data too. Some data is risky enough that the safest design is never to collect it.

## Decision

The application never stores, and never asks for:

1. **Social Security numbers**, in any form, including partial ones.
2. **Medical details**: no diagnosis, condition, treatment, or anything health-related, for anyone.
3. **The reason for a leave.** A cover role describes the role and its coverage window, never why the person it covers is away. Postings have no leave-type field.

Marketing copy may talk about parental, medical and sabbatical cover in general terms. That describes the market, not a specific person.

## Alternatives considered

- **A leave-type field on postings** ("parental", "medical", "sabbatical"). Useful for search and analytics, but it discloses something about an identifiable absent employee. Rejected. Whether employers may *optionally* label a posting (for example "sabbatical cover") is an open question in `CLAUDE.md`, and needs a decision before it is built.
- **Collecting SSNs for identity or background checks.** Out of scope: background checks are the employer's process, under ADR-004.

## Consequences

- `src/db/README.md` lists these as columns that must never exist; a feature that seems to need one requires a new ADR first.
- No page, URL, metadata or email may state or imply a leave reason.
- Free-text fields can still receive this data from users. Detecting or warning about it is future work, not a guarantee this ADR makes.
