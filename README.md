# Namaste Video AI

An independent TypeScript project exploring AI-assisted educational video production.

**Project status:** Early foundation. The repository is independently developed and is not an official copy or fork of another project. Third-party references and dependencies will be acknowledged.

## Goals
- Convert a topic, audience, and learning goals into a structured lesson plan.
- Break lesson plans into ordered scenes with learning objectives and visual direction.
- Prepare structured visual-generation briefs for each scene.
- Keep planning provider-agnostic so AI services can be integrated behind interfaces.
- Validate and export planning data before adding rendering complexity.

## Planned workflow
1. Input: topic, audience, duration, and learning goals.
2. Plan: outline the lesson and its key concepts.
3. Storyboard: create ordered scenes with narration and visual guidance.
4. Prepare assets: create image prompts and accessibility text for each scene.
5. Review: validate coverage, timing, factual accuracy, and continuity.
6. Render: connect approved scenes to audio and video generation tools.

## Tech stack
- TypeScript
- Node.js
- npm

The current core is deterministic and does not call an AI or image-generation provider. Provider integrations and rendering will be added behind explicit interfaces.

## Getting started
Run `npm install`, then use `npm run dev` to print a sample lesson plan, storyboard, and timeline. Run `npm test` for the automated tests and `npm run typecheck` for strict TypeScript checking.

## Repository structure
- `src/index.ts` — lesson domain model, input validation, and plan factory.
- `src/storyboard.ts` — deterministic conversion from lesson plans to storyboard data.
- `src/narration.ts` — word-count-based narration timing estimate.
- `src/timeline.ts` — cumulative scene timing.
- `src/visual-assets.ts` — scene-aligned image-generation briefs and alt-text drafts.
- `src/cli.ts` — runnable end-to-end sample.
- `src/providers/ai-provider.ts` — provider-neutral text-generation contract.
- `src/prompts/lesson-plan.prompt.ts` — lesson-planning prompt builder.
- `src/export/storyboard-json.ts` — storyboard JSON serialization and parsing.
- `src/export/storyboard-markdown.ts` — readable storyboard Markdown export.
- `src/export/visual-assets-json.ts` — visual asset plan JSON export.
- `src/validation/storyboard-validator.ts` — storyboard structure and timing validation.
- `tests/` — automated tests for lesson planning, exports, timing, and visual asset planning.
- `docs/architecture.md` and `docs/decisions/` — architecture boundaries and design decisions.
- `docs/visual-asset-planning.md` — visual prompt workflow, options, and limitations.
- `.github/` — CI, issue templates, pull request template, and Dependabot configuration.
- `CONTRIBUTING.md`, `SECURITY.md` — contribution and security guidance.
- `package.json`, `tsconfig.json`, `.nvmrc` — project scripts and TypeScript/Node configuration.

## Development principles
- Prefer small, reviewable changes over activity-only commits.
- Keep domain logic independent of external AI providers.
- Validate generated or imported data before downstream use.
- Treat generated media prompts as drafts requiring human review.
- Credit external projects, libraries, and references accurately.

## Roadmap
- [x] Establish the TypeScript lesson and storyboard model.
- [x] Add narration timing and cumulative scene timelines.
- [x] Define provider-neutral AI contracts and prompt construction.
- [x] Add storyboard JSON and Markdown exports with validation.
- [x] Prepare per-scene visual asset briefs and alt-text drafts.
- [ ] Implement a real AI provider adapter and validate generated responses.
- [ ] Generate and review actual images for each scene.
- [ ] Add audio generation and alignment with recorded speech.
- [ ] Integrate a video rendering pipeline.

## Important limitations
Visual asset prompts are prepared as text only; no images are generated. Alt text is a draft and must be checked against the actual image. Narration timing is an estimate based on word count, not recorded audio.

## License
A license has not yet been selected. Until one is added, all rights are reserved by the repository owner.
