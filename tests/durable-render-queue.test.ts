import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createRenderJob } from "../src/render-job.js";
import type { MediaAsset } from "../src/media-assets.js";
import { RenderQueue } from "../src/render/render-queue.js";
import { DurableRenderQueue } from "../src/render/durable-render-queue.js";
import { FileDurableRenderQueueStore } from "../src/render/durable-queue-store.js";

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
    id: "image-" + index, sceneId: scene.sceneId, kind: "image",
    title: "Scene image " + index, status: "approved", uri: "./scene-" + index + ".png",
  }));
  return createRenderJob(storyboard, assets, { outputUri: "./lesson.mp4" });
}

test("persists job lifecycle and terminal state", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-durable-queue-"));
  try {
    const store = new FileDurableRenderQueueStore(join(directory, "state", "queue.json"));
    const queue = new RenderQueue({ execute: async () => undefined });
    const durable = await DurableRenderQueue.open(queue, store);
    const created = await durable.enqueue(fixtureJob(), "complete-job");
    assert.equal(created.status, "queued");
    await durable.waitForIdle();
    assert.equal(durable.get("complete-job")?.status, "succeeded");
    await durable.close();

    const reopened = await DurableRenderQueue.open(
      new RenderQueue({ execute: async () => undefined }), store,
    );
    assert.equal(reopened.get("complete-job")?.status, "succeeded");
    await reopened.close();
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("recovers queued work and marks interrupted running work failed", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-durable-queue-"));
  try {
    const store = new FileDurableRenderQueueStore(join(directory, "queue.json"));
    const queue = new RenderQueue({ execute: async () => undefined });
    const durable = await DurableRenderQueue.open(queue, store);
    await durable.enqueue(fixtureJob(), "queued-job");
    await durable.waitForIdle();
    await durable.close();

    const records = await store.load();
    const saved = records[0];
    saved.entry.status = "running";
    saved.entry.startedAt = new Date().toISOString();
    await store.save([saved]);

    const recoveredQueue = new RenderQueue({ execute: async () => undefined });
    const recovered = await DurableRenderQueue.open(recoveredQueue, store);
    assert.equal(recovered.get("queued-job")?.status, "failed");
    assert.match(recovered.get("queued-job")?.error ?? "", /manual retry/);
    await recovered.close();
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("rejects malformed state rather than silently discarding it", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-durable-queue-"));
  try {
    const store = new FileDurableRenderQueueStore(join(directory, "queue.json"));
    const { writeFile } = await import("node:fs/promises");
    await writeFile(store.filePath, '{"schemaVersion":2,"records":[]}', "utf8");
    await assert.rejects(store.load(), /Unsupported durable/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
