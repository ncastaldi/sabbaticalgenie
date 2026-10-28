# ADR-017: Jobsquatch as the sole advertising partner

**Status**: Draft
**Date**: 2026-10-28

## Context

The concept spec (section 5) names Jobsquatch as the "native, integrated partner" and the sole advertiser, monetizing the candidate side without third-party ad networks. Jobsquatch is the maintainer's existing product, hosted on the personal Synology setup. ADR-006 requires the business to stay separate from the personal homelab and to depend on none of its services. The spec does not say what "integrated" or "advertiser" means in practice.

## Decision

Proposed boundary until the maintainer defines the partnership:

- **No third-party ad networks or ad trackers**, as the spec says.
- Jobsquatch placements are **first-party content** rendered by this app, not a script or embed that calls Jobsquatch at page load.
- **No candidate data goes to Jobsquatch.** Profiles, search activity and contact details stay here (ADR-005, ADR-013), and no feed or hidden call may carry them.
- Any technical link is an adapter (ADR-010) over a documented interface, and the app works with the adapter off. A feature flag controls it (ADR-008).
- Ads never appear in search results or alter their order (ADR-003) and never use engagement mechanics (ADR-004).

## Alternatives considered

- **Third-party ad network.** Rejected by the spec.
- **No advertising.** Possible, and not ruled out; the spec chooses the partnership as the candidate-side revenue.

## Consequences

- Still open: what Jobsquatch pays, who the advertiser is legally (two businesses, one maintainer), where ads appear, and how the arrangement is disclosed to candidates.
- Whether candidate data may ever be shared with Jobsquatch needs an explicit decision and probably candidate consent; this ADR assumes none.
