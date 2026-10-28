# ADR-015: Coverage Continuity Credit terms and conversion badging

**Status**: Draft
**Date**: 2026-10-28

## Context

ADR-004 and ADR-011 name the Coverage Continuity Credit but leave how it works open. The concept spec (sections 3, 5 and 7) gives working terms, and adds a reward for employers who hire an interim worker permanently. This ADR records those terms so billing can be designed against them. Pricing itself stays open in `CLAUDE.md`.

## Decision

- **Continuity Credit.** If a candidate drops out within **30 days**, the employer receives a **100% repost credit**: a platform credit toward reposting the role, never a cash refund (ADR-004).
- **Activation.** The credit starts when the employer clicks "Mark as Filled", which also locks the start date. The matching dates are then grayed out on the candidate's profile so availability data does not go stale.
- **No temp-to-perm penalty.** The platform charges a flat listing fee and never a buyout or conversion fee. Employers may hire the candidate permanently at any time.
- **Conversion badging.** An employer who **self-reports** converting an interim worker to permanent gets a discount on their next listing and a "History of Conversion" badge.
- **Listing limits.** A listing expires after 30 days or once the Target Handover Date passes, whichever is first. The spec's target price is $199 per 30-day listing, with bulk and annual packages for HR teams.
- Fees and credits are processed through Stripe as in ADR-011.

## Alternatives considered

- **Agency-style conversion fees (15-25% of salary).** The incumbent model the product exists to replace.

## Consequences

- Who decides that a candidate "dropped out", and what evidence is needed, is not recorded in the spec. The platform does not arbitrate (ADR-004), so a rule that needs no judgment is required, such as a candidate-initiated withdrawal in the platform, or the employer's report.
- Conversion is self-reported and gives a discount, so it can be gamed. The spec records no check. A badge must never be shown as a hidden score or ranking factor (CLAUDE.md, scoring section).
- The $199 price, bundle sizes and the value of the conversion discount are targets, not decisions.
- The credit needs a ledger table with idempotent writes, and the admin dashboard counts it (ADR-009).
