import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { estimateNarrationDuration } from "../src/narration.js";
import { createTimeline } from "../src/timeline.js";
import { createCaptionCues } from "../src/captions.js";
import { buildLessonPlanPrompt } from "../src/prompts/lesson-plan.prompt.js";
import { parseStoryboardJson, serializeStoryboard } from "../src/export/storyboard-json.js";
import { exportStoryboardMarkdown } from "../src/export/storyboard-markdown.js";
import { exportSrt, exportWebVtt } from "../src/export/captions.js";
import { validateStoryboard } from "../src/validation/storyboard-validator.js";

function sampleStoryboard() {
  const result = createLessonPlan({
    topic: "HTTP basics",
    audience: "New developers",
    targetDurationMinutes: 1,
    learningObjectives: ["Understand requests", "Understand responses"],
  });
  assert.equal(result.success, true);
  if (!result.success) throw new Error("Sample lesson plan should be valid");
  return createStoryboard(result.plan);
}

test("creates one scene for each learning objective", () => {
  const result = createLessonPlan({
    topic: "HTTP basics",
    audience: "New developers",
    targetDurationMinutes: 2,
    learningObjectives: ["Understand requests", "Understand responses"],
  });
  assert.equal(result.success, true);
  if (!result.success) return;
  assert.equal(result.plan.scenes.length, 2);
  assert.equal(result.plan.scenes[0].objective, "Understand requests");
});

test("rejects invalid lesson input", () => {
  const result = createLessonPlan({
    topic: " ",
    audience: "",
    targetDurationMinutes: 0,
    learningObjectives: [],
  });
  assert.equal(result.success, false);
  if (result.success) return;
  assert.deepEqual(result.errors, [
    "topic_required",
    "audience_required",
    "duration_must_be_positive",
    "at_least_one_objective_required",
  ]);
});

test("distributes all requested seconds across scenes", () => {
  const result = createLessonPlan({
    topic: "Networks",
    audience: "Beginners",
    targetDurationMinutes: 1,
    learningObjectives: ["A", "B", "C"],
  });
  assert.equal(result.success, true);
  if (!result.success) return;
  const total = result.plan.scenes.reduce((sum, scene) => sum + scene.estimatedDurationSeconds, 0);
  assert.equal(total, 60);
});

test("converts a lesson plan into an ordered storyboard", () => {
  const storyboard = sampleStoryboard();
  assert.equal(storyboard.lessonTitle, "HTTP basics");
  assert.equal(storyboard.scenes.length, 2);
  assert.equal(storyboard.scenes[0].sequence, 1);
  assert.equal(storyboard.totalDurationSeconds, 60);
});

test("estimates narration duration from whitespace-separated words", () => {
  const estimate = estimateNarrationDuration("One two three four", 120);
  assert.equal(estimate.wordCount, 4);
  assert.equal(estimate.estimatedDurationSeconds, 2);
});

test("rejects a non-positive narration speaking rate", () => {
  assert.throws(() => estimateNarrationDuration("Hello", 0), RangeError);
});

test("creates cumulative timeline boundaries", () => {
  const timeline = createTimeline(sampleStoryboard());
  assert.equal(timeline.scenes[0].startSeconds, 0);
  assert.equal(timeline.scenes[0].endSeconds, 30);
  assert.equal(timeline.scenes[1].startSeconds, 30);
  assert.equal(timeline.totalDurationSeconds, 60);
});

test("builds a provider-neutral lesson planning prompt", () => {
  const messages = buildLessonPlanPrompt({
    topic: "How DNS works",
    audience: "Beginners",
    targetDurationMinutes: 4,
    learningObjectives: ["Define DNS", "Explain name resolution"],
  });
  assert.equal(messages[0].role, "system");
  assert.equal(messages[1].role, "user");
  assert.match(messages[1].content, /How DNS works/);
  assert.match(messages[0].content, /valid JSON only/);
});

test("serializes and parses storyboard JSON", () => {
  const storyboard = sampleStoryboard();
  const restored = parseStoryboardJson(serializeStoryboard(storyboard));
  assert.deepEqual(restored, storyboard);
});

test("rejects malformed or structurally invalid storyboard JSON", () => {
  assert.throws(() => parseStoryboardJson("{invalid"), SyntaxError);
  assert.throws(() => parseStoryboardJson(JSON.stringify({ title: "Missing fields" })), TypeError);
  const invalidScene = sampleStoryboard();
  (invalidScene.scenes[0] as { durationSeconds: number }).durationSeconds = Number.NaN;
  assert.throws(() => parseStoryboardJson(JSON.stringify(invalidScene)), /durationSeconds/);
});

test("validates scene identity, sequence, and duration totals", () => {
  const storyboard = sampleStoryboard();
  assert.equal(validateStoryboard(storyboard).valid, true);
  storyboard.scenes[1].sequence = 7;
  const result = validateStoryboard(storyboard);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes("sequence")));
});

test("exports a readable Markdown storyboard", () => {
  const markdown = exportStoryboardMarkdown(sampleStoryboard());
  assert.match(markdown, /^# HTTP basics/m);
  assert.match(markdown, /## Scene 1: Key idea 1/);
  assert.match(markdown, /Learning objective/);
  assert.match(markdown, /Visual direction/);
});

test("creates readable caption cues with proportional timing", () => {
  const cues = createCaptionCues("scene-01", "One two three four five six", 12, 3);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].text, "One two three");
  assert.equal(cues[0].startSeconds, 0);
  assert.equal(cues[0].endSeconds, 6);
  assert.equal(cues[1].endSeconds, 12);
});

test("returns no caption cues for empty narration and rejects invalid settings", () => {
  assert.deepEqual(createCaptionCues("scene-01", "   ", 10), []);
  assert.throws(() => createCaptionCues("scene-01", "Hello", 0), RangeError);
  assert.throws(() => createCaptionCues("scene-01", "Hello", 10, 0), RangeError);
});

test("exports valid SRT and WebVTT timestamps", () => {
  const cues = createCaptionCues("scene-01", "Hello world", 4, 1);
  const srt = exportSrt(cues);
  const vtt = exportWebVtt(cues);
  assert.match(srt, /00:00:00,000 --> 00:00:02,000/);
  assert.match(vtt, /^WEBVTT/m);
  assert.match(vtt, /00:00:00\.000 --> 00:00:02\.000/);
});

test("rejects overlapping or invalid caption cues", () => {
  const cues = createCaptionCues("scene-01", "One two", 4, 1);
  cues[1].startSeconds = 1;
  assert.throws(() => exportSrt(cues), /overlaps/);
});
