import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";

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
  const result = createLessonPlan({
    topic: "Databases",
    audience: "Students",
    targetDurationMinutes: 1,
    learningObjectives: ["Define a table", "Explain a query"],
  });

  assert.equal(result.success, true);
  if (!result.success) return;
  const storyboard = createStoryboard(result.plan);

  assert.equal(storyboard.lessonTitle, "Databases");
  assert.equal(storyboard.scenes.length, 2);
  assert.equal(storyboard.scenes[0].sequence, 1);
  assert.equal(storyboard.totalDurationSeconds, 60);
});

import { estimateNarrationDuration } from "../src/narration.js";
import { createTimeline } from "../src/timeline.js";

test("estimates narration duration from whitespace-separated words", () => {
  const estimate = estimateNarrationDuration("One two three four", 120);
  assert.equal(estimate.wordCount, 4);
  assert.equal(estimate.estimatedDurationSeconds, 2);
});

test("rejects a non-positive narration speaking rate", () => {
  assert.throws(() => estimateNarrationDuration("Hello", 0), RangeError);
});

test("creates cumulative timeline boundaries", () => {
  const result = createLessonPlan({
    topic: "Web basics",
    audience: "Learners",
    targetDurationMinutes: 1,
    learningObjectives: ["Learn URLs", "Learn HTTP"],
  });
  assert.equal(result.success, true);
  if (!result.success) return;

  const timeline = createTimeline(createStoryboard(result.plan));
  assert.equal(timeline.scenes[0].startSeconds, 0);
  assert.equal(timeline.scenes[0].endSeconds, 30);
  assert.equal(timeline.scenes[1].startSeconds, 30);
  assert.equal(timeline.totalDurationSeconds, 60);
});

import { buildLessonPlanPrompt } from "../src/prompts/lesson-plan.prompt.js";
import { serializeStoryboard, parseStoryboardJson } from "../src/export/storyboard-json.js";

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
  const plan = createLessonPlan({
    topic: "APIs",
    audience: "Junior developers",
    targetDurationMinutes: 1,
    learningObjectives: ["Understand endpoints"],
  });
  assert.equal(plan.success, true);
  if (!plan.success) return;

  const storyboard = createStoryboard(plan.plan);
  const restored = parseStoryboardJson(serializeStoryboard(storyboard));
  assert.deepEqual(restored, storyboard);
});

test("rejects malformed storyboard JSON", () => {
  assert.throws(() => parseStoryboardJson("{invalid"), SyntaxError);
  assert.throws(() => parseStoryboardJson(JSON.stringify({ title: "Missing fields" })), TypeError);
});
