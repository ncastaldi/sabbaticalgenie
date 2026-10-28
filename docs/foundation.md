# SabbaticalGenie — Foundation
**Status**: Draft v0.1
**Date**: 2026-10-28

This is a founding brief: a record of intent at the moment the project started, not a live status page. Current state lives in `CLAUDE.md`. Don't "correct" this document as the project moves; write an ADR, or a new version of this brief, instead.

---

## The Problem

When a critical employee takes a 3-to-9-month leave (parental, medical or sabbatical), the employer faces an acute operational crisis. The workload does not disappear, but traditional hiring mechanisms are entirely mismatched to a temporary, fixed-term backfill. Today employers cover extended leave in one of four ways, and each fails.

**1. "Suck it up": internal redistribution.** Managers spread the absent employee's workload across the rest of the team. This leads quickly to burnout, stalled projects and, often, secondary resignations. The company trades a short-term budget saving for long-term cultural damage and lost productivity.

**2. General job boards (Indeed, LinkedIn).** HR posts a standard job description with "Temporary" or "Contract" somewhere in the title or text. These platforms are optimized for permanent placement. The postings attract desperate candidates who see the role as a stopgap, and who abandon the contract mid-leave as soon as a permanent offer appears, leaving the employer worse off than before. Search intent is also misread: searching for "parental leave" surfaces companies that *offer* the benefit, not roles that *cover* it.

**3. Traditional staffing agencies (e.g. Robert Half).** The employer pays a high hourly markup for an agency temp. Agencies are prohibitively expensive, often 20% to 50% markups. More critically, they structurally discourage temp-to-perm conversion by charging large buyout penalties (15% to 25% of annualized salary) if the employer wants to keep the person. That friction stops companies using interim cover as a low-risk audition for a future hire.

**4. Boutique leave consultancies (e.g. Mother Cover).** White-glove agencies that match senior executives for parental leave. They are highly gatekept and serve senior roles only. They do nothing for mid-level managers, entry-level coordinators or technical specialists.

The common thread: nothing on the market is built for a fixed-term cover role, for every level of seniority, at a price and with terms that let an employer cover the gap well and keep a good hire.

## The Solution

A specialized, utility-driven talent marketplace that connects employers directly with professionals at every experience level for fixed-term extended-leave cover.

- **Structured timeline search, on both sides.** Employers search for candidates whose availability covers a specific coverage window, and candidates search for cover roles that fit theirs. Search is deterministic, built on dates, skills and location, and every result is explained in plain facts. An opt-in matching feature may come later, but no candidate is ever auto-rejected and no hidden score is ever shown.
- **Fixed-term by design.** Every posting has an end date or a maximum duration. A role may convert to permanent later, without an agency's buyout penalty.
- **Candidate-first and transactional.** No feeds, endorsements or vanity metrics. Profiles exist to make a hire.
- **An introduction engine.** Employers hire the candidate directly, onto their own payroll or through their existing vendor management. A **Coverage Continuity Credit** applies if a placed candidate leaves early, addressing the stopgap-abandonment problem directly.
- **Shape**: a server-rendered web application with three roles: employer, candidate and admin. Public listings are indexable by search engines. The admin portal follows the maintainer's existing jobsquatch dashboard. Stripe handles the platform's own fees. Feature flags (Flipt) let features ship hidden. It runs as one Docker image on the maintainer's Synology NAS behind a Cloudflare Tunnel, kept separate from the personal homelab.

## The User

Two sides, both first-class:

- **Employers**: hiring managers and HR teams who need a critical role covered for a defined window, typically 3 to 9 months, because someone is on extended leave. They need someone who will stay for the whole window, and would like the option to keep a great cover hire.
- **Candidates**: professionals at any level who want fixed-term work and can commit to a coverage window.

The platform is open to everyone. The initial marketing beachhead is **mid-career professionals**, to establish a baseline of high-autonomy, trusted talent. Marketing widens to graduate students and entry-level candidates closer to launch.

## What We Are Not Building

1. **Not an employer of record, and no payroll.** Payroll, benefits, tax compliance and W-2 liability would turn a high-margin software platform into a low-margin staffing agency.
2. **No algorithmic candidate scoring or "AI matching."** AI scoring is opaque, often biased, and contrary to the candidate-first ethos. Hiring managers for critical six-month covers need context, not a black-box percentage. Search is deterministic, and the platform will never auto-reject a candidate. (Opt-in matching may be developed later, on those same terms.)
3. **No open-ended, permanent-only listings.** Allowing them would turn the platform into another Indeed clone and dilute the interim-coverage proposition.
4. **No social feeds, endorsements or vanity metrics.** Social mechanics create noise and engagement farming, and distract from the transactional utility.
5. **No escrow or financial dispute arbitration.** Mediating contract disputes requires heavy legal and support overhead. The Coverage Continuity Credit is offered, but the platform does not involve itself in wage claims, contract breaches or performance arbitration.

Data the platform will never hold: Social Security numbers, medical details, and the reason anyone is on leave.

## Success Metric

Not yet defined — revisit before first release.

## Open Questions

- **Public name.** "SabbaticalGenie" is the working name.
- **Pricing**, and how the Coverage Continuity Credit is earned, valued and redeemed.
- **Opt-in matching**: who opts in, what each side sees, and whether semantic search is used.
- **Optional posting labels**, for example "sabbatical cover", given that leave reasons are never disclosed.
- **Vendors still being researched**: auth, email, file storage, error tracking and event analytics.

The full, current list is in `CLAUDE.md`.

---
*This document is the source of truth for product intent. Architecture and technology decisions live in [docs/ADRs/](ADRs/README.md); this file is about why, not how.*
