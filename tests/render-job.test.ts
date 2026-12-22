import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createRenderJob } from "../src/render-job.js";
import { parseRenderJobJson, serializeRenderJob, validateRenderJob } from "../src/export/render-job-json.js";
import type { MediaAsset } from "../src/media-assets.js";

function fixture() {
  const result = createLessonPlan({
    topic: "HTTP basics",
    audience: "New developers",
    targetDurationMinutes: 1,
    learningObjectives: ["Understand requests", "Understand responses"],
  });
  assert.equal(result.success, true);
  if (!result.success) throw new Error("Expected valid lesson plan");
  const storyboard = createStoryboard(result.plan);
  const assets: MediaAsset[] = storyboard.scenes.map((scene, index) => ({
    id: "image-" + index,
    sceneId: scene.sceneId,
    kind: "image",
    title: "Scene image " + index,
    status: "approved",
    uri: "./assets/scene-" + index + ".png",
  }));
  return { storyboard, assets };
}

test("creates ordered render scenes with cumulative timing", () => {
  const { storyboard, assets } = fixture();
  const job = createRenderJob(storyboard, assets, { outputUri: "./out.mp4" });
  assert.equal(job.totalDurationSeconds, 60);
  assert.equal(job.output.width, 1920);
  assert.equal(job.scenes[0].startSeconds, 0);
  assert.equal(job.scenes[1].startSeconds, 30);
  assert.equal(job.warnings.length, 2);
});

test("attaches approved audio and subtitle assets", () => {
  const { storyboard, assets } = fixture();
  assets.push(
    { id: "audio-1", sceneId: "scene-01", kind: "audio", title: "Narration", status: "approved", uri: "./voice.wav" },
    { id: "subs-1", sceneId: "scene-01", kind: "subtitle", title: "Captions", status: "approved", uri: "./captions.vtt" },
  );
  const job = createRenderJob(storyboard, assets, { outputUri: "./out.webm", format: "webm" });
  assert.equal(job.scenes[0].narrationAudioUri, "./voice.wav");
  assert.equal(job.scenes[0].subtitleUri, "./captions.vtt");
  assert.equal(job.output.videoCodec, "libvpx-vp9");
});

test("requires an approved image for every scene", () => {
  const { storyboard, assets } = fixture();
  assets[0].status = "ready";
  assert.throws(() => createRenderJob(storyboard, assets, { outputUri: "./out.mp4" }), /Missing approved image/);
});

test("rejects invalid render settings", () => {
  const { storyboard, assets } = fixture();
  assert.throws(() => createRenderJob(storyboard, assets, { outputUri: "./out.mp4", width: 1919 }), /even integer/);
  assert.throws(() => createRenderJob(storyboard, assets, { outputUri: "./out.mp4", framesPerSecond: 240 }), /frame/);
});

test("round-trips a validated render job manifest", () => {
  const { storyboard, assets } = fixture();
  const job = createRenderJob(storyboard, assets, { outputUri: "./out.mp4" });
  assert.deepEqual(parseRenderJobJson(serializeRenderJob(job)), job);
});

test("rejects non-contiguous timing and mismatched totals", () => {
  const { storyboard, assets } = fixture();
  const job = createRenderJob(storyboard, assets, { outputUri: "./out.mp4" });
  job.scenes[1].startSeconds = 12;
  assert.throws(() => validateRenderJob(job), /contiguous/);
});
