# ADR-011: Payments through Stripe

**Status**: Accepted
**Date**: 2026-10-28

## Context

The platform charges employers. The Coverage Continuity Credit (a credit when a placed candidate leaves early) implies employer-side billing with credits. The pricing model itself is not yet decided. jobsquatch already uses Stripe (hosted Checkout and webhooks).

## Decision

- **Stripe** is the payment provider, behind a payments adapter (ADR-010).
- Stripe charges only **the platform's own fees** to employers. The platform never moves money between employer and candidate, and holds no escrow (ADR-004).
- Prefer **Stripe-hosted surfaces** (Checkout, Customer Portal), so card data never touches this app.
- **Webhooks are idempotent from day one.** Each processed Stripe event id is recorded in the same transaction as its effect, because Stripe delivers webhooks at least once. jobsquatch shipped without this and had to add it.

## Alternatives considered

- **Other processors (Paddle, Lemon Squeezy).** A merchant of record simplifies sales tax, but jobsquatch's Stripe experience and integration patterns carry over directly.

## Consequences

- Open questions to settle before billing is built: the pricing model, and how the Coverage Continuity Credit is earned, valued and redeemed.
- The Stripe webhook route handler (`src/app/api/`) must be dynamic and excluded from any caching.
