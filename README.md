# Namaste Video AI

An independent TypeScript learning project exploring AI-assisted educational video production.

**Project status:** Early foundation. This repository is independently developed, not an official copy or fork of another project. It explores the broader idea of using AI to support educational video creation; third-party references will be acknowledged.

## Goals
- Convert a topic and audience description into a structured lesson plan.
- Break lesson plans into scenes with learning objectives and visual direction.
- Keep narration, on-screen text, and visual instructions aligned.
- Keep planning provider-agnostic so AI services can be added later.
- Add validation and tests before introducing rendering complexity.

## Planned workflow
1. Input: topic, audience, duration, and learning goals.
2. Plan: outline the lesson and its key concepts.
3. Storyboard: create ordered scenes with narration and visual guidance.
4. Review: validate coverage, timing, and continuity.
5. Render: later connect approved scenes to audio and video generation tools.

## Tech stack
- TypeScript
- Node.js
- npm

The initial implementation uses no AI provider or rendering service. Those integrations will be introduced behind clear interfaces after the core planning model is stable.

## Getting started
Run `npm install`, then use `npm run dev` to print the sample lesson plan. Run `npm test` for the automated tests and `npm run typecheck` for strict TypeScript checking.

## Repository structure
- `src/index.ts` — domain model, input validation, and lesson-plan factory.
- `src/storyboard.ts` — deterministic conversion from lesson plans to storyboard data.
- `tests/project.test.ts` — tests for validation, duration allocation, and storyboard conversion.
- `docs/architecture.md` — current architecture boundaries and planned integration points.
- `package.json` and `tsconfig.json` — project scripts and TypeScript configuration.

## Development principles
- Prefer small, reviewable changes over activity-only commits.
- Keep domain logic independent of external AI providers.
- Validate inputs and make generated plans predictable.
- Document design decisions and known limitations.
- Credit external projects, libraries, and references accurately.

## Roadmap
- [x] Establish project scope and initial TypeScript model.
- [x] Add initial unit tests for lesson-plan validation and storyboard conversion.
- [x] Add a first storyboard model.
- [ ] Add duration estimation for narration and scenes.
- [ ] Define provider interfaces for AI-assisted planning.
- [ ] Add export formats for storyboard data.
- [ ] Explore audio and video rendering integrations.

## License
A license has not yet been selected. Until one is added, all rights are reserved by the repository owner.
