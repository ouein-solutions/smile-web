<!--
Sync Impact Report
Version change: N/A → 1.0.0
Modified principles: N/A (new constitution created from the governance source)
Added sections: Documentation and Architecture, Engineering Standards, Security, AI Integration, Delivery Workflow
Removed sections: N/A
Deferred TODOs: none
-->

# OUEIN smile-web Constitution

Binding for every contributor: human or AI.

## Core Principles

### I. Documentation governs implementation

The repository documentation is the source of truth. Code must follow documentation, and documentation must not follow code.

- No new dependency without a note in docs/decisions/
- Keep the site static where possible
- No backend unless justified

The project structure is defined and maintained in the repository as follows:

- docs/spec
  - requirements
  - user stories
- docs/design
  - architecture
  - UX/UI design
- docs/plan
  - implementation plans
- docs/decisions
  - architecture decisions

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

Store ADRs in:

docs/decisions/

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

feat/12-hero-section

fix/15-mobile-nav

chore/18-upgrade-next

docs/20-readme

### Commit Format

<type>(<scope>): <summary> (#<issue>)

Examples:

feat(hero): add clinic testimonial section (#12)

fix(nav): mobile menu not closing (#15)

chore(deps): upgrade next.js (#18)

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
- Pull Request reviewed by a human

## Governance

This constitution is binding for every contributor: human or AI. It supersedes local preferences and non-documented practices when they conflict with this document. Every amendment must be documented in this constitution, reviewed for compliance, and versioned before adoption.

Versioning follows semantic versioning: MAJOR for backward-incompatible governance or principle removals or redefinitions, MINOR for new principles or materially expanded guidance, and PATCH for clarifications, wording fixes, and other non-semantic refinements. Compliance is verified in review and through the project quality gates. Any deliberate change in principle, workflow, or security posture must be reflected in the constitution and in the version history.

**Version**: 1.0.0 | **Ratified**: 2026-10-04 | **Last Amended**: 2026-10-04
