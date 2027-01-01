<!--
Sync Impact Report
Version change: 1.0.0 → 1.2.0
Added sections: VI. Architecture Principles, VII. Quality Attributes
Modified: project structure now reflects specs/NNN-feature-name/;
commit format wrapped in code formatting
Removed sections: none
-->

# OUEIN smile-web Constitution

Binding for every contributor: human or AI.

## Core Principles

### I. Documentation governs implementation

The repository documentation is the source of truth. Code must follow documentation, and documentation must not follow code.

- No new dependency without a note in docs/decisions/
- Keep the site static where possible
- No backend unless justified

Project structure:

- specs/NNN-feature-name/ — request, spec, plan, tasks, approval, and runtime state for one feature
- docs/design/ — architecture, UX/UI design, and design prototypes
- docs/decisions/ — architecture decision records (ADRs)

### II. Engineering standards and content integrity

Technical work must remain lean and readable, and all user-facing content must remain factual and compliant.

- Functions under 50 lines
- Files under 400 lines
- No hardcoded text that changes frequently
- No `any` in TypeScript
- No disabled lint rules without explanation
- Images optimized before commit
- No image larger than 500 KB

Content must be evidence based and respectful of patient consent:

- No medical claims without supporting evidence
- No patient photos without written consent
- Arabic and English content must remain synchronized
- Marketing claims must be factual

### III. Security

Never violate security rules, even to fix an error.

- Never commit secrets
- Never commit API keys
- Never commit .env files
- Never weaken authentication
- Never weaken validation
- Never disable security checks
- All forms must validate server-side

### IV. AI integration

All AI providers must be accessed through a single abstraction layer.

Never directly call:

- OpenAI
- Anthropic
- Gemini
- Grok
- Future providers

Application code should depend on one wrapper service only.

This allows providers to be swapped without major refactoring.

### V. Architecture decisions and delivery discipline

Every significant technical decision requires an ADR.

Examples:

- Next.js
- Tailwind
- Vercel
- PostgreSQL
- Authentication providers

Store ADRs in: docs/decisions/

### VI. Architecture Principles

Apply in proportion to the feature's risk:

- Separation of Concerns: structure, style, content, and behavior are separate.
- Single Responsibility and High Cohesion: one component, one job; code that changes together stays together.
- DRY: shared values such as colors, fonts, and spacing are defined once.
- KISS and YAGNI: choose the simplest design that meets the approved requirement; do not build for unapproved future needs.
- Open/Closed: add new sections, languages, or behavior without rewriting existing components.
- Dependency Inversion and Loose Coupling: business logic depends on interfaces, not on specific storage or services.
- Persistence Ignorance: domain logic does not depend on the storage technology.

### VII. Quality Attributes

Every plan states a measurable target for each attribute, proportionate to the feature's risk. "Not applicable" is allowed with a reason.

- Scalability: expected load and how the design handles growth.
- Reliability and Fault Tolerance: what happens when a dependency fails; no silent data loss.
- Maintainability: structure, tests, and documentation that let a new developer change the code safely.
- Security: protection of data storage, transport, and access designed in from the start, not added later.

## Repository and Delivery Standards

### Branches

main

- Production
- Live for clinics
- Never commit directly

staging

- Testing
- Integration branch

feat/*

- Development branches
- Short lived
- Deleted after merge

### Development Flow

feat/* -> PR -> staging -> test -> PR -> main -> production

### Git Rules

Honor system until upgrade to GitHub Team.

- Never push directly to main
- Never push directly to staging
- Every change uses a Pull Request
- Test in staging before promoting to production
- If checks are red, do not merge
- Delete feature branches after merge

### Branch Naming

- feat/12-hero-section
- fix/15-mobile-nav
- chore/18-upgrade-next
- docs/20-readme

### Commit Format

`<type>(<scope>): <summary> (#<issue>)`

Examples:

- `feat(hero): add clinic testimonial section (#12)`
- `fix(nav): mobile menu not closing (#15)`
- `chore(deps): upgrade next.js (#18)`

This format applies to commits on feature branches. Pull request titles may use GitHub's default, generated from the branch name.

Types:

- feat
- fix
- chore
- docs
- style
- refactor
- test

### Definition of Done

- Builds successfully
- Lint passes
- Mobile layout verified
- Desktop layout verified
- Content reviewed
- Arabic content reviewed
- English content reviewed
- Quality attribute targets in plan.md are met or explicitly dispositioned
- Pull Request reviewed by a human

## Governance

This constitution is binding for every contributor: human or AI. It supersedes local preferences and non-documented practices when they conflict with this document. Every amendment must be documented in this constitution, reviewed for compliance, and versioned before adoption.

Versioning follows semantic versioning: MAJOR for backward-incompatible governance or principle removals or redefinitions, MINOR for new principles or materially expanded guidance, and PATCH for clarifications, wording fixes, and other non-semantic refinements. Compliance is verified in review and through the project quality gates. Any deliberate change in principle, workflow, or security posture must be reflected in the constitution and in the version history.

### Retrospective Documentation Exception

Principle I ("documentation governs implementation") may be waived for a single,
named feature only when ALL of the following are met:

1. The human maintainer records the exception in `specs/NNN-*/EXCEPTION.md`,
   stating the reason, scope, commits covered, risks, and follow-up actions.
2. `spec.md`, `plan.md`, and `tasks.md` accurately describe the implementation
   as it exists and are clearly marked "Retrospective".
3. Approval follows the normal workflow and passes `validate-approval.ps1`.
4. All CI checks, hooks, and guards still run and pass. Nothing is bypassed.
5. Agents may draft these documents but must never approve or invoke the
   exception on their own.
6. Each use of this exception is listed in the version history.

This exception is not a substitute for specification-first delivery and must
not be used for routine work.

**Version**: 1.3.0 | **Ratified**: 2026-10-04 | **Last Amended**: 2027-01-01

### Version History

- 1.3.0 — Added Retrospective Documentation Exception. First use: Feature 014
  (marketing design refresh), approved by Fadi Michel.
