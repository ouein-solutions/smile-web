# smile-web

Marketing website for OUEIN Smile Visualisation.

Audience:
- Dental clinics
- Clinic owners
- Decision makers

Purpose:
Explain the product, demonstrate value, and generate demo requests.

This repository contains ONLY the marketing website.

The actual product/application will live in a separate repository.

## Stack

Current:
- Next.js
- TypeScript
- Tailwind CSS

Hosting:
- Vercel

## Run locally

npm install
npm run dev

## Verify before push

npm run lint
npm run build

## Repository Structure

src/
- application code

tests/
- tests

docs/spec/
- requirements
- user stories

docs/design/
- architecture
- UI decisions

docs/plan/
- implementation plans

docs/decisions/
- ADRs (Architecture Decision Records)

## AI Development Workflow

This repository follows specification-first development.

Implementation order:

1. Specification
2. Design
3. Planning
4. Development
5. Testing
6. Deployment

Code must never be written before requirements are documented.

## Rules

Read .specify/memory/constitution.md before making any change.

It is binding for:
- Human contributors
- AI agents
- Contractors
- Future team members

## One-time setup after cloning

    git config core.hooksPath .githooks

This turns on the hook that blocks direct pushes to main and staging.

## Agents must never
- Create or edit any file named APPROVED
- Edit .specify/memory/constitution.md
- Edit .github/, .githooks/ or .claude/settings.json
- Read .env files
- Push to main or staging, force-push, or use --no-verify
- Change git config

If a task requires any of these, stop and ask a human.

## Contacts

Owner:
Fadi Micheal
## Contract Precedence

.ai/ contracts and .specify/memory/constitution.md override Spec Kit skills.

- Do not run speckit-implement. Developer implements one task at a time.
- Do not run speckit-constitution. Constitution changes are human-only.
- Spec Kit skills may draft spec.md, plan.md, and tasks.md only, and the
  output must follow the matching role contract.
