# Architecture Notes

## Current boundary

The project separates educational content planning from AI vendors and media-rendering tools.

```text
LessonInput
    |
    v
createLessonPlan()
    |
    v
LessonPlan
    |
    v
createStoryboard()
    |
    v
Storyboard
    |
    +--> future narration adapter
    +--> future visual-generation adapter
    +--> future timeline renderer
```

## Domain layer

- `LessonInput` captures the topic, target audience, desired duration, and learning objectives.
- `createLessonPlan` validates the input and creates a deterministic first draft.
- `LessonPlan` stores the lesson-level information and ordered scenes.
- `createStoryboard` maps lesson scenes to a sequence suitable for later timeline and rendering work.

## Integration strategy

External services should be introduced behind interfaces rather than imported into the domain layer. This keeps the core testable and allows providers to be replaced without rewriting lesson-planning logic.

Potential future boundaries:

- **Planning provider:** turns a prompt into structured learning objectives.
- **Narration provider:** drafts spoken narration for each scene.
- **Visual provider:** proposes diagrams, illustrations, or motion directions.
- **Rendering adapter:** converts approved storyboard data into a video timeline.

These are design directions, not implemented integrations.

## Current limitations

- Scene durations are distributed evenly; they do not yet account for narration word count or visual complexity.
- Storyboard prompts are deterministic text derived from the lesson plan.
- There is no persistence layer, UI, AI API integration, audio generation, or video renderer yet.

## Quality gates

Before merging new planning features:

1. Run `npm test`.
2. Run `npm run typecheck`.
3. Keep provider-specific code outside the domain model.
4. Add tests for invalid input and duration edge cases.
