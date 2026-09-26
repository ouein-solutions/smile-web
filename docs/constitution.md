# Engineering Constitution - OUEIN

Binding for every contributor: human or AI.

## Stack

- No new dependency without a note in docs/decisions/
- Keep the site static where possible
- No backend unless justified

## Repository Structure

docs/spec
- requirements
- user stories

docs/design
- architecture
- UX/UI design

docs/plan
- implementation plans

docs/decisions
- architecture decisions

Documentation is the source of truth.

Code must follow documentation.

Documentation must not follow code.

## Code

- Functions under 50 lines
- Files under 400 lines
- No hardcoded text that changes frequently
- No `any` in TypeScript
- No disabled lint rules without explanation
- Images optimized before commit
- No image larger than 500 KB

## Content Rules

- No medical claims without supporting evidence
- No patient photos without written consent
- Arabic and English content must remain synchronized
- Marketing claims must be factual

## Security

Never violate security rules, even to fix an error.

- Never commit secrets
- Never commit API keys
- Never commit .env files
- Never weaken authentication
- Never weaken validation
- Never disable security checks
- All forms must validate server-side

## AI Integration Rule

All AI providers must be accessed through a single abstraction layer.

Never directly call:

- OpenAI
- Anthropic
- Gemini
- Grok
- Future providers

Application code should depend on one wrapper service only.

This allows providers to be swapped without major refactoring.

## Architecture Decisions

Every significant technical decision requires an ADR.

Examples:

- Next.js
- Tailwind
- Vercel
- PostgreSQL
- Authentication providers

Store ADRs in:

docs/decisions/

## Branches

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

## Development Flow

feat/* -> PR -> staging -> test -> PR -> main -> production

## Git Rules

Honor system until upgrade to GitHub Team.

- Never push directly to main
- Never push directly to staging
- Every change uses a Pull Request
- Test in staging before promoting to production
- If checks are red, do not merge
- Delete feature branches after merge

## Branch Naming

feat/12-hero-section

fix/15-mobile-nav

chore/18-upgrade-next

docs/20-readme

## Commit Format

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

## Definition of Done

- Builds successfully
- Lint passes
- Mobile layout verified
- Desktop layout verified
- Content reviewed
- Arabic content reviewed
- English content reviewed
- Pull Request reviewed by a human
`