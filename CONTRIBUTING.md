# Contributing

Thanks for helping improve Namaste Video AI.

## Development setup

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm test`.
4. Run `npm run typecheck`.

## Change guidelines

- Keep domain logic independent of AI vendors and rendering services.
- Add or update tests for behavior changes.
- Use clear, focused commit messages.
- Do not commit credentials, local environment files, generated media, or build output.
- Document external services and dependencies when they are introduced.

## Current scope

The project currently provides deterministic lesson planning, storyboard conversion, narration timing estimates, and a simple timeline model. AI generation and video rendering are not implemented yet.
