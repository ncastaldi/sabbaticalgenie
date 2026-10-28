# ADR-014: In-platform messaging after a double opt-in

**Status**: Draft
**Date**: 2026-10-28

## Context

The concept spec (section 7) wants the platform to manage the first contact between employer and candidate, to protect the candidate's privacy shield (ADR-013) and to prevent email addresses leaking during initial vetting. It lists native video and audio interviewing as a later roadmap item.

## Decision

- After a **double opt-in** (employer and candidate each agree to connect), the two parties communicate through a secure messaging system inside the platform. This is part of the MVP.
- Message content lives in this application's Postgres. Email may be used only to notify a user that a message is waiting, sent through the email adapter (ADR-010), and never carries the other party's address or the message body.
- Native video and audio interviewing is **roadmap only** and out of scope here. Until it exists, parties arrange interviews through the messaging thread.
- Messaging stays a transactional channel for one hire: no group chats, feeds, reactions or presence indicators (ADR-004).

## Alternatives considered

- **Direct email or phone exchange on match.** Rejected by the spec: it removes the candidate's privacy shield.
- **Third-party chat provider.** Not recorded in the spec. It would also have to sit behind an adapter (ADR-010).

## Consequences

- The data model needs connections (the double opt-in), threads and messages.
- Retention, abuse reporting and admin access to threads are open and need a decision before launch. Candidates' and employers' messages are personal data, and free text can contain what ADR-005 forbids.
- Leaving the platform is easier than before once contact details are shared. Whether and when to release them is open.
