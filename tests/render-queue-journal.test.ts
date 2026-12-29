import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createRenderJob } from "../src/render-job.js";
import type { MediaAsset } from "../src/media-assets.js";
import { RenderQueue } from "../src/render/render-queue.js";
import {
  readRenderQueueJournal,
  RenderQueueJournal,
} from "../src/render/render-queue-journal.js";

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

test("journals lifecycle and progress snapshots as JSONL", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-queue-journal-"));
  const filePath = join(directory, "nested", "events.jsonl");
  try {
    const queue = new RenderQueue({
      execute: async (_job, _signal, progress) => {
        progress({ outTimeSeconds: 12, percent: 40 });
      },
    });
    const journal = new RenderQueueJournal(queue, filePath);
    queue.enqueue(fixtureJob(), "journal-job");
    await queue.waitForIdle();
    await journal.close();

    const records = await readRenderQueueJournal(filePath);
    assert.deepEqual(records.map((record) => record.entry.status), [
      "queued", "running", "running", "succeeded",
    ]);
    assert.ok(records.every((record) => record.schemaVersion === 1));
    assert.ok(records.every((record) => Number.isFinite(Date.parse(record.recordedAt))));
    assert.equal(records[2].entry.progress.percent, 40);
    assert.equal(records[3].entry.progress.percent, 100);
    assert.equal(records[3].entry.id, "journal-job");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("close stops recording subsequent queue events", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-queue-journal-"));
  const filePath = join(directory, "events.jsonl");
  try {
    const queue = new RenderQueue({ execute: async () => undefined });
    const journal = new RenderQueueJournal(queue, filePath);
    await journal.close();
    queue.enqueue(fixtureJob(), "after-close");
    await queue.waitForIdle();
    assert.deepEqual(await readRenderQueueJournal(filePath), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("returns an empty list for a journal that does not exist", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-queue-journal-"));
  try {
    assert.deepEqual(await readRenderQueueJournal(join(directory, "missing.jsonl")), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("reports malformed and unsupported records with line numbers", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-queue-journal-"));
  const filePath = join(directory, "broken.jsonl");
  try {
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(filePath, '{"schemaVersion":9}\nnot-json\n', "utf8"));
    await assert.rejects(readRenderQueueJournal(filePath), /line 1/);
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(filePath, '{"schemaVersion":1}\nnot-json\n', "utf8"));
    await assert.rejects(readRenderQueueJournal(filePath), /line 1/);
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(filePath, 'not-json\n', "utf8"));
    await assert.rejects(readRenderQueueJournal(filePath), /line 1/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
