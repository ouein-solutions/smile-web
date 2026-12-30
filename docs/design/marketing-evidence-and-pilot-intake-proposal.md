# Marketing evidence and pilot intake: review proposal

Status: Unapproved review draft for `fix/marketing-page` at `844e764`. This document does not amend the approved baseline, authorize implementation, or record human acceptance.

## Proposed specification and reference changes

- Add one evidence section immediately after `ValueGapSection`. Use the supplied `Ouein Landing Page` HTML export's `#evidence` section as the visual reference for this addition only. Keep the existing prototype authoritative for everything else. The three bordered cards, responsive grid and labeled comparison bars, closing line, and native `details`/`summary` disclosure should follow the reference using existing fonts, tokens, and focus styles. No chart library or external runtime assets are needed.
- Record two deliberate deviations in the [parity matrix](prototype-parity-matrix.md) and [deviation register](prototype-deviations.md): the evidence section and the changed form layout and fields (PM-005). Keep the originals unchanged until approval. Keep the desktop/mobile visual gate and obtain human visual acceptance after evidence is available.
- In the new approved scope, supersede the optional `location` row and the `phone` exclusion in the [v1 specification](../../specs/001-ouein-marketing-website/spec.md). Preserve its validation, privacy, anti-spam, retention-on-failure, and durable-write requirements; record the contract revision in the architecture and task artifacts and the [shared validation decision](../decisions/ADR-006-authoritative-shared-validation-normalization-and-error-semantics.md).

## Evidence copy for review

**The evidence**

**What studies show about seeing a preview.**

Three studies on preview preference, confidence before treatment, and decisions about a proposed treatment.

| Card and lead value | Copy and chart | Primary source |
| --- | --- | --- |
| Preferred way to preview: **68.8%** | Of 500 respondents in an Italian survey, including dental professionals, students, and members of the public, 68.8% preferred digital smile design. Chart: verbal explanation 7.2%, dental wax-up 22.2%, digital smile design 68.8%. Label these as selected responses; the paper reports 1.4% for other methods separately. Do not rescale the values or imply that respondents accepted treatment. | Zotti F, Pappalardo D, Capocasale G, Sboarina A, Bertossi D, Albanese M. Aesthetic Dentistry, How You Say and How You See: A 500-People Survey on Digital Preview and Color Perception. *Clin Cosmet Investig Dent.* 2020;12:377-389. [DOI](https://doi.org/10.2147/CCIDE.S274669), Results: Favorite Preview Method. |
| Randomized trial: confidence **8.9 / 10** | Before breast-conserving surgery, women who saw a personalized 3D simulation reported greater confidence in knowing their likely appearance than women given a verbal description alone or shown photos of other women; both comparisons were statistically significant. Chart: median confidence on a 0-10 scale, 5.2 verbal, 8.0 photos, 8.9 personalized simulation. The trial randomized 117 women; 116 contributed to the confidence endpoint. This was not dentistry and did not measure treatment acceptance. | Godden AR, Micha A, Wolf LM, et al. Three-dimensional simulation of aesthetic outcome from breast-conserving surgery compared with viewing photographs or standard care: randomized clinical trial. *Br J Surg.* 2021;108(10):1181-1188. [DOI](https://doi.org/10.1093/bjs/znab217), Results: Primary endpoint, Figure 3. |
| Treatment acceptance: **85%** | In one dental study, 68 of 80 participants accepted the proposed treatment after seeing a digital smile simulation. Mean confidence in the final smile was 3.0 before and 4.6 after. Chart: mean ability to picture the result (1-5 scale), 2.5 after the verbal consultation and 4.8 after the simulation. The study compared the same group before and after the preview, with no separate control group or comparison acceptance rate. Acceptance does not show that treatment was completed or that the preview caused the decision. | Qadiri SY, Iqbal Hossain MM, Irum B, Ishaq A. Impact of Digital Smile Design on Patient Satisfaction and Treatment Acceptance in Esthetic Dental Practice: A Clinical Study. *Cureus.* 2026;18(4):e106350. [DOI](https://doi.org/10.7759/cureus.106350), [published full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC13135807/), Table 3 and Figure 1. |

**Closing:** Ouein is built for the consultation, with you leading it.

**Disclosure:** See all sources (3). Include full citations and working DOI links, with each card linked to its source. Use text labels and exact values as well as color, and preserve chart units on small screens.

**Disclaimer:** These are results from the cited studies, not studies of Ouein or guarantees for any practice. The proposed headline replaces the reference's general claim about patients saying yes; the studies do not establish that general causal claim.

## Proposed intake contract and storage

| Field | Request and normalization | Storage and operations |
| --- | --- | --- |
| City (`city`) | Required string. Trim and collapse whitespace, retain Unicode letters and ordinary place-name punctuation, and reject blank, oversized, markup, and control-character input. Use the existing input and `address-level2` autocomplete. | Nullable `practiceCity` column; required for new public submissions, empty on legacy rows. |
| State (`state`) | Required US postal code for a state, DC, or inhabited US territory. Show full names in the existing select control, use `address-level1` where applicable, and normalize the submitted code to uppercase. Reject blank or unknown codes. | Nullable `state` column; required for new public submissions, empty on legacy rows. |
| Phone number (`phone`) | Optional business-contact number. Use the existing `Input`, `type="tel"` and `autocomplete="tel"`. Treat omitted and whitespace-only as absent. Accept common formatting and an optional US country code, validate against US numbering rules, reject malformed or unsupported extensions, and normalize to E.164. Verify format, not ownership or reachability. | Nullable `contactPhone` column. Display only in authorized Ops and CSV; use a spreadsheet-safe display string so opening the CSV does not interpret it as a formula or strip digits. |

- Keep `POST /api/pilot-applications`, its existing success shape and error codes, and the same strict shared Zod validator and field feedback. The revised payload removes `location` and adds `city`, `state`, and optional `phone`; coordinate frontend/API rollout rather than silently accepting the legacy payload. Preserve the honeypot, rate limits, duplicate detection, validation order, and all submit, reset, and retry states. Do not add contact information to public responses, URLs, analytics, or logs.
- Use one additive Prisma migration with three nullable columns and no backfill or destructive change. Leave the legacy `phone` mapping to consult volume untouched. Leave existing `city` values byte-for-byte unchanged. Write a derived `City, ST` to the legacy location field for new rows as a compatibility projection for existing display, search, and reporting; the structured fields are stored separately. Do not split or guess historic locations.
- Keep current Ops guards and reporting filters. Add the structured fields to authorized retrieval and append `city`, `state`, and `contactPhone` to authorized CSV while leaving existing headers, metadata, ordering, and XLSX columns intact. Historical rows retain their existing Location and Volume, with blank new fields. Update the [privacy policy](../../src/app/privacy/page.tsx) to describe optional phone and separate location data used for pilot follow-up. No email or SMS feature.

## Acceptance and verification

1. The homepage adds only the proposed section at the stated position; every chart and qualifier matches its cited paper. Sources expand and collapse with pointer and keyboard, links resolve, and labels, numeric values, and focus are visible at mobile and desktop widths without horizontal overflow.
2. The browser prevents submission and identifies the field when City or State is empty. Direct JSON requests with missing, blank, or invalid fields return the existing `422` issue shape and write nothing. An omitted or blank phone succeeds; an invalid phone fails; a valid US number arrives normalized in storage. Unknown keys and patient data are still rejected.
3. Use a disposable database initialized with the existing migration, insert synthetic legacy rows, then apply the additive migration. Verify historical location and consult volume through authorized retrieval and CSV, blank new legacy fields, separate new values, and no contact exposure to unauthorized users. Verify the existing XLSX layout and guard behavior remain unchanged.
4. Update the existing [schema tests](../../tests/unit/validation/pilot-application-schema.spec.ts), [form tests](../../tests/unit/pilot-form-ui.spec.tsx), [submit state tests](../../tests/unit/pilot-submit-state.spec.tsx), [intake integration tests](../../tests/integration/pilot-intake-route.spec.ts), [canonical boundaries](../../tests/integration/us2-canonical-boundaries.spec.ts), [retry tests](../../tests/integration/us2-intake-failure-retry.spec.ts), and [persistence tests](../../tests/integration/persistence/persistence-repositories.spec.ts). Exercise [pilot submit](../../tests/e2e/us2-pilot-submit.spec.ts), [Ops retrieval](../../tests/e2e/us3-ops-retrieval.spec.ts), [Ops export](../../tests/e2e/us4-ops-export.spec.ts), and [prototype parity](../../tests/e2e/us1-prototype-parity.spec.ts), including value retention, success/reset, honeypot, rate limits, and duplicate handling through the appropriate test layer.
5. Run required lint, type checking, production build, unit, integration, and E2E gates via the permitted local execution and evidence mechanism. Capture desktop and mobile images (1366 x 768 and 390 x 844) and verify keyboard navigation, accessible labels/errors, and chart contrast/readability. Use only disposable test data and no production services.

## Proposed Exception EX-004 v1.0

**For maintainer review only.** This feature-specific exception replaces the earlier unadopted proposal for a general direct route. It is not in force. No permanent workflow change or edits to automation are proposed.

### Exact Adoption Text

Insert this subsection in [the constitution](../../.specify/memory/constitution.md) under `Governance`, immediately before the version footer:

> ### EX-004 v1.0: Marketing Evidence and Pilot Intake
>
> This exception applies only to `specs/004-marketing-evidence-intake` and `feat/004-marketing-evidence-intake`. On recorded adoption by the human maintainer, GitHub Copilot Agent may work directly in `R:/ev/marketing` on the approved Feature 004 scope without the Orchestrator, specialist handoffs, or runtime-state transitions. No existing workflow state or other feature is changed. All other features remain subject to the existing rules.
>
> Adoption alone does not approve implementation. After reviewing the exact SHA-256 hashes of `spec.md`, `plan.md`, and `tasks.md`, the human maintainer must send `APPROVE 004-marketing-evidence-intake` in chat. Only then may the direct Copilot Agent invoke the unchanged `scripts/approve-feature.ps1` for Feature 004 with `-Method chat`, the maintainer's identity, and those three expected hashes, and run `scripts/validate-approval.ps1` before implementation or resumption. Never write `APPROVED` directly, infer approval, or substitute new hashes. Stop on invalid or stale approval and obtain a fresh human decision.
>
> Adoption explicitly approves only these reference deviations: `004-D1`, insert the evidence section after Value Gap using the supplied HTML for layout and the reviewed research copy for claims; and `004-D2`, replace the prototype's optional combined City and State input with required separate City and State and optional Phone (PM-005). Record the adoption reference and resulting comparison evidence for both. The Feature 001 approved artifacts and remaining prototype requirements are unchanged. Visual acceptance requires fresh human review of desktop and mobile evidence and the existing exact acceptance phrase before release.
>
> The direct agent must use the unchanged `scripts/run-check.ps1` for required local checks, keep append-only evidence, and pass applicable CI and release gates. Preserve hooks, branch protections, authorization, privacy, and human PR review. Use only disposable non-production databases and synthetic data for database checks. Do not access production data. Commit or push only with separate explicit authorization and existing protections. Merge and deployment remain human-owned. No other worktree or feature, including Feature 009, is in scope.
>
> This permission expires when the maintainer records completion, the feature PR is merged or closed without merge, or the maintainer withdraws the exception, whichever comes first. The approval, deviation, and verification records remain historical evidence only. This exception is not precedent for another feature or for follow-up work after expiry.

Set the constitution footer version to `1.3.0`, keep `Ratified: 2026-10-04`, and set `Last Amended` to the actual adoption date. Add to its Sync Impact Report: `1.2.0 -> 1.3.0: Added expiring EX-004 v1.0 for Feature 004 only; all common gates and other features unchanged.`

In [AGENTS.md](../../AGENTS.md), add this paragraph immediately under `Shared AI Workflow`:

> Only for Feature 004 while Constitution EX-004 v1.0 is in force, follow that exception for direct Copilot execution, approval recording, the two documented prototype deviations, and deterministic checks. The Orchestrator-only assignments and state, specialist handoff, and correction-routing requirements do not apply to that work. All other rules are unchanged.

In [the Copilot instructions](../../.github/copilot-instructions.md), append this sentence to the `APPROVED` bullet:

> Sole exception: while Constitution EX-004 v1.0 is in force, direct Copilot may run the existing recorder for Feature 004 only, under that exception's exact human approval and hash requirements. Direct edits to APPROVED remain prohibited.

### Consolidated Adoption and Approval

1. The maintainer adopts only the exact edits above through the existing human-reviewed governance process, with an attributable adoption reference and identity. Confirm use of the numbered branch. The exception includes the two explicit deviation decisions; it does not grant visual acceptance. No agent edits a protected file to adopt the exception.
2. Review the [specification](../../specs/004-marketing-evidence-intake/spec.md), [plan](../../specs/004-marketing-evidence-intake/plan.md), and [tasks](../../specs/004-marketing-evidence-intake/tasks.md) as one package. After adoption is verifiable in this checkout, send the exact `APPROVE 004-marketing-evidence-intake` chat message, based on the SHA-256 hashes presented with the package. Do not send it before adoption. GitHub Copilot will record and validate the approval using the existing scripts; the maintainer does not run either script.
3. Use the approved numbered branch for the product PR. The unchanged [Spec Gate](../../.github/workflows/spec-gate.yml) requires this for edits under `src/`. This package does not create the branch, invoke approval or workflow scripts, or authorize a commit, push, merge, or deployment.