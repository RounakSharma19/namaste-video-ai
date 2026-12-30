import test from "node:test";
import assert from "node:assert/strict";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createRenderJob } from "../src/render-job.js";
import type { MediaAsset } from "../src/media-assets.js";
import { RenderQueue } from "../src/render/render-queue.js";
import {
  RenderQueueAdmission,
  RenderQueueAdmissionError,
} from "../src/render/render-queue-admission.js";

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

function deferred() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => { release = resolve; });
  return { promise, release };
}

test("rejects jobs when the waiting capacity is full", async () => {
  const gate = deferred();
  const queue = new RenderQueue({ execute: async () => gate.promise });
  const admission = new RenderQueueAdmission(queue, { maxOutstanding: 3, maxQueued: 1 });
  admission.enqueue(fixtureJob(), "running");
  await new Promise((resolve) => setImmediate(resolve));
  admission.enqueue(fixtureJob(), "waiting");
  assert.throws(
    () => admission.enqueue(fixtureJob(), "overflow"),
    (error: unknown) => error instanceof RenderQueueAdmissionError &&
      error.code === "QUEUE_WAITING_CAPACITY" && error.retryAfterMs === 5_000,
  );
  gate.release();
  await queue.waitForIdle();
});

test("rejects when running plus queued jobs reach total capacity", async () => {
  const gate = deferred();
  const queue = new RenderQueue({ concurrency: 1, execute: async () => gate.promise });
  const admission = new RenderQueueAdmission(queue, { maxOutstanding: 2, maxQueued: 1 }, 2500);
  admission.enqueue(fixtureJob(), "first");
  await new Promise((resolve) => setImmediate(resolve));
  admission.enqueue(fixtureJob(), "second");
  assert.throws(
    () => admission.enqueue(fixtureJob(), "third"),
    (error: unknown) => error instanceof RenderQueueAdmissionError &&
      error.code === "QUEUE_CAPACITY" && error.retryAfterMs === 2500,
  );
  gate.release();
  await queue.waitForIdle();
});

test("capacity becomes available after a queued job is cancelled", async () => {
  const gate = deferred();
  const queue = new RenderQueue({ execute: async () => gate.promise });
  const admission = new RenderQueueAdmission(queue, { maxOutstanding: 2, maxQueued: 1 });
  admission.enqueue(fixtureJob(), "active");
  await new Promise((resolve) => setImmediate(resolve));
  admission.enqueue(fixtureJob(), "waiting");
  assert.equal(queue.cancel("waiting"), true);
  assert.equal(admission.snapshot().queued, 0);
  assert.equal(admission.enqueue(fixtureJob(), "replacement").status, "queued");
  gate.release();
  await queue.waitForIdle();
});

test("validates limits and reports live queue counts", async () => {
  const queue = new RenderQueue({ execute: async () => undefined });
  assert.throws(() => new RenderQueueAdmission(queue, { maxOutstanding: 1, maxQueued: 1 }), /less than/);
  const admission = new RenderQueueAdmission(queue, { maxOutstanding: 4, maxQueued: 3 });
  admission.enqueue(fixtureJob(), "quick");
  await queue.waitForIdle();
  assert.deepEqual(admission.snapshot(), {
    queued: 0,
    running: 0,
    outstanding: 0,
    limits: { maxOutstanding: 4, maxQueued: 3 },
  });
});
