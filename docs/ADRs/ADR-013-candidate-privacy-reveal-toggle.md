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
- "Coarse location" and the exact set of fields shown before reveal are not decided. Settle them in the candidate-profile spec before the schema is built. *(Interim, 2026-10-28: see the addendum.)*
- Anonymity is only as strong as the profile text. A free-text Coverage Statement or skill suggestion can identify someone; whether to show it before reveal is open.
- Reasons for leave stay out of every profile and posting (ADR-005); this ADR does not change that.
- Candidates upload their own profile photo (never imported from a sign-in provider; ADR-019). Before a reveal it is shown blurred, and the blurring happens on the server: the original is never sent to an employer's browser, where a CSS blur could be undone. Depends on file storage (CLAUDE.md, open question 4).

## Addendum (2026-10-28): the first data model

The first schema (migration `0001_first_data_model`) was built before the candidate-profile spec, so it takes the most private reading of this ADR as an interim answer:

- **Coarse location is region and country** (`candidate_profiles.region`, `country_code`). No city, postcode or coordinates are stored for candidates. Cover roles do store a city.
- **No identity fields exist yet.** `candidate_profiles` holds only a headline, a summary, accepted work arrangements and coarse location. Name, current employer and contact details arrive with the user model after the auth decision, and the reveal rules here apply to them.
- **Distance search is deferred.** It needs geocoding, which will be a new adapter (ADR-010). Until then location is matched exactly.

The candidate-profile spec can still widen or change any of this, through a new migration.
