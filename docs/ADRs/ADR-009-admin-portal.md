# ADR-009: Admin portal modeled on the jobsquatch admin dashboard

**Status**: Accepted
**Date**: 2026-10-28

## Context

The platform has three roles: employer, candidate and admin. The maintainer already runs an admin dashboard in jobsquatch whose layout and functions work well, and asked that the first version of this one follow it.

## Decision

The admin portal (`src/app/admin/`) starts from jobsquatch's dashboard. It keeps that dashboard's structure, never its data:

- **Dashboard of metric tiles**, grouped into sections. jobsquatch's sections are Core metrics, Activity (24h and 7d windows), Revenue and credits, and Account health (disabled and pending-deletion users). SabbaticalGenie's equivalents (for example, cover roles posted, applications, placements, continuity credits) are chosen when the data model exists.
- **Users table** with per-user actions: Disable, Reset password (sends a reset link; the admin never sees or sets a password), Delete (allowed only once disabled, with a two-click confirm), Export, plus Export CSV for the whole table, and Refresh.
- **Feature flags** entry, linking to Flipt (ADR-008) instead of an in-app flag editor.
- Every admin mutation writes an audit-log entry before it takes effect (jobsquatch's pattern).

## Alternatives considered

- **Designing a new admin from scratch.** No reason to: the jobsquatch layout is proven, and only the metrics differ.
- **An off-the-shelf admin panel.** Another dependency and another auth surface, for a handful of screens.

## Consequences

- How admins are identified depends on the auth decision (open in `CLAUDE.md`). jobsquatch's `ADMIN_EMAILS` allowlist is the fallback.
- Totals that must survive account deletion (revenue, for example) need a carry-over record from the start. jobsquatch learned this after its dashboard shrank when users were deleted.
- The admin portal must never display data ADR-005 forbids storing, and the admin export must leave out fields users were told admins cannot see.
