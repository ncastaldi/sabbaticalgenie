# ADR-013: Anonymized candidate profiles with a Reveal Toggle

**Status**: Draft
**Date**: 2026-10-28

## Context

The concept spec ([spec-interim-leave-marketplace-concept.md](../specs/spec-interim-leave-marketplace-concept.md), section 6) makes candidate privacy "paramount": many candidates are employed while they look for cover work, and their current employer must not learn of it from a search result. Employer search results therefore need to be useful without identifying the person.

## Decision

- A candidate profile appearing in employer search is **anonymized by default**. It shows the facts search needs: skills, availability window, work arrangement and location at a coarse level.
- A candidate controls a **Reveal Toggle**. Their name, current employer and contact details are shown to an employer only after the candidate explicitly approves that employer.
- Anonymization is enforced on the server. The search query and the response shape for employers never select the hidden fields, rather than hiding them in the UI.
- Revealing follows the double opt-in that ADR-014 uses to open messaging.

## Alternatives considered

- **Fully public profiles.** Rejected by the spec: it exposes job-seeking candidates to their current employers.
- **Identity hidden only in the UI.** Not recorded in the spec; rejected here because a client-side mask leaks through the API response.

## Consequences

- The employer-facing search result is its own Zod contract (ADR-002) with no identifying fields, so adding one is a visible change.
- "Coarse location" and the exact set of fields shown before reveal are not decided. Settle them in the candidate-profile spec before the schema is built.
- Anonymity is only as strong as the profile text. A free-text Coverage Statement or skill suggestion can identify someone; whether to show it before reveal is open.
- Reasons for leave stay out of every profile and posting (ADR-005); this ADR does not change that.
