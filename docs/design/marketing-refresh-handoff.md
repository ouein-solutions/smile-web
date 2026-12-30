# Marketing refresh handoff

## Release status

- **Patient media:** All six dental photo pairs have been approved for publication. Only their metadata-stripped WebP copies are public. The Hero uses case 6 and the Examples gallery includes all six cases in every environment. The development-only route is retired. Original files, the reference HTML, and all unapproved assets stay private.
- **Translations:** Arabic, Spanish, and German need human review of marketing language, dental terminology, accessibility labels, and privacy copy. English remains the default at `/`; localized pages are served at `/ar`, `/es`, and `/de`.
- **Research:** [Zotti et al.](https://doi.org/10.2147/CCIDE.S274669) and [Qadiri et al.](https://doi.org/10.7759/cureus.106350) were checked against their full text. [Crossref](https://api.crossref.org/works/10.1038/s41598-026-62296-7) and [PubMed](https://pubmed.ncbi.nlm.nih.gov/42457874/) confirm the Ali, Abdulateef, and Barzinji citation in *Scientific Reports* (2026) and its 60-patient trial. The prototype's Ali scores of 5.8 and 3.9 were not confirmed and are not published in the refresh. Verify them against the paper before using them.

## Database and operations

`20261229144925_add_pilot_marketing_consent` was generated with `prisma migrate dev --create-only`. It was not applied to any configured database; disposable local databases applied it for verification. The existing nullable country, city, and state fields are reused. The new columns are a default-false marketing choice, nullable recorded and withdrawn timestamps, and a nullable unique unsubscribe identifier. Legacy rows remain valid and display **Not recorded**. CSV retains the existing country, city, state, and contact columns and appends the opt-in status and timestamps.

`MARKETING_UNSUBSCRIBE_SECRET` is the only new environment variable. It is server-only. When configured, opted-in applicants receive a link on the confirmation screen; no email is sent. The token stays in the URL fragment until explicit POST confirmation. Withdrawal applies to active opt-ins for that address and does not change application communications or status. Keep the signing key stable to keep issued links valid. Without it, applications still submit, but unsubscribe links are not issued and the endpoint cannot verify them.

## Dropdowns and phone numbers

The form uses Radix Select for short lists and searchable Radix Popover controls for country and calling code. The country list keeps its server-generated locale order. The language switcher uses the same popup styling and keeps links to each localized page.

The optional phone number uses the existing nullable `contactPhone` column. The form derives a default calling code from the residence country’s ISO code, without preselecting a residence. If a number has already been entered, it keeps its dialing region on residence changes. A manually selected region stays in effect until changed or reset. Territories without a phone plan in the library remain selectable as residences; an applicant can choose a calling code independently. No additional migration or environment variable is needed.

The shared validator normalizes supplied valid numbers to E.164 and stores empty or calling-code-only inputs as null. CSV keeps the leading `+` and adds a leading apostrophe as text protection. XLSX appends `contactPhone` after the legacy columns and writes the number as a text cell. Both formats leave missing numbers empty.

## Change inventory

| Area | Added | Modified |
| --- | --- | --- |
| App and routes | `src/app/marketing.css`, `src/app/api/unsubscribe/route.ts`, `src/app/unsubscribe/page.tsx` | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/privacy/page.tsx`, `src/app/api/pilot-applications/route.ts`, `src/app/api/ops/applications/export/route.ts`, `src/middleware.ts` |
| Marketing media | Twelve approved WebPs in `public/images/marketing/` | Removed the development-only photo API; retained `next/image` optimization and the existing comparisons |
| Components | `src/components/navigation/MarketingHeader.tsx`, `src/components/sections/SmileComparison.tsx`, `src/components/form/UnsubscribeForm.tsx`, `src/components/ui/searchable-select.tsx` | `src/components/navigation/MainNav.tsx`, `src/components/analytics/HomepageAnalytics.tsx`, `src/components/form/PilotApplicationForm.tsx`, `src/components/form/usePilotSubmit.ts`, `src/components/ops/OpsApplicationsPage.tsx`, `src/components/ui/select.tsx`, `src/components/sections/{ApplySection,EvidenceSection,FaqSection,HowItWorksSection,index,public-sections}` |
| Content and validation | `src/lib/content/locale.ts`, `src/lib/content/marketing/{ar,de,en,es,index,preview,request-locale}.ts`, `src/lib/domain/{application-phone,countries}.ts`, `src/lib/persistence/marketing-unsubscribe-token.ts` | `src/lib/content/evidence.ts`, `src/lib/domain/pilot-application.ts`, `src/lib/persistence/pilot-application-repository.ts`, `src/lib/validation/pilot-application-{contract,schema}.ts` |
| Configuration and local tooling | `prisma/migrations/20261229144925_add_pilot_marketing_consent/migration.sql`, `scripts/prepare-marketing-preview.mjs`, this handoff | `.env.example`, `.gitignore`, `README.md`, `next.config.ts`, `package.json`, `package-lock.json`, `playwright.config.ts`, `prisma/schema.prisma`, `scripts/test-db/disposable-db.ps1`, `scripts/test-db/lifecycle.ts` |
| Tests | `tests/integration/marketing-consent.spec.ts` | Browser: `bootstrap-smoke`, `us1-marketing-navigation`, `us2-pilot-submit`, `us3-ops-retrieval`, `us4-ops-export`. Integration: `ops-export-route`, `persistence/persistence-repositories`, `pilot-intake-route`, `us2-canonical-boundaries`, `us2-intake-failure-retry`, `us4-export-parity`. Unit: `bootstrap-smoke`, `ops-page-states`, `pilot-form-ui`, `pilot-submit-state`, `sections`, `validation/pilot-application-schema`. |