# ADR-016: Internal AI moderation, never user-facing AI

**Status**: Draft
**Date**: 2026-10-28

## Context

ADR-003 and ADR-004 rule out algorithmic scoring and "AI matching". The concept spec (sections 4 and 9) draws the line more precisely: AI is banned for user-facing generation and matching, but **internal** AI agents may be used for backend moderation. Its one named use is auditing the candidate's hand-typed Coverage Statement (paste disabled) to verify human intent.

## Decision

- Internal AI may flag content for **human review** by an admin. Permitted inputs are content a user submitted to the platform, such as the Coverage Statement and suggested skill strings.
- Internal AI **never** generates user-facing text, ranks or scores candidates, filters search results, or produces anything an employer sees. It never auto-rejects a candidate (CLAUDE.md constraints).
- The model provider sits behind an adapter (ADR-010) and fails safe: if the provider is unavailable, content goes to the manual review queue rather than being published or blocked.
- Disabling paste in the Coverage Statement field is a deterrent only, not a guarantee, so the audit exists.

## Alternatives considered

- **Human moderation only.** Cheaper to reason about but the spec chooses AI assistance for backend volume.
- **User-facing AI features** (drafting, matching, summaries). Banned by the spec and ADR-003.

## Consequences

- What the audit does on a positive finding is not recorded in the spec. This ADR proposes a flag to a human, never an automatic block, to stay consistent with the no-auto-reject rule. Confirm before building.
- Submitted text goes to an outside model provider. Provider choice, retention terms and whether ADR-005 data (leave reasons, medical details) can reach it must be settled first.
- The admin portal (ADR-009) needs a review queue.
