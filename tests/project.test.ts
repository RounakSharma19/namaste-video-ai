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
