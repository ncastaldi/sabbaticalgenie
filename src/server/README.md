# Server

Domain logic and the boundary to every external service. Code here runs only on the server. It is called from pages, server actions and route handlers in `src/app/`, and never imported by a client component.

## What belongs here

- **Domain modules**: the rules of the marketplace, such as cover-role postings, candidate availability, the two-sided search (ADR-003), and later billing and the Coverage Continuity Credit. One file or folder per concept, named for the concept (`search/`, `postings/`), not for a technical layer.
- **`adapters/`**: one interface per external service, plus the implementation for the vendor currently chosen (ADR-010). Today: `adapters/feature-flags.ts` (Flipt over OFREP, ADR-008) and `adapters/auth.ts` (Better Auth, ADR-019). Coming: email, file storage, payments (Stripe, ADR-011), error tracking and analytics. Several of those vendors are still open questions in `CLAUDE.md`.
- **Composition points** such as `feature-flags.ts` and `auth.ts`, which build an adapter from configuration so the rest of the app imports one function and never a vendor SDK.

## What does not belong here

- Pages, layouts and request parsing. Those belong in `src/app/`.
- Table definitions and migrations. Those belong in `src/db/`.
- Code the browser also needs, such as shared Zod schemas and pure formatting helpers. That goes in `src/lib/`.

## Conventions

- **Adapters hide the vendor.** Nothing outside `adapters/` imports a vendor SDK. Choosing Resend for email, or a storage provider, then changes one adapter file and one composition point, not every caller.
- **Fail closed on flags.** An unknown flag, or an unreachable Flipt, reads as "off".
- **Search is deterministic** (ADR-003). It uses filters, keyword ranking, typo tolerance and a skills taxonomy, and shows results as plain facts. No hidden score is ever shown to employers, and nothing ever auto-rejects a candidate, including the opt-in matching planned for later.
- **Introduction engine only** (ADR-004). No code here pays people, holds money in escrow, or arbitrates disputes.
- Test each module through its public interface, against a real Postgres where it touches the database (see `tests/README.md`).
