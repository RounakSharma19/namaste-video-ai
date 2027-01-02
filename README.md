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
Run `npm install`, then use `npm run dev` to print a sample lesson plan, storyboard, and timeline. Run `npm test` for the automated tests and `npm run typecheck` for strict TypeScript checking.

## Repository structure
- `src/index.ts` — domain model, input validation, and lesson-plan factory.
- `src/storyboard.ts` — deterministic conversion from lesson plans to storyboard data.
- `src/narration.ts` — word-count-based narration timing estimate.
- `src/captions.ts` — estimated caption cue generation from supplied narration text.
- `src/timeline.ts` — cumulative scene timing for a video timeline.
- `src/cli.ts` — runnable end-to-end sample.
- `src/providers/ai-provider.ts` — provider-neutral AI integration contract (no provider adapter yet).
- `src/prompts/lesson-plan.prompt.ts` — pure lesson-planning prompt builder.
- `src/export/storyboard-json.ts` — validated storyboard JSON serialization and parsing.
- `src/export/storyboard-markdown.ts` — readable Markdown export for reviewing and sharing storyboards.
- `src/export/captions.ts` — SRT and WebVTT caption exporters.
- `src/validation/storyboard-validator.ts` — deep structural, sequence, identity, and duration validation.
- `tests/project.test.ts` — tests for lesson planning, storyboard validation/exports, captions, narration estimates, and timeline boundaries.
- `docs/architecture.md` and `docs/decisions/` — architecture boundaries and recorded design decisions.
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
- [x] Add initial unit tests for lesson-plan validation and storyboard conversion.
- [x] Add a first storyboard model.
- [x] Add an initial word-count-based narration duration estimate.
- [x] Generate a cumulative scene timeline.
- [x] Define a provider-neutral interface and prompt builder for AI-assisted planning.
- [ ] Implement a real AI provider adapter and validate generated responses.
- [x] Add JSON and Markdown export formats for storyboard data.
- [x] Validate storyboard structure, scene ordering, and duration consistency.
- [x] Generate estimated caption cues and export SRT/WebVTT files.
- [ ] Explore audio and video rendering integrations.

## Important limitation
Caption timing is distributed proportionally across the supplied narration text. It is not speech-to-text, audio alignment, or a substitute for reviewing captions against the final voice track.

## License
A license has not yet been selected. Until one is added, all rights are reserved by the repository owner.
