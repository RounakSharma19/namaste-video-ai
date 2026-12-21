# Audio Production Planning

The audio planner creates a structured cue sheet from a storyboard so an editor can plan narration, background music, and scene transitions consistently.

## Example

```ts
import { createAudioProductionPlan } from "../src/audio-plan.js";
import { createStoryboard } from "../src/storyboard.js";

const storyboard = createStoryboard(lessonPlan);
const audioPlan = createAudioProductionPlan(storyboard, {
  musicMood: "curious",
  transitionSound: "gentle-chime",
  musicVolume: 0.16,
  narrationVolume: 1,
  duckMusicDuringNarration: true,
});
```

## What it produces

- One continuous background-music bed spanning the lesson.
- A configurable mood: calm, curious, uplifting, or focused.
- A transition cue at the start of every scene after the first.
- Independent music and narration volume targets from 0 to 1.
- A narration-ducking preference so an editor or future renderer can lower music under speech.

Set `transitionSound: "none"` to omit transition cues. Cue timings are derived from cumulative scene durations, not waveform analysis.

## Export

Use `serializeAudioProductionPlan` to produce validated, formatted JSON, or `parseAudioProductionPlanJson` to parse and validate an existing cue sheet.

## Current boundary

This module only plans audio. It does not generate voice, synthesize music or sound effects, fetch licensed tracks, inspect audio, or render a mixed soundtrack. Before production, select properly licensed assets and review cue timing in the target editor.
