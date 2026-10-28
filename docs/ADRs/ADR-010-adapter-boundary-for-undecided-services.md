# ADR-010: An adapter boundary for external services, with several vendors undecided

**Status**: Accepted
**Date**: 2026-10-28

## Context

Several external services were still undecided at project start:

- **Auth**: open. It will not be the maintainer's personal Authentik (business separation, ADR-006).
- **Email**: Resend is the leaning; more research first.
- **File storage**: open, pending a comparison of pricing, features, and pros and cons.
- **Error tracking**: Sentry is the leaning; more research first.
- **Analytics**: Cloudflare Web Analytics covers traffic; event and funnel analytics (PostHog or Plausible, for example) are still to be researched.

Work on the product should not wait on these choices, and none of them should be hard to reverse.

## Decision

Every external service sits behind an interface in `src/server/adapters/`, with one implementation per chosen vendor and one composition point that builds it from configuration. Nothing outside `adapters/` imports a vendor SDK. The pattern is accepted now; each vendor choice gets its own ADR when it is made.

The first adapter, feature flags (ADR-008), is the reference: an interface (`FeatureFlags`), a vendor implementation (`createFliptFeatureFlags`), a composition point (`src/server/feature-flags.ts`), and tests that fake the vendor at the network edge.

## Alternatives considered

- **Pick every vendor now.** Several would be guesses, made before the research the maintainer asked for.
- **Call vendor SDKs directly and refactor later.** Every caller then knows the vendor, which makes switching expensive in exactly the areas still being researched.

## Consequences

- Choosing a vendor is a change to one adapter file and one composition point, plus an ADR.
- Adapters fail safely when their service is down, in the way each feature requires; flags fail closed, for example.
- Auth is the one adapter that shapes many screens. It should be decided before the first signed-in feature is built.
