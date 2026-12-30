import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createNarrationScript } from "../src/narration-script.js";
import { exportNarrationScript } from "../src/export/narration-script.js";

function fixture() {
  const result = createLessonPlan({
    topic: "HTTP basics",
    audience: "New developers",
    targetDurationMinutes: 1,
    learningObjectives: ["Understand requests", "Understand responses"],
  });
  assert.equal(result.success, true);
  if (!result.success) throw new Error("Expected valid lesson plan");
  return createStoryboard(result.plan);
}

test("creates a narration script aligned to storyboard scene IDs", () => {
  const storyboard = fixture();
  const script = createNarrationScript(storyboard, {
    "scene-01": "A client sends a request to a server.",
    "scene-02": "The server returns a response to the client.",
  }, { wordsPerMinute: 120 });

  assert.equal(script.scenes.length, 2);
  assert.equal(script.scenes[0].sceneId, storyboard.scenes[0].sceneId);
  assert.equal(script.wordsPerMinute, 120);
  assert.equal(script.allocatedDurationSeconds, 60);
  assert.equal(script.scenes[0].fitsScene, true);
});

test("rejects missing and unknown scene narration", () => {
  const storyboard = fixture();
  assert.throws(() => createNarrationScript(storyboard, {
    "scene-01": "Only one scene is covered.",
  }), /Missing narration/);
  assert.throws(() => createNarrationScript(storyboard, {
    "scene-01": "First scene.",
    "scene-02": "Second scene.",
    "scene-99": "Not part of this storyboard.",
  }), /Unknown scene IDs/);
});

test("flags narration that exceeds its scene allocation", () => {
  const storyboard = fixture();
  const longText = Array.from({ length: 160 }, () => "word").join(" ");
  const script = createNarrationScript(storyboard, {
    "scene-01": longText,
    "scene-02": "A short line.",
  }, { wordsPerMinute: 120 });
  assert.equal(script.scenes[0].fitsScene, false);
});

test("exports a readable recording draft with timing warnings", () => {
  const storyboard = fixture();
  const script = createNarrationScript(storyboard, {
    "scene-01": "Introduce the request.",
    "scene-02": "Explain the response.",
  });
  const output = exportNarrationScript(script);
  assert.match(output, /Narration Script: HTTP basics/);
  assert.match(output, /Scene 1: Key idea 1/);
  assert.match(output, /Introduce the request/);
});

test("rejects invalid speaking rates and empty narration", () => {
  const storyboard = fixture();
  const narration = { "scene-01": "First.", "scene-02": "Second." };
  assert.throws(() => createNarrationScript(storyboard, narration, { wordsPerMinute: 0 }), RangeError);
  assert.throws(() => createNarrationScript(storyboard, {
    "scene-01": "First.",
    "scene-02": "   ",
  }), /must not be empty/);
});
