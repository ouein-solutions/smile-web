# Feature Specification: OUEIN Marketing Website

**Feature Branch**: `001-ouein-marketing-website`  
**Created**: 2026-11-08  
**Status**: Draft  
**Input**: `specs/001-ouein-marketing-website/request.md` (including Clarifications Round 1, Round 2-5 correction notes, and Round 6 authoritative merge rejection/method)

## Readiness

| Element | Status | Notes |
|---|---|---|
| Problem | Clear | Human merge decision was NOT ACCEPTED because current public page diverges from prototype baseline and required exact rebuild method. |
| Users | Clear | Dental practice decision-makers are primary users; OUEIN operations users consume submitted applications. |
| Goal | Clear | Explain OUEIN and convert qualified practices into pilot applications that OUEIN can retrieve and report on. |
| Owner | Clear | OUEIN business owner/requester. |
| Success | Partial | Success measure categories are confirmed; numeric targets are not yet provided. |
| Scope | Clear | Exact mechanical rebuild of prototype user-facing experience plus preserved reviewed backend/database/export/auth/validation/onboarding capabilities. |
| Exclusions | Clear | No patient data collection; no prototype source-code reuse as production code; no enhancements in correction pass. |
| Data | Clear | Clinic/business contact and application data only. |
| Consumer | Clear | Visitor consumes marketing content; OUEIN operations consumes stored applications and reports. |
| Completion | Clear | Outcome completes only when submitted applications remain durably available for authorized operations retrieval/export and every visual/interaction difference is fixed or explicitly approved by required human phrase. |
| Failure and recovery | Clear | Submission/retrieval/export failures require clear feedback and retry path. |
| Constraints | Clear | Round 6 method is mandatory: mechanical port from prototype artifacts with explicit allowed replacements/deviations only. |
| Dependencies | Clear | Product gap routing is mandatory (Analyst -> Architect -> Planner -> human reapproval -> build), and merge gate requires explicit human acceptance phrase. |

## Problem
Human merge review for this feature was explicitly marked **NOT ACCEPTED** because the current public page was built from paraphrased requirements rather than `ouein-landing-page-prototype/index.html`; copy was rewritten, components are missing, and prototype design tokens were not applied. The specification must now define an exact mechanical rebuild from prototype artifacts while preserving already reviewed backend/database/export/auth/validation/onboarding outcomes so the business can ship prototype-faithful marketing and still retain operational intake/reporting usability.

## Users and Stakeholders
- **Primary user**: Dental practice decision-maker evaluating whether to join the founding pilot.
- **Secondary user**: Dental practice representative submitting pilot application details.
- **Operational user**: Authorized OUEIN operations user reviewing and exporting submitted applications.
- **Business owner**: OUEIN leadership responsible for pilot intake outcomes and follow-up.
- **Outcome consumer**: OUEIN operations and leadership consuming application records and exports for pipeline reporting and action.

## Goal
Deliver an exact, testable mechanical rebuild of the approved prototype marketing experience (with only explicitly approved replacements/deviations), while preserving reviewed pilot intake persistence/retrieval/export capabilities used by OUEIN operations.

## Outcome Closure

| Goal | Trigger | Processing | Usable result | Consumer | Failure and recovery | Success evidence |
|---|---|---|---|---|---|---|
| Educate and qualify visitors | Visitor lands on the site and navigates sections | Present prototype-fidelity marketing content and interactions | Visitor understands value proposition, pilot fit, and next step | Dental practice decision-maker | If content cannot be accessed or navigated, visitor abandons; site must keep core navigation and section access usable | Visitor can reach and read all required sections and eligibility context |
| Capture pilot applications | Visitor submits completed pilot form | Validate required fields and process submission | Durable application record is created and confirmation is shown | Dental practice applicant and OUEIN operations | On failure, clear error is shown and entered values are retained for retry | Successful submission produces visible confirmation and later retrievable record |
| Enable operations follow-through | Authorized operations user needs to review/report applications | Retrieve stored applications and support filtered/full exports | Operations user can view records and export CSV/Excel reports aligned to retrieved data | OUEIN operations and leadership | If retrieval/export fails, user receives clear failure feedback and can retry | Retrieved records and exported reports are available and consistent |

## Scope and Exclusions

### In Scope
- Exact mechanical rebuild of visitor-facing experience from `ouein-landing-page-prototype/index.html` and prototype assets baseline, with no paraphrased copy and no redesign.
- Pilot application form flow for clinic/business contact data.
- Durable retention of submitted applications.
- Authorized operations retrieval flow for submitted applications.
- CSV and Excel export of full or filtered application sets with report context.
- Full parity-matrix resolution before merge readiness: each baseline item must be `MATCHED` or `APPROVED_DEVIATION` with explicit human approval reference.
- Preserve already reviewed backend, database, export, auth, validation, and onboarding behavior in this correction pass.

### Exclusions
- Reusing prototype source files as production code.
- Collecting patient data, patient media, or health information.
- Building non-marketing product workflows.
- Adding new visitor-facing capabilities outside confirmed prototype scope.
- Enhancements or redesign during this correction pass (exact reproduction first).

### Ownership Boundaries
- This feature includes marketing-site capabilities required to complete pilot intake and operations retrieval/export outcomes.
- It does not define or replace the separate core product application domain.

## User Stories
1. As a dental practice decision-maker, I want to review OUEIN’s offering and pilot fit quickly, so that I can decide whether to apply.
2. As a dental practice representative, I want to submit a pilot application and receive clear feedback, so that I know my request was received.
3. As an OUEIN operations user, I want submitted applications to remain retrievable over time, so that I can review and follow up.
4. As an OUEIN operations user, I want to export full or filtered application data in common report formats, so that I can share and track pilot pipeline activity.
5. As an OUEIN release approver, I want explicit prototype-parity evidence and resolved dispositions for every baseline item, so that no silent deviation ships.

## Functional Requirements
- **FR-001**: The feature MUST provide a visitor-facing marketing experience that is faithful to the authoritative prototype baseline (`index.html`, `README.md`, and referenced assets) for section structure, order, and business messaging intent.
- **FR-002**: The feature MUST provide clear pilot eligibility/fit context and an application call-to-action for dental practices.
- **FR-003**: The feature MUST provide a pilot application form that captures only the defined clinic/business contact inputs in the canonical validation contract, including anti-spam handling rules.
- **FR-004**: The feature MUST provide immediate, accessible client-side feedback for missing or invalid user input before submission, with field-specific, user-correctable guidance.
- **FR-005**: On valid submission, the feature MUST create a durable application record and present immediate success feedback to the submitter.
- **FR-006**: On submission failure, the feature MUST provide clear error feedback and preserve user-entered values for retry.
- **FR-007**: The feature MUST explicitly communicate that patient data must not be submitted in this flow.
- **FR-008**: Submitted application records MUST be accessible only to authorized OUEIN operations users.
- **FR-009**: The feature MUST provide an operations retrieval view listing stored applications with at least submission timestamp, practice identity, and contact details.
- **FR-010**: The retrieval view MUST support narrowing records by date range and by application status, and MUST support basic record search.
- **FR-011**: The feature MUST provide export of either full or currently filtered application records in CSV and Excel formats.
- **FR-012**: Each generated export MUST include generation timestamp and filter context (or explicit no-filter context) and MUST match the source retrieved records.
- **FR-013**: The server-side validation contract MUST be authoritative for submission acceptance, use the same field definitions as the client-facing validation rules, and apply normalization consistently.
- **FR-014**: The submission API MUST reject unknown fields and malformed payloads deterministically, without silently accepting or coercing unsupported input.
- **FR-015**: UI validation feedback and API validation errors MUST remain semantically consistent so that the same invalid condition maps to the same correction guidance.
- **FR-016**: Round 6 in `request.md` is authoritative for this correction pass and MUST be implemented as a product requirement gap using the mandatory route `Analyst -> Architect -> Planner -> human reapproval -> build`.
- **FR-017**: This correction pass MUST perform an **EXACT rebuild** from `ouein-landing-page-prototype/index.html` and prototype assets as a mechanical port, not a redesign.
- **FR-018**: The implementation MUST copy prototype CSS behavior and design primitives verbatim into app styles, including keyframes, `.ou-*` classes, reduced-motion rules, focus behavior, and `details/summary` rules.
- **FR-019**: The implementation MUST extract prototype copy verbatim into a single content module; copy paraphrasing is not allowed, and brand casing in that copy MUST be `Ouein`.
- **FR-020**: The implementation MUST port each section from `index.html` preserving style values, and each resulting section component MUST cite its `index.html` line range.
- **FR-021**: The implementation MUST port script behaviors for pause/play, Web Audio sync to progress animation, and form submit/error/success/reset while keeping existing validation and API logic.
- **FR-022**: The implementation MUST load `Space Grotesk`, `Inter`, and `IBM Plex Mono`; set body background/text colors to `#FAFBF9` / `#16232B`; use line-height `1.6`; enforce `1200px` max width; and use `4px` corners (removing `rounded-xl/2xl` style treatment).
- **FR-023**: The implementation MUST copy `ouein-loop.m4a` and `favicon.svg` into `public/` and MUST NOT reference the prototype folder at runtime.
- **FR-024**: The rebuilt page MUST restore all Round 6 missing/changed UI requirements: header (logo/nav/apply pill rendered), hero right card and full hero copy, every section eyebrow, gap icon cards with muted section borders, full how-it-works 28s scene and controls/chips/columns, prototype legends and consent footnote in example section, prototype why section copy and brand card, pilot two-card layout with CTA and privacy-note link and prototype copy, privacy split layout with three icon rows and prototype HIPAA/BAA copy, FAQ six questions in prototype order/wording with two-column layout, apply two-column layout and prototype form labels/order/placeholders/options/maxLength/button/error/success behavior including heading focus and single patient-data notice, plus footer and page metadata (title/description/theme-color) as in prototype.
- **FR-025**: Only these replacements/deviations are pre-approved inside the prototype layout: finalized contact email, finalized pilot terms/post-pilot terms replacing bracketed placeholders, before/after section uses prototype dashed placeholder frames until consented photos are supplied, and privacy policy link remains in footer only.
- **FR-026**: Any difference not covered by FR-025 MUST be treated as a deviation requiring explicit human `APPROVED_DEVIATION` before release.
- **FR-027**: The correction pass MUST fix Round 6 listed defects: role/volume options display human-readable prototype labels (not raw codes), "`marked with *`" text is removed or made true per prototype, dead `ApplySection` is removed from `public-sections.tsx`, how-it-works mobile text spacing is corrected, and PM-014 evidence language distinguishes illustrations from licensed photos with verifiable claims.
- **FR-028**: Required verification evidence before Reviewer MUST include full-page screenshots of prototype and app at `1366x768` and `390x844` with fonts loaded and animations paused at same frame, side-by-side per-section comparisons, and a list of every remaining difference.
- **FR-029**: Required verification MUST also cover animation sequence checkpoints (`0s/5s/10s/15s/20s/25s`), pause/play control, sound toggle, reduced motion behavior, FAQ open/close, and form error/success states.
- **FR-030**: DOM presence and element counts MUST NOT be used as visual parity evidence.
- **FR-031**: Release workflow MUST NOT return to `AWAITING_MERGE` until every difference is fixed or explicitly approved by the human owner using the exact phrase `ACCEPT VISUAL 001-ouein-marketing-website`.
- **FR-032**: This pass MUST prioritize exact reproduction first and MUST NOT add enhancements.
- **FR-033**: Reviewed backend/database/export/auth/validation/onboarding capabilities from prior accepted rounds MUST remain preserved and operational through this correction pass.

## Round 6 Authoritative Product Requirement Text (Verbatim)

The following lines are copied from `request.md` Round 6 and are binding for this correction pass:

- `METHOD (mandatory): this is a mechanical port, not a redesign.`
- `Copy all prototype CSS verbatim (keyframes, .ou-* classes, reduced-motion rules, focus, details/summary rules) into the app stylesheet.`
- `Extract all prototype copy verbatim into one content module. No paraphrasing. Brand is "Ouein", not "OUEIN".`
- `Port each section from index.html to a React component, preserving every style value. Each component cites its index.html line range.`
- `Port the script: pause/play, Web Audio sync to the progress animation, form submit/error/success/reset. Keep the existing validation and API logic.`
- `Load Space Grotesk, Inter and IBM Plex Mono. Set body #FAFBF9 / #16232B, line-height 1.6, 1200px max width. Use 4px corners; remove rounded-xl/2xl.`
- `Copy ouein-loop.m4a and favicon.svg into public/. Do not reference the prototype folder at runtime.`
- `MUST RESTORE (all currently missing or changed):`
- `Header with logo, nav, Apply pill (render it on the page).`
- `Hero right card with animated smile curve, legend, chips, review row; full hero copy.`
- `Every section eyebrow.`
- `Gap: three icon cards. Section top/bottom borders on muted sections.`
- `How it works: full 28s scene exactly as index.html lines 187-235 (captions, camera/clock/check, flash, curves, end card, stage labels, bottom progress, pause button, sound button with icons), three columns, eight chips. Use the prototype keyframe percentages, not derived timing.`
- `Example: prototype legends and consent footnote.`
- `Why: prototype copy and the brand card.`
- `Pilot: two cards, CTA, privacy note link, prototype copy.`
- `Privacy: split layout, three icon rows, prototype copy including HIPAA/BAA statements.`
- `FAQ: all six questions in prototype order and wording; two-column layout.`
- `Apply: two columns, prototype intro and numbered steps, white form card, lock privacy box, prototype labels/order/placeholder/option text, maxLength values, "Apply for the pilot" button with arrow, prototype error box style, and the success panel ("Thank you - application received.", "Submit another response", focus to heading). Show the patient-data notice once.`
- `Footer and page metadata (title, description, theme-color) as in the prototype.`
- `APPROVED REPLACEMENTS (inside the prototype layout only): finalized contact email, pilot terms and post-pilot terms in place of the bracketed placeholders.`
- `BEFORE/AFTER IMAGES: [use the prototype's dashed placeholder frames until I supply real consented photos]  <- my decision`
- `PRIVACY POLICY LINK: [keep in footer only]  <- my decision`
- `Anything else that differs needs my explicit APPROVED_DEVIATION.`
- `BUGS TO FIX:`
- `Role/volume options must show human-readable prototype labels, not raw codes.`
- `Remove the "marked with *" text or make it true; follow the prototype.`
- `Remove dead ApplySection from public-sections.tsx.`
- `Fix cramped How-it-works text on mobile.`
- `Correct PM-014: the current images are illustrations, not licensed photos. Evidence claims must be verifiable.`
- `VERIFICATION (required before Reviewer):`
- `Serve the prototype and the app; capture full-page screenshots of both at 1366x768 and 390x844 with fonts loaded and animations paused at the same frame.`
- `Produce side-by-side images per section and a list of every remaining difference.`
- `Also verify: animation sequence at 0s/5s/10s/15s/20s/25s, pause/play, sound toggle, reduced motion, FAQ open/close, form error and success states.`
- `DOM presence and element counts are not evidence of visual parity.`
- `GATE: do not enter AWAITING_MERGE until every difference is fixed or approved by me, and I type: ACCEPT VISUAL 001-ouein-marketing-website`
- `No enhancements in this pass. Exact reproduction first.`

## Canonical Pilot Application Field Validation Contract

The following contract is authoritative for v1 pilot-application input handling.

| Field | Required vs optional | Trimming / normalization | Min / max length | Semantic validity | Character / value policy (business-justified) |
|---|---|---|---|---|---|
| Contact person name (`name`) | Required | Trim leading/trailing whitespace; collapse repeated internal spaces | 2 / 120 | Must identify a person; cannot be blank after trim | Allow letters (all scripts), spaces, apostrophe, hyphen, period; reject control characters and markup delimiters |
| Clinic/practice name (`practice`) | Required | Trim leading/trailing whitespace; collapse repeated internal spaces | 2 / 160 | Must identify a clinic/practice/business | Allow letters, numbers, spaces, and business punctuation (`& . ' - / ( )`); reject control characters and markup delimiters |
| Work email (`email`) | Required | Trim whitespace; normalize domain portion to lowercase | 6 / 254 | Must be syntactically valid email and contain one mailbox + domain structure | Allow standard email characters; reject spaces and control characters |
| Phone (`phone`) | Not accepted in v1 (must be absent) | N/A for v1 | N/A for v1 | Any provided value is treated as unsupported input for v1 | Rejected as unknown field unless a future approved scope change introduces it |
| Website honeypot (`website`) | Optional hidden anti-spam field | Trim whitespace | 0 / 2048 | Empty means normal processing; non-empty indicates likely bot activity | No business content restrictions; if non-empty, submission is treated as spam and not stored |
| Location/address (`location`) | Optional | Trim leading/trailing whitespace; collapse repeated internal spaces | 0 or 2 / 120 when provided | Must represent clinic location context (for example city/state or equivalent) when present | Allow letters, numbers, spaces, comma, period, apostrophe, hyphen, slash, hash; reject control characters and markup delimiters |
| Role/title (`role`) | Required | Trim whitespace | Enumerated token length | Must be one of the approved role options (`owner`, `associate`, `manager`, `other`) | Closed enumeration only |
| Optional role title detail (`roleTitle`) | Not accepted in v1 (must be absent) | N/A for v1 | N/A for v1 | Unsupported unless a future approved scope change introduces it | Rejected as unknown field in v1 |
| Notes/message (`notes`) | Optional | Trim leading/trailing whitespace; preserve intended internal line breaks/content | 0 / 2000 | Optional business context only; must not include patient data | Allow normal written language and punctuation; reject control characters that are not user-entered text formatting |
| Monthly consult volume (`volume`) | Optional | Trim whitespace | Enumerated token length | If provided, must match approved ranges (`1-5`, `6-15`, `16-30`, `30+`) | Closed enumeration plus empty value |
| Consent/acknowledgement payload field (`consent`, `ack`, or similar) | Not accepted as editable payload input in v1 (must be absent) | N/A for v1 | N/A for v1 | V1 relies on visible informational notice rather than submitted consent field | Rejected as unknown field unless future approved scope adds explicit consent capture |

## Prototype Parity Baseline and Dispositions

Authoritative parity source for this correction pass is exactly `ouein-landing-page-prototype/index.html` plus prototype assets required by that baseline (`ouein-landing-page-prototype/assets/*`, including `ouein-loop.m4a` and `favicon.svg`) and supporting prototype notes in `ouein-landing-page-prototype/README.md`.

- Baseline authority is mechanical: rebuild from prototype artifacts first, not paraphrased interpretation.
- Approved replacements are limited to finalized contact email and finalized pilot/post-pilot terms replacing bracketed placeholders.
- Human-approved temporary media decision is fixed for this pass: before/after uses prototype dashed placeholder frames until consented photos are supplied.
- Human-approved privacy-link decision is fixed for this pass: privacy policy link remains in footer only.
- Any additional difference from prototype baseline requires explicit `APPROVED_DEVIATION`.
- Release gate remains blocked unless each parity item is resolved as `MATCHED` or explicit `APPROVED_DEVIATION` and the human types `ACCEPT VISUAL 001-ouein-marketing-website`.

## Acceptance Criteria
- **AC-001 (FR-001)**: Given a first-time visitor, when they navigate the page, then they can access all required prototype-fidelity sections and core messaging intent.
- **AC-002 (FR-001)**: Given a visitor using section navigation links, when a section link is selected, then the corresponding section is reached.
- **AC-003 (FR-002)**: Given a visitor evaluating pilot participation, when they read pilot content, then eligibility/fit context and application next steps are visible.
- **AC-004 (FR-003, FR-004)**: Given a visitor enters missing or invalid values, when they interact with affected fields or attempt submission, then immediate accessible feedback identifies each failing field and required correction before submission is sent.
- **AC-005 (FR-005)**: Given a visitor submits valid required information, when processing succeeds, then success feedback is shown and the submission becomes retrievable to authorized operations users.
- **AC-006 (FR-006)**: Given submission processing fails, when the visitor retries, then the form retains previously entered values and displays clear retry guidance.
- **AC-007 (FR-007)**: Given a visitor is in the apply flow, when they review form instructions, then patient data exclusion is explicitly stated.
- **AC-008 (FR-008, FR-009)**: Given an unauthorized user attempts operations retrieval access, when access is attempted, then application records are not exposed.
- **AC-009 (FR-009)**: Given authorized operations access and at least one stored application, when the retrieval view opens, then stored records display required summary fields.
- **AC-010 (FR-010)**: Given authorized operations access, when date range/status/search criteria are applied, then only matching records are shown.
- **AC-011 (FR-011, FR-012)**: Given authorized operations access, when export is requested for full or filtered records, then CSV and Excel outputs are available and correspond to the same record set shown in retrieval.
- **AC-012 (FR-012)**: Given an export is generated, when the report is opened, then generation timestamp and filter context (or explicit no-filter context) are present.
- **AC-013 (FR-006, FR-010, FR-011)**: Given a temporary retrieval or export failure, when the operation fails, then clear failure feedback and a retry path are provided.
- **AC-014 (FR-003, FR-013)**: Given any field covered by the canonical validation contract, when boundary and normalization variants are submitted, then acceptance/rejection behavior and stored normalized values follow the contract exactly.
- **AC-015 (FR-003, FR-013)**: Given the honeypot `website` field is non-empty, when submission is processed, then no durable application record is created while user-facing response behavior follows the anti-spam disposition.
- **AC-016 (FR-014)**: Given a payload includes unsupported field keys (including `phone`, `roleTitle`, and consent/ack keys in v1), when submission is attempted, then the request is rejected as unknown-field input and no record is created.
- **AC-017 (FR-014)**: Given a malformed payload (for example non-object payload shape or invalid serialization), when submission is attempted, then the request is rejected with deterministic error semantics and no record is created.
- **AC-018 (FR-015)**: Given the same validation failure is encountered through UI interaction and direct API submission, when error output is reviewed, then correction intent is consistent across both channels.
- **AC-019 (FR-016, FR-017)**: Given Round 6 correction evidence is reviewed, when scope compliance is checked, then the implementation is explicitly treated as a product requirement gap and mechanical rebuild from `ouein-landing-page-prototype/index.html` and baseline assets (not a redesign).
- **AC-020 (FR-018, FR-022)**: Given style and design-token verification is executed, when compared against prototype styles, then required CSS primitives are present verbatim, required fonts are loaded, body colors are `#FAFBF9`/`#16232B`, line-height is `1.6`, max width is `1200px`, and rounded-xl/2xl treatment is absent.
- **AC-021 (FR-019)**: Given copy verification is executed, when sections are compared against prototype source text, then copy matches verbatim (no paraphrasing) and brand casing is `Ouein`.
- **AC-022 (FR-020, FR-024)**: Given section-by-section parity review is executed, when each page section is inspected, then every Round 6 MUST RESTORE element is present and each section component cites corresponding `index.html` line range.
- **AC-023 (FR-021, FR-029)**: Given interaction verification is executed, when reviewers test timeline checkpoints at `0s/5s/10s/15s/20s/25s`, pause/play, sound toggle, reduced-motion behavior, FAQ open/close, and apply form submit/error/success/reset, then behavior matches Round 6 prototype requirements while existing validation/API logic remains intact.
- **AC-024 (FR-023)**: Given runtime asset verification is executed, when production page assets are inspected, then `ouein-loop.m4a` and `favicon.svg` are served from `public/` and no runtime reference to prototype folder paths exists.
- **AC-025 (FR-025, FR-026)**: Given difference review is executed, when deviations are classified, then only pre-approved replacements are present by default and every other difference has explicit human `APPROVED_DEVIATION`.
- **AC-026 (FR-027)**: Given regression/defect checks are executed, when Round 6 bug list is tested, then role/volume labels are human-readable prototype labels, "`marked with *`" behavior/text matches prototype, dead `ApplySection` is absent from `public-sections.tsx`, how-it-works mobile text is not cramped, and PM-014 evidence language is verifiable.
- **AC-027 (FR-028, FR-029, FR-030)**: Given pre-review evidence is assembled, when verification artifacts are inspected, then they include full-page screenshots for prototype and app at `1366x768` and `390x844` with fonts loaded and synchronized paused frame, section-by-section side-by-side comparisons, complete remaining-differences list, and do not use DOM counts as parity evidence.
- **AC-028 (FR-031)**: Given release stage evaluation is executed, when any difference remains unresolved, then workflow does not return to `AWAITING_MERGE`.
- **AC-029 (FR-031)**: Given all differences are either fixed or explicitly approved, when human approval is recorded, then merge-gate clearance requires the exact phrase `ACCEPT VISUAL 001-ouein-marketing-website`.
- **AC-030 (FR-032)**: Given correction-pass scope review is executed, when change-set intent is assessed, then no enhancements beyond exact reproduction requirements are present.
- **AC-031 (FR-033)**: Given previously reviewed backend/database/export/auth/validation/onboarding flows are exercised, when correction changes are validated, then those flows remain operational with no regression introduced by the visual parity pass.

## Edge Cases
- Required fields containing only whitespace after trimming.
- Unicode and punctuation handling for person/practice names at both minimum and maximum boundaries.
- Optional fields provided as empty strings versus omitted fields.
- `role` or `volume` values outside approved enumeration sets.
- Email values that are syntactically malformed or exceed maximum length.
- Non-empty honeypot `website` value indicating likely bot activity.
- Payloads including unsupported keys (such as phone/consent/title extras not in v1 contract).
- Malformed submission payloads (invalid shape/serialization).
- Duplicate or repeated submission attempts for the same application.
- Very long optional notes input at allowed maximum length.
- Retrieval view with zero stored applications.
- Export requested with filters yielding zero matches.
- Interrupted network during submission, retrieval, or export.
- Keyboard-only user completing navigation, form interaction, and FAQ interactions.
- Representative desktop/mobile viewport checks reveal spacing or layout drift from baseline.
- Reduced-motion preference active while how-it-works/audio controls are present.
- Missing or unresolved launch placeholders/assets in copy, before/after media, favicon, or social preview references.
- Role/volume controls rendering machine codes instead of human-readable prototype option labels.
- Animation frame capture mismatch between prototype and app during required side-by-side evidence collection.
- How-it-works text overlap/cramping at narrow mobile viewport.
- Unapproved copy rewrite, token drift, or component omission introduced during correction pass.

## Data and Risk
- Collected data includes clinic/business contact and pilot application details only.
- Prohibited data includes patient data, patient media, and patient health information.
- Stored applications are business contact records and require restricted exposure to authorized operations users.
- Validation/normalization rules are mandatory because low-quality or malformed data directly harms operations retrieval and reporting reliability.
- Phone, free-text role title, and consent/ack payload fields are intentionally excluded from v1 accepted payload scope unless later approved.
- Business/compliance content must remain factual and aligned between published sections.
- Retention duration and deletion policy are not yet explicitly defined by the business owner.

## Dependencies and Boundaries
- Requires a business-owned operations access policy defining who is authorized to retrieve/export applications.
- Requires a business-owned operational process for acting on retrieved/exported pilot applications.
- Requires parity verification against prototype HTML/assets/README baseline and documented approval for any deliberate deviation.
- Requires browser-based desktop/mobile visual verification evidence for prototype-fidelity release readiness.
- Requires mandatory correction routing `Analyst -> Architect -> Planner -> human reapproval -> build`.
- Requires parity closure where every remaining difference is fixed or explicitly approved by the human owner.
- Requires exact human phrase `ACCEPT VISUAL 001-ouein-marketing-website` before returning to `AWAITING_MERGE`.
- Must remain within marketing-site repository boundary while still delivering complete pilot intake and operations-consumable output.
- Prototype folder is design evidence only, not production deliverable code.

## Success Measures

### Acceptance Evidence (feature works)
- Visitor can navigate required sections and understand pilot application path.
- Valid application submissions produce durable records retrievable by authorized operations users.
- Operations users can retrieve, filter, and export records in CSV/Excel with report context and consistent data.
- Browser-based desktop/mobile parity verification confirms fidelity to authoritative prototype baseline.
- Merge-readiness evidence shows every remaining difference is resolved (`MATCHED`) or explicitly approved (`APPROVED_DEVIATION`).
- Workflow remains blocked from `AWAITING_MERGE` until the human types `ACCEPT VISUAL 001-ouein-marketing-website`.

### Post-Launch Business Metrics (feature performance)
- Applications received per week.
- Visitor-to-application conversion rate.
- Bounce rate.
- Average time on page.
- **Target status**: [OPEN QUESTION] Numeric targets and observation windows are not yet set.

## Assumptions and Open Questions
- [ASSUMPTION][Non-blocking] Scope remains prototype-fidelity for visitor-facing behavior and messaging intent.
- [ASSUMPTION][Non-blocking] Release remains a single-page marketing experience unless a later approved change expands structure.
- [ASSUMPTION][Non-blocking] Operations retrieval/export is for internal OUEIN users only and is not a public visitor feature.
- [ASSUMPTION][Non-blocking] v1 accepted payload scope excludes phone, free-text role title, and explicit consent/ack payload fields unless a later approved change adds them.
- [ASSUMPTION][Non-blocking] Representative viewport pairs for parity evidence will include at least one desktop class and one mobile class viewport approved for release checks.
- [OPEN QUESTION][Non-blocking] What numeric targets and measurement windows should be used for applications/week, conversion rate, bounce rate, and time on page?
- [OPEN QUESTION][Non-blocking] What retention/deletion period should apply to stored pilot applications?
- [OPEN QUESTION][Non-blocking] Should a future release collect phone and/or explicit consent acknowledgement as additional intake fields, or keep the current notice-only model?

## Traceability

| Goal | User story | Requirement | Acceptance criterion | Consumer |
|---|---|---|---|---|
| Visitor understands value and pilot fit | Story 1 | FR-001, FR-002, FR-017, FR-018, FR-019, FR-020, FR-022, FR-024, FR-025, FR-026, FR-032 | AC-001, AC-002, AC-003, AC-019, AC-020, AC-021, AC-022, AC-025, AC-030 | Dental practice decision-maker |
| Visitor submits pilot application successfully | Story 2 | FR-003, FR-004, FR-005, FR-006, FR-007, FR-013, FR-014, FR-015, FR-021, FR-024, FR-027 | AC-004, AC-005, AC-006, AC-007, AC-014, AC-015, AC-016, AC-017, AC-018, AC-023, AC-026 | Dental practice representative |
| Operations retrieves durable applications | Story 3 | FR-008, FR-009, FR-010, FR-033 | AC-008, AC-009, AC-010, AC-031 | OUEIN operations user |
| Operations exports usable reports | Story 4 | FR-011, FR-012, FR-033 | AC-011, AC-012, AC-013, AC-031 | OUEIN operations and leadership |
| Release approval prevents silent parity drift | Story 5 | FR-016, FR-023, FR-024, FR-025, FR-026, FR-028, FR-029, FR-030, FR-031 | AC-019, AC-022, AC-024, AC-025, AC-027, AC-028, AC-029 | OUEIN release approver |
