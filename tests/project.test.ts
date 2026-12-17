import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.ts";
import { createStoryboard } from "../src/storyboard.ts";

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
