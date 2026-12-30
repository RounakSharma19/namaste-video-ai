# Namaste Video AI

An independent TypeScript learning project exploring AI-assisted educational video production.

**Project status:** Early foundation. This repository is independently developed, not an official copy or fork of another project. It explores the broader idea of using AI to support educational video creation; third-party references will be acknowledged.

## Goals
- Convert a topic and audience description into a structured lesson plan.
- Break lesson plans into scenes with learning objectives and visual direction.
- Attach authored narration to scenes and estimate recording time.
- Keep planning provider-agnostic so AI services can be added later.
- Validate and export production-ready planning data.

## Planned workflow
1. Input: topic, audience, duration, and learning goals.
2. Plan: outline the lesson and its key concepts.
3. Storyboard: create ordered scenes with narration and visual guidance.
4. Script: attach authored voice-over text and check estimated timing.
5. Review: validate coverage, timing, and continuity.
6. Render: later connect approved scenes to audio and video generation tools.

## Tech stack
- TypeScript
- Node.js
- npm

The initial implementation uses no AI provider or rendering service. Those integrations will be introduced behind clear interfaces after the core planning model is stable.

## Getting started
Run `npm install`, then use `npm run dev` to print a sample lesson plan, storyboard, and timeline. Run `npm test` for the automated tests and `npm run typecheck` for strict TypeScript checking.

## Repository structure
- `src/index.ts` — domain model, input validation, and lesson-plan factory.
- `src/storyboard.ts` — deterministic conversion from lesson plans to storyboard data.
- `src/narration.ts` — word-count-based narration timing estimate.
- `src/narration-script.ts` — scene-aligned authored narration script model.
- `src/timeline.ts` — cumulative scene timing for a video timeline.
- `src/cli.ts` — runnable end-to-end sample.
- `src/providers/ai-provider.ts` — provider-neutral AI integration contract (no provider adapter yet).
- `src/prompts/lesson-plan.prompt.ts` — pure lesson-planning prompt builder.
- `src/export/storyboard-json.ts` — validated storyboard JSON serialization and parsing.
- `src/export/storyboard-markdown.ts` — readable Markdown storyboard export.
- `src/export/narration-script.ts` — recording-friendly narration script export.
- `src/validation/storyboard-validator.ts` — deep structural, sequence, identity, and duration validation.
- `tests/` — automated tests for lesson planning, storyboard validation/exports, narration timing, and timeline boundaries.
- `docs/architecture.md` and `docs/decisions/` — architecture boundaries and recorded design decisions.
- `docs/narration-script.md` — narration authoring and timing workflow.
- `.nvmrc` — recommended Node.js development version.
- `.github/workflows/ci.yml` — automated test and type-check workflow.
- `.github/ISSUE_TEMPLATE/` — bug and feature request templates.
- `.github/pull_request_template.md` — review checklist.
- `.github/dependabot.yml` — weekly dependency update checks.
- `CONTRIBUTING.md` and `SECURITY.md` — contribution and security guidance.
- `.gitignore`, `.editorconfig`, and `.env.example` — local development hygiene.
- `package.json` and `tsconfig.json` — project scripts and TypeScript configuration.

## Development principles
- Prefer small, reviewable changes over activity-only commits.
- Keep domain logic independent of external AI providers.
- Validate inputs and make generated plans predictable.
- Document design decisions and known limitations.
- Credit external projects, libraries, and references accurately.

## Roadmap
- [x] Establish project scope and initial TypeScript model.
- [x] Add unit tests for lesson-plan validation and storyboard conversion.
- [x] Add storyboard, narration timing, and cumulative timeline models.
- [x] Define a provider-neutral interface and prompt builder for AI-assisted planning.
- [x] Add JSON and Markdown exports for storyboard data.
- [x] Validate storyboard structure, scene ordering, and duration consistency.
- [x] Attach authored narration to scenes and estimate scene-level recording time.
- [ ] Implement a real AI provider adapter and validate generated responses.
- [ ] Add audio generation and alignment with recorded speech.
- [ ] Explore video rendering integrations.

## Important limitation
Narration duration is estimated from word count and a configurable speaking rate. It does not account for pauses, pronunciation, emphasis, or actual recorded audio.

## License
A license has not yet been selected. Until one is added, all rights are reserved by the repository owner.
