import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createVisualAssetPlan } from "../src/visual-assets.js";
import { exportVisualAssetPlanJson } from "../src/export/visual-assets-json.js";

function fixture() {
  const result = createLessonPlan({
    topic: "How the web works",
    audience: "Beginners",
    targetDurationMinutes: 2,
    learningObjectives: ["Explain a browser request", "Explain a server response"],
  });
  assert.equal(result.success, true);
  if (!result.success) throw new Error("Expected valid lesson plan");
  return createStoryboard(result.plan);
}

test("creates one visual brief for each storyboard scene", () => {
  const storyboard = fixture();
  const plan = createVisualAssetPlan(storyboard);
  assert.equal(plan.assets.length, storyboard.scenes.length);
  assert.equal(plan.assets[0].sceneId, storyboard.scenes[0].sceneId);
  assert.equal(plan.assets[0].aspectRatio, "16:9");
  assert.match(plan.assets[0].prompt, /Explain a browser request/);
});

test("supports visual style, aspect ratio, and background context options", () => {
  const plan = createVisualAssetPlan(fixture(), {
    aspectRatio: "9:16",
    style: "whiteboard",
    backgroundContext: "Use a light background.",
  });
  assert.equal(plan.assets[0].aspectRatio, "9:16");
  assert.equal(plan.assets[0].style, "whiteboard");
  assert.match(plan.assets[0].prompt, /Use a light background/);
});

test("recommends adding text during composition by default", () => {
  const asset = createVisualAssetPlan(fixture()).assets[0];
  assert.equal(asset.textOverlayRecommended, true);
  assert.match(asset.prompt, /Do not render words/);
});

test("can explicitly request short labels in generated visuals", () => {
  const asset = createVisualAssetPlan(fixture(), { includeTextInImage: true }).assets[0];
  assert.equal(asset.textOverlayRecommended, false);
  assert.match(asset.prompt, /short, correctly spelled labels/);
});

test("rejects empty storyboards", () => {
  const storyboard = fixture();
  storyboard.scenes = [];
  assert.throws(() => createVisualAssetPlan(storyboard), /at least one scene/);
});

test("exports a visual asset plan as JSON and rejects duplicate scene IDs", () => {
  const plan = createVisualAssetPlan(fixture());
  const restored = JSON.parse(exportVisualAssetPlanJson(plan)) as typeof plan;
  assert.deepEqual(restored, plan);
  plan.assets[1].sceneId = plan.assets[0].sceneId;
  assert.throws(() => exportVisualAssetPlanJson(plan), /Duplicate/);
});
