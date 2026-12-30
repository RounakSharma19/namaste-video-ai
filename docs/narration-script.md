# Scene-aligned narration scripts

The narration script layer attaches authored voice-over text to existing storyboard scenes. It is intentionally separate from AI generation and text-to-speech: callers supply the narration text, and this module estimates speaking time.

## Example

```ts
import { createNarrationScript } from "../src/narration-script.js";
import { exportNarrationScript } from "../src/export/narration-script.js";

const script = createNarrationScript(storyboard, {
  "scene-01": "A network is a group of connected devices.",
  "scene-02": "Devices exchange information using agreed protocols.",
}, { wordsPerMinute: 135 });

const recordingDraft = exportNarrationScript(script);
```

## Timing review

Each scene reports its allocated storyboard duration, estimated narration duration, and a `fitsScene` flag. The estimate uses word count and a configurable speaking rate; it does not account for pauses, emphasis, pronunciation, or actual recorded audio.

Scenes marked as over budget should be shortened, given more time in the storyboard, or recorded at a deliberate pace and reviewed. The total estimate is a planning aid, not a guarantee of final runtime.

## Input requirements

- Supply narration for every storyboard scene.
- Use the exact `sceneId` values from the storyboard.
- Do not supply IDs that are not present in the storyboard.
- Narration text must not be empty.
