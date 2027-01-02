# Scene visual asset planning

The visual asset planner converts each storyboard scene into a structured image-generation brief. It creates prompts, aspect-ratio and style metadata, and suggested alternative text for downstream review.

## Example

```ts
import { createVisualAssetPlan } from "../src/visual-assets.js";
import { exportVisualAssetPlanJson } from "../src/export/visual-assets-json.js";

const plan = createVisualAssetPlan(storyboard, {
  aspectRatio: "16:9",
  style: "clean-educational",
  includeTextInImage: false,
  backgroundContext: "Use a neutral classroom-friendly palette.",
});

const json = exportVisualAssetPlanJson(plan);
```

## Design decisions

- One visual brief is created for each storyboard scene, preserving its scene ID and sequence.
- The default is 16:9 for educational video frames.
- Text is excluded from generated images by default so captions, labels, and typography can be rendered consistently later.
- Prompts include the scene learning objective and storyboard visual direction.
- Alt text is included as a starting point and should be reviewed for the final generated image.

## Scope and limitations

This module only prepares structured prompts. It does not generate, store, or inspect images and does not call an image-generation provider. Generated visuals must be reviewed for factual accuracy, accessibility, licensing, and consistency before publication.
