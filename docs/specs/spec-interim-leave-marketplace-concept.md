# **Interim Leave Marketplace: Product Specification & Strategy**

Version 13

## **1\. Core Premise**

A specialized, utility-driven talent marketplace connecting employers directly with professionals across all experience levels for fixed-term extended leave coverage (e.g., parental, medical, sabbatical). The platform prioritizes structured timeline search and a candidate-first philosophy, explicitly removing social networking noise to function as a pure transactional utility.

## **2\. The Problem Statement & Market Gap**

When critical employees take extended leave (3–9 months), employers face an operational crisis. The current solutions are fundamentally broken for fixed-term covers:

> * **Internal Redistribution:** Causes team burnout, stalled projects, and secondary resignations.  
> * **General Job Boards (Indeed/LinkedIn):** Built for permanent hiring. Postings attract candidates seeking permanent roles who abandon the interim contract mid-leave when a full-time offer materializes. Search intent is also muddled.  
> * **Traditional Staffing Agencies:** Prohibitively expensive (20–50% markups) and structurally discourage temp-to-perm conversion by charging punitive buyout fees (15–25% of salary).  
> * **Boutique Consultancies:** Highly gatekept; only solve the problem for senior executives, ignoring mid-level and coordinator roles.

## **3\. Value Proposition & Differentiators**

> * **Verified Interim Intent & Continuity Credit:** Candidates explicitly opt into a fixed-term mission. If a candidate drops out within 30 days, the employer receives a 100% repost credit.  
> * **Timeline-Driven Architecture:** Search is based on specific date availability, including knowledge-transfer handover periods.  
> * **Zero Temp-to-Perm Buyout Penalties:** Direct connections with a flat listing fee and absolute freedom to hire the candidate permanently.  
> * **Conversion Badging & Rewards:** Employers who self-report converting an interim worker to permanent status receive a discount on their next listing and earn a "History of Conversion" badge.  
> * **Human-Centric Direct Sourcing (Anti-"AI Slop"):** Explicitly avoids automated application bots, AI resume screeners, and job-scraping.

## **4\. The "Anti-Roadmap" (What We Do NOT Do)**

To maintain a focused operational mandate, the platform explicitly rejects the following:

> * **Employer of Record (EOR) / Payroll Services:** The platform is strictly an introduction/discovery engine; employers hire directly.  
> * **Algorithmic Candidate Scoring / AI Matching:** Initial launch focuses purely on deterministic search. (Note: AI is banned for user-facing generation/matching, but *internal* AI agents will be utilized for backend moderation).  
> * **Open-Ended "Permanent Only" Job Listings:** Every posting must have a defined end date or maximum duration constraint.  
> * **Social Networking Features:** No social feeds, endorsements, or vanity metrics.  
> * **Financial Escrow, Severance Enforcement, or Arbitration:** Worker protection is handled via a Community Code of Conduct rather than financial liability or platform arbitration.

## **5\. Commercial Model & Pricing Strategy**

The pricing architecture aligns with department-level discretionary spending limits.

| Tier | Target Buyer | Pricing Target | Value Focus   |
| :---- | :---- | :---- | :---- |
| Discretionary Self-Serve | Department Hiring Manager | \$199 (30-Day Listing) | Immediate, frictionless coverage payable via corporate credit card without VP approval. |
| Bulk / Annual Packages | HR / Talent Acquisition | Volume Bundles | Predictable recurring leave forecasting, pooled billing, and team-wide savings. |

**Ecosystem Partnerships:** Jobsquatch will serve as the native, integrated partner (the sole "advertiser"), monetizing the candidate side cleanly without third-party ad networks.

## **6\. The Connection Model: Bidirectional Deterministic Search**

The MVP utilizes a transparent, bidirectional discovery engine natively built within PostgreSQL (utilizing pg\_trgm for typo tolerance), rejecting black-box algorithms and minimizing infrastructure complexity.

> * **Objective Presentation:** Search results display unweighted factual fields, sortable by single attributes.  
> * **Candidate Privacy ("Reveal Toggle"):** Candidate privacy is paramount. Profiles in employer search results utilize a "Reveal Toggle," allowing candidates to maintain anonymized public profiles (displaying skills/timeline) while requiring explicit approval before revealing their name, current employer, and contact details.

## **7\. Post-Match Workflow & Communication**

To protect user privacy and simplify the hiring pipeline, the platform manages the initial handshake directly.

> * **In-Platform Messaging (MVP):** Following a double-opt-in connection, employers and candidates communicate via a secure, internal messaging system. This maintains the candidate's privacy shield during initial vetting and prevents email leakage.  
> * **Native Interviewing (Roadmap):** Future iterations will include integrated video/audio interviewing to eliminate the friction of scheduling via external Zoom/Teams links, capturing the entire hiring lifecycle within the platform.  
> * **Calendar Blocking:** When an employer clicks "Mark as Filled," the start date locks in (activating the Continuity Credit), and the corresponding dates are instantly grayed out on the candidate's profile to prevent stale marketplace data.  
> * **Edge Case Governance:** Background check liability, visa/work authorizations, and no-show ("ghosting") bans are explicitly relegated to binding Terms of Service and UI disclaimers rather than automated platform gates.

## **8\. Job Listing Anatomy & Ingestion Architecture**

Every published role requires explicit timeline components (Handover Overlap, Solo Coverage, Return Buffer) and mandatory, visible compensation ranges.

> * **Listing Time Limits:** Listings expire after 30 days or once the Target Handover Date passes, preventing "ghost town" job boards.  
> * **Ingestion Tracking:** ATS drafts route to the parsed manager of record via Just-In-Time Magic Links if the email is unrecognized.

## **9\. Candidate Profile Anatomy (Interim-Specific)**

Engineered specifically for fixed-term coverage, replacing traditional chronological resumes with timeline-driven availability and verified human intent.

> * **Data Ingestion:** Pre-fill via LinkedIn or standard resume.  
> * **Visual Identity & Verification:** Profile photo required (soft UI reminders). Mandatory hand-typed "Coverage Statement" prompt (paste disabled), monitored internally by backend AI auditing.  
> * **Skills Taxonomy (Strict w/ Soft Fallback):** To maintain search integrity, candidates select skills from a pre-defined canonical list, with the ability to suggest new strings for manual admin review. Roadmap integration will sync external certifications (e.g., Coursera, LinkedIn Learning) directly.  
> * **Availability Mechanics:** Explicit calendar schema (mandatory "Available From \[Date\]" to "\[Optional End Date\]").

## **10\. Brand & Domain Strategy**

The brand name remains undecided. The active shortlist contains names that have a clear path to acquisition (globally recognized TLDs, no aftermarket domains).

### **The Full Brand Shortlist (12 Contenders)**

> * **ReliefRole** (Available on .com and .co at standard retail pricing)  
> * **InterimDesk** (Available on .com and .co at standard retail pricing)  
> * **HoldTheFort**  
> * **TideOver**  
> * **BridgeRole**  
> * **Backfill**  
> * **PinchHit**  
> * **The Bullpen**  
> * **MindTheGap**  
> * **SafeHands**  
> * **DepthChart**  
> * **SecondChair**

## **11\. Advisory Review Items**

> * **Go-To-Market (GTM) Strategy:** What is the most viable "Cold Start" acquisition playbook to attract the first 100 high-quality candidates and the first 10 paying employers simultaneously? *(Seeking strategic guidance on two-sided marketplace liquidity).*  
> * **Reputation & Moderation:** What is the best structural mechanism for dispute mitigation in double-blind exit debriefs without unfairly penalizing candidates or forcing the platform to act as a bureaucratic arbitration court?  
> * **Worker Classification Risk:** Will corporate legal departments default to classifying these temporary backfills as short-term direct W-2 employees, or will they aggressively push 1099 independent contractor agreements (and how should the platform guide them)?  
> * **Contract Boilerplates:** Should the platform provide standardized agreement templates (1099/Fixed-Term W2) to ease corporate legal friction, or stay completely out of the hiring paperwork?