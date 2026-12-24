import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createRenderJob } from "../src/render-job.js";
import type { MediaAsset } from "../src/media-assets.js";
import { RenderQueue } from "../src/render/render-queue.js";
import type { RenderExecutor } from "../src/render/render-queue-types.js";

function fixtureJob() {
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
    uri: "./scene-" + index + ".png",
  }));
  return createRenderJob(storyboard, assets, { outputUri: "./lesson.mp4" });
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

test("runs queued jobs and records successful completion", async () => {
  const executor: RenderExecutor = async (_job, _signal, progress) => {
    progress({ outTimeSeconds: 15, percent: 50 });
  };
  const queue = new RenderQueue({ execute: executor });
  const updates: string[] = [];
  queue.subscribe((entry) => updates.push(entry.status));
  const created = queue.enqueue(fixtureJob(), "lesson-1");
  assert.equal(created.status, "queued");
  await queue.waitForIdle();
  const finished = queue.get("lesson-1");
  assert.equal(finished?.status, "succeeded");
  assert.equal(finished?.progress.percent, 100);
  assert.ok(finished?.startedAt);
  assert.ok(finished?.completedAt);
  assert.ok(updates.includes("running"));
  assert.ok(updates.includes("succeeded"));
});

test("respects the configured concurrency limit", async () => {
  let active = 0;
  let maximum = 0;
  const executor: RenderExecutor = async () => {
    active += 1;
    maximum = Math.max(maximum, active);
    await tick();
    active -= 1;
  };
  const queue = new RenderQueue({ concurrency: 2, execute: executor });
  queue.enqueue(fixtureJob(), "a");
  queue.enqueue(fixtureJob(), "b");
  queue.enqueue(fixtureJob(), "c");
  await queue.waitForIdle();
  assert.equal(maximum, 2);
  assert.equal(queue.list("succeeded").length, 3);
});

test("cancels a queued job without starting it", async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let calls = 0;
  const executor: RenderExecutor = async () => {
    calls += 1;
    await gate;
  };
  const queue = new RenderQueue({ execute: executor });
  queue.enqueue(fixtureJob(), "running");
  await tick();
  queue.enqueue(fixtureJob(), "waiting");
  assert.equal(queue.cancel("waiting"), true);
  release();
  await queue.waitForIdle();
  assert.equal(calls, 1);
  assert.equal(queue.get("waiting")?.status, "cancelled");
  assert.equal(queue.cancel("waiting"), false);
});

test("aborts an active render and marks it cancelled", async () => {
  const executor: RenderExecutor = (_job, signal) => new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => {
      const error = new Error("aborted");
      error.name = "AbortError";
      reject(error);
    }, { once: true });
  });
  const queue = new RenderQueue({ execute: executor });
  queue.enqueue(fixtureJob(), "cancel-me");
  await tick();
  assert.equal(queue.cancel("cancel-me"), true);
  await queue.waitForIdle();
  assert.equal(queue.get("cancel-me")?.status, "cancelled");
});

test("records execution errors and exposes defensive snapshots", async () => {
  const queue = new RenderQueue({ execute: async () => { throw new Error("encoder unavailable"); } });
  const initial = queue.enqueue(fixtureJob(), "broken");
  initial.progress.percent = 88;
  await queue.waitForIdle();
  const failed = queue.get("broken");
  assert.equal(failed?.status, "failed");
  assert.equal(failed?.error, "encoder unavailable");
  assert.equal(failed?.progress.percent, 0);
  assert.equal(queue.list("failed").length, 1);
});

test("rejects invalid concurrency and duplicate IDs", () => {
  assert.throws(() => new RenderQueue({ concurrency: 0 }), /concurrency/);
  const queue = new RenderQueue({ execute: async () => undefined });
  queue.enqueue(fixtureJob(), "same");
  assert.throws(() => queue.enqueue(fixtureJob(), "same"), /already exists/);
});
