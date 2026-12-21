import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createAudioProductionPlan } from "../src/audio-plan.js";
import {
  parseAudioProductionPlanJson,
  serializeAudioProductionPlan,
  validateAudioProductionPlan,
} from "../src/export/audio-plan-json.js";

function sampleStoryboard() {
  const result = createLessonPlan({
    topic: "HTTP basics",
    audience: "New developers",
    targetDurationMinutes: 1,
    learningObjectives: ["Understand requests", "Understand responses"],
  });
  assert.equal(result.success, true);
  if (!result.success) throw new Error("Expected valid lesson");
  return createStoryboard(result.plan);
}

test("creates a continuous music bed and transitions between scenes", () => {
  const plan = createAudioProductionPlan(sampleStoryboard());
  assert.equal(plan.totalDurationSeconds, 60);
  assert.deepEqual(plan.musicBed, {
    mood: "calm",
    startSeconds: 0,
    endSeconds: 60,
    volume: 0.18,
    duckDuringNarration: true,
  });
  assert.equal(plan.transitionCues.length, 1);
  assert.equal(plan.transitionCues[0].startSeconds, 30);
  assert.equal(plan.transitionCues[0].endSeconds, 31);
});

test("supports custom audio direction and disabling transitions", () => {
  const plan = createAudioProductionPlan(sampleStoryboard(), {
    musicMood: "uplifting",
    transitionSound: "none",
    musicVolume: 0.1,
    narrationVolume: 0.9,
    duckMusicDuringNarration: false,
  });
  assert.equal(plan.musicBed.mood, "uplifting");
  assert.equal(plan.musicBed.volume, 0.1);
  assert.equal(plan.narration.targetVolume, 0.9);
  assert.equal(plan.musicBed.duckDuringNarration, false);
  assert.equal(plan.transitionCues.length, 0);
});

test("rejects invalid volume levels and unsupported options", () => {
  assert.throws(() => createAudioProductionPlan(sampleStoryboard(), { musicVolume: 1.1 }), RangeError);
  assert.throws(() => createAudioProductionPlan(sampleStoryboard(), {
    musicMood: "dramatic" as "calm",
  }), TypeError);
});

test("round-trips an audio plan through validated JSON", () => {
  const plan = createAudioProductionPlan(sampleStoryboard());
  assert.deepEqual(parseAudioProductionPlanJson(serializeAudioProductionPlan(plan)), plan);
});

test("rejects duplicate cue IDs and out-of-range cue timing", () => {
  const plan = createAudioProductionPlan(sampleStoryboard());
  plan.transitionCues.push({ ...plan.transitionCues[0] });
  assert.throws(() => validateAudioProductionPlan(plan), /unique/);

  const invalid = createAudioProductionPlan(sampleStoryboard());
  invalid.transitionCues[0].endSeconds = 90;
  assert.throws(() => validateAudioProductionPlan(invalid), /outside/);
});

test("rejects malformed audio plan JSON", () => {
  assert.throws(() => parseAudioProductionPlanJson("{invalid"), SyntaxError);
  assert.throws(() => parseAudioProductionPlanJson(JSON.stringify({ lessonTitle: "Only a title" })));
});
