# Request

Build the OUEIN marketing website using the existing HTML prototype in this folder 
R:\FADI\Startup\OUEIN\Projects\smile-web\ouein-landing-page-prototype
as the visual reference.

The current prototype has good UI and content, but it must be rebuilt using the approved architecture principles and quality attributes.

The site should explain OUEIN's product and allow dental practices to apply for the founding pilot.

Use the prototype as design input, not production code.

# Clarifications

## Round 1 — Analyst
**Q1:** What are the launch success measures for this version (e.g., pilot applications/month, visitor-to-application conversion rate, bounce rate, time on page)?
**A1:** All the e.g , as well this applications/week not month

**Q2:** What exact scope must be included in v1 (required pages/sections and the full pilot application flow, including required fields and submission outcome)?
**A2:** It should built as the prototype exact with all it's features and functionalities

**Q3:** What data/privacy boundaries apply to pilot applications (allowed collected data, consent text requirements, retention/processing expectations, and any legal/compliance constraints)?
**A3:** the data will be added by the clinicks , so no consent they fill there data by therown, and the application is for clinics contact data no any patience data

## Round 2 — Rejection
**Trigger:** REJECT 001-ouein-marketing-website: include persistent application storage and export (CSV/Excel) for OUEIN team operations, with clear retrieval/reporting flow

## Round 3 — Rejection
**Trigger:** REJECT 001-ouein-marketing-website: docs/decisions is empty, so the Architect did not write the draft ADRs its contract requires for the stack, PostgreSQL and Prisma, the persistence boundary, anti-spam and operations access control. T001 also assigns ADR creation to the Developer, who is forbidden to edit ADRs. Architect: write the proposed ADRs and make sure every implementation-critical decision is also stated in plan.md. Planner: remove the ADR task from the Developer's work, and list any human-owned prerequisite explicitly, such as the database host and credentials.

## Round 4 — Correction
**Trigger:** Treat this as both a feature correction and a reusable workflow requirement.

For this feature:
- Local: automated PostgreSQL through Docker Compose.
- Test: isolated disposable PostgreSQL.
- Production: real managed PostgreSQL, currently Azure Database for PostgreSQL.
- Non-technical onboarding: one setup command, then one development command.

For the general workflow:
Architect must define an Environment and Onboarding Strategy whenever a feature depends on databases, queues, storage, external APIs, credentials, or other infrastructure.

The strategy must cover:
1. automated local setup
2. isolated testing
3. controlled production provisioning
4. secret management
5. migrations and deployment
6. backup/recovery when relevant
7. one-command onboarding
8. human authorization for paid or consequential resources

Planner must create prerequisite tasks for that strategy before dependent feature tasks.

Do not hardcode PostgreSQL, Docker, Prisma, Azure, or any provider into the general workflow. Those are feature-specific architecture decisions.

## Round 5 — Correction
**Trigger:** Do not resume T007 with a manually entered DATABASE_URL.

The approved architecture must support both:

1. Local and test environments
   - Automated PostgreSQL setup using Docker Compose.
   - One onboarding command for non-technical contributors.
   - Separate disposable test database.
   - Automated Prisma migrations and connection verification.
   - Local and test environments must never connect to production by default.

2. Production environment
   - A real managed PostgreSQL database.
   - Repeatable, controlled production provisioning.
   - Production DATABASE_URL stored in protected deployment configuration, never committed to Git.
   - Production migrations executed through an approved deployment process.
   - Backup, recovery, encrypted connectivity, logging, and least-privilege access included in the architecture.
   - Production resource creation requires explicit human authorization.

Required contributor experience:
- Install Docker Desktop once.
- Clone the repository.
- Run one setup command.
- Run one development command.
- No manual DATABASE_URL creation or Prisma commands.

## Round 6 — Merge Decision Not Accepted
**Trigger:** HUMAN MERGE DECISION for 001-ouein-marketing-website: NOT ACCEPTED. Do not merge.

Finding: the public page was built from the spec's paraphrased requirements, not
from ouein-landing-page-prototype/index.html. Copy was rewritten, whole components
are missing, and the design tokens were not applied. request.md Round 1 A2 already
requires an EXACT rebuild. Route as a product requirement gap: Analyst -> Architect
-> Planner -> my reapproval -> build. Preserve all REVIEWED backend, database,
export, auth, validation and onboarding work.

METHOD (mandatory): this is a mechanical port, not a redesign.
1. Copy all prototype CSS verbatim (keyframes, .ou-* classes, reduced-motion
   rules, focus, details/summary rules) into the app stylesheet.
2. Extract all prototype copy verbatim into one content module. No paraphrasing.
   Brand is "Ouein", not "OUEIN".
3. Port each section from index.html to a React component, preserving every
   style value. Each component cites its index.html line range.
4. Port the script: pause/play, Web Audio sync to the progress animation, form
   submit/error/success/reset. Keep the existing validation and API logic.
5. Load Space Grotesk, Inter and IBM Plex Mono. Set body #FAFBF9 / #16232B,
   line-height 1.6, 1200px max width. Use 4px corners; remove rounded-xl/2xl.
6. Copy ouein-loop.m4a and favicon.svg into public/. Do not reference the
   prototype folder at runtime.

MUST RESTORE (all currently missing or changed):
- Header with logo, nav, Apply pill (render it on the page).
- Hero right card with animated smile curve, legend, chips, review row; full hero copy.
- Every section eyebrow.
- Gap: three icon cards. Section top/bottom borders on muted sections.
- How it works: full 28s scene exactly as index.html lines 187-235 (captions,
  camera/clock/check, flash, curves, end card, stage labels, bottom progress,
  pause button, sound button with icons), three columns, eight chips.
  Use the prototype keyframe percentages, not derived timing.
- Example: prototype legends and consent footnote.
- Why: prototype copy and the brand card.
- Pilot: two cards, CTA, privacy note link, prototype copy.
- Privacy: split layout, three icon rows, prototype copy including HIPAA/BAA statements.
- FAQ: all six questions in prototype order and wording; two-column layout.
- Apply: two columns, prototype intro and numbered steps, white form card, lock
  privacy box, prototype labels/order/placeholder/option text, maxLength values,
  "Apply for the pilot" button with arrow, prototype error box style, and the
  success panel ("Thank you - application received.", "Submit another response",
  focus to heading). Show the patient-data notice once.
- Footer and page metadata (title, description, theme-color) as in the prototype.

APPROVED REPLACEMENTS (inside the prototype layout only): finalized contact email,
pilot terms and post-pilot terms in place of the bracketed placeholders.
BEFORE/AFTER IMAGES: [use the prototype's dashed placeholder frames until I supply
real consented photos]  <- my decision
PRIVACY POLICY LINK: [keep in footer only]  <- my decision
Anything else that differs needs my explicit APPROVED_DEVIATION.

BUGS TO FIX:
- Role/volume options must show human-readable prototype labels, not raw codes.
- Remove the "marked with *" text or make it true; follow the prototype.
- Remove dead ApplySection from public-sections.tsx.
- Fix cramped How-it-works text on mobile.
- Correct PM-014: the current images are illustrations, not licensed photos.
  Evidence claims must be verifiable.

VERIFICATION (required before Reviewer):
- Serve the prototype and the app; capture full-page screenshots of both at
  1366x768 and 390x844 with fonts loaded and animations paused at the same frame.
- Produce side-by-side images per section and a list of every remaining difference.
- Also verify: animation sequence at 0s/5s/10s/15s/20s/25s, pause/play, sound
  toggle, reduced motion, FAQ open/close, form error and success states.
- DOM presence and element counts are not evidence of visual parity.

GATE: do not enter AWAITING_MERGE until every difference is fixed or approved by
me, and I type: ACCEPT VISUAL 001-ouein-marketing-website

No enhancements in this pass. Exact reproduction first.

## Round 7 — Rejection
**Trigger:** REJECT 001-ouein-marketing-website: Round 6 planning is substantially correct
and the mechanical-port scope is approved in principle, but two verification gaps
must be fixed before I approve execution.

1. Add objective visual-difference verification.

T036 currently requires prototype/app screenshots, side-by-side artifacts and a
difference ledger, but this can still pass based on subjective interpretation.

For the same stabilized prototype/app renders at 1366x768 and 390x844:
- capture the prototype baseline
- capture the implementation
- produce an automated visual/pixel diff
- produce a difference image
- record the quantitative difference result
- use masking/tolerance only for explicitly documented nondeterministic rendering
- keep human visual acceptance as the final authority

Each major section must have corresponding comparison evidence.

Do not allow an agent-written MATCHED status or DOM presence to substitute for
actual image comparison.

2. Apply fail-fast validation ordering to Round 6 implementation tasks.

Before expensive E2E/browser parity execution, run applicable cheaper gates in
this order:

- repository/dependency sanity
- lint/static analysis
- typecheck
- focused unit tests
- integration tests
- E2E/visual parity
- production build at final integrated verification

When one defect pattern is found, perform a bounded search for equivalent
instances across the affected parity scope before continuing, rather than fixing
only the first occurrence.

Update Architect and Planner artifacts only as necessary. Preserve all existing
Round 6 mechanical-port requirements, the ACCEPT VISUAL gate, and T001-T028
reviewed backend/infrastructure work.

Return with new plan/tasks hashes for approval.
