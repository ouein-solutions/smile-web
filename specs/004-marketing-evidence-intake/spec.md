# Feature 004: Marketing Evidence and Pilot Intake

Status: Draft for maintainer approval. Proposed branch: `feat/004-marketing-evidence-intake`. Product baseline: `844e764`.

## Outcomes and Scope

- **US1:** A clinic decision-maker can see what published research found about preview preference, confidence, and acceptance, and inspect the original sources.
- **US2:** A practice can apply with separate City and State fields and choose whether to provide a business phone number. Only authorized Ops users can retrieve or export it, and existing applications remain usable.

The [review proposal](../../docs/design/marketing-evidence-and-pilot-intake-proposal.md#evidence-copy-for-review) supplies the reviewed copy and the external `Ouein Landing Page` HTML provides the scoped visual reference. The [Feature 001 specification](../001-ouein-marketing-website/spec.md) and [repository prototype](../../ouein-landing-page-prototype/index.html) remain authoritative outside the two deltas below. Supersede the v1 optional `location` requirement and `phone` exclusion only for new pilot submissions in this feature. Do not amend Feature 001 artifacts, change existing navigation or analytics, add notification features, or involve Feature 009.

## Requirements and Acceptance

**AC-001: Scoped evidence section (004-D1).** Insert one section after Value Gap with the reference's three responsive cards, labeled comparison bars, closing line, and expandable `See all sources (3)` panel. Use the corrected heading `What studies show about seeing a preview.` and the reviewed narrative from the proposal. Each value has a visible label and scale, not just color. Each card's citation leads to its source, and the disclosure is operable with keyboard and pointer. The section must fit desktop and mobile with no clipped text or horizontal overflow. Include the disclaimer that the findings are from the cited research, not Ouein results or guarantees.

| Card | Required data and interpretation | Source |
| --- | --- | --- |
| Preferred way to preview | 68.8% of 500 surveyed preferred digital smile design. Selected responses: verbal explanation 7.2%, dental wax-up 22.2%, digital smile design 68.8%. Other methods (reported separately at 1.4%) are not charted. Includes dental professionals, students, and the public in Italy; measures preference, not uptake. | [Zotti et al., 2020](https://doi.org/10.2147/CCIDE.S274669) |
| Randomized trial: confidence | Median confidence out of 10: verbal description 5.2, photos of other women 8.0, personalized simulation 8.9. The simulation group was more confident than the other two groups. 117 randomized; 116 analyzed for confidence. Breast-conserving surgery, not dentistry; no finding about treatment acceptance. | [Godden et al., 2021](https://doi.org/10.1093/bjs/znab217) |
| Treatment acceptance | 68 of 80 (85%) accepted after the simulation. Mean confidence in final smile: 3.0 before and 4.6 after. Mean ability to picture the result (1-5 scale): 2.5 after verbal consultation and 4.8 after simulation. Same group before and after, without a separate control. Not evidence of causation or completed treatment. | [Qadiri et al., 2026](https://doi.org/10.7759/cureus.106350) |

**AC-002: Intake fields (004-D2).** Replace the combined optional input with separate required City and State controls. City cannot be blank, and State must be a valid US postal abbreviation (50 states, DC, or an inhabited territory). Use an optional business Phone input. Empty Phone does not block submission; a supplied value in common US formatting is validated and normalized to E.164. Each invalid field gets a clear, accessible error before submission and on authoritative server validation. Malformed or unknown fields and patient data remain rejected under the existing contract.

**AC-003: Submission behavior.** Valid submissions persist before success. Invalid fields return the existing `422` issue response and write nothing. Preserve the existing loading, reset, success, failure and retry behavior, including all entered values on failure. Continue to enforce the honeypot, timing, rate limits, and duplicate handling. Keep the public success shape and failure semantics. The public response, analytics, URLs, and logs must not disclose the new contact data.

**AC-004: Authorized follow-up and history.** Authorized Ops retrieval, the dashboard, and CSV include separate city, state, and phone when supplied. Existing location text, consult volume, CSV columns, filters, and XLSX behavior stay intact. Historical records show no new values until genuinely supplied; do not derive them from legacy data. Unauthorized users gain no access. The privacy policy names the new practice-contact data and its purpose.

**AC-005: Release.** Preserve existing parity outside 004-D1 and 004-D2. Document the human deviation decisions and comparison evidence, demonstrate desktop and mobile behavior and accessibility, pass all relevant checks, and obtain fresh human visual acceptance and human PR review. Planning approval is not visual, deployment, or merge authorization.