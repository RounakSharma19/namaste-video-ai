import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { RenderJob } from "../src/render-job.js";
import { renderToAtomicOutput } from "../src/render/atomic-output.js";

function makeJob(outputUri: string): RenderJob {
  return { jobVersion: 1, title: "Atomic test",
    output: { uri: outputUri, width: 1080, height: 1920, framesPerSecond: 30, format: "mp4", videoCodec: "libx264" },
    totalDurationSeconds: 2,
    scenes: [{ sceneId: "s1", sequence: 1, startSeconds: 0, durationSeconds: 2, imageUri: "./image.png" }], warnings: [] };
}
const valid = async () => ({ valid: true, issues: [] });

test("publishes validated output and supports file URLs", async () => {
  const dir = await mkdtemp(join(tmpdir(), "namaste-atomic-"));
  try {
    const destination = join(dir, "lesson.mp4");
    await writeFile(destination, "previous-good-video");
    let stagedUri = "";
    await renderToAtomicOutput(makeJob(pathToFileURL(destination).href), async (staged) => {
      stagedUri = staged.output.uri;
      assert.notEqual(stagedUri, pathToFileURL(destination).href);
      await writeFile(new URL(stagedUri), "new-good-video");
    }, valid);
    assert.equal(await readFile(destination, "utf8"), "new-good-video");
    assert.ok(stagedUri.includes(".partial.mp4"));
    assert.deepEqual(await readdir(dir), ["lesson.mp4"]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("preserves previous output and removes partial file after validation failure", async () => {
  const dir = await mkdtemp(join(tmpdir(), "namaste-atomic-"));
  try {
    const destination = join(dir, "lesson.mp4");
    await writeFile(destination, "previous-good-video");
    await assert.rejects(renderToAtomicOutput(makeJob(destination), async (staged) => {
      await writeFile(staged.output.uri, "incomplete");
    }, async () => ({ valid: false, issues: [{ code: "duration_mismatch", message: "too short" }] })), /validation failed/);
    assert.equal(await readFile(destination, "utf8"), "previous-good-video");
    assert.deepEqual(await readdir(dir), ["lesson.mp4"]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("removes staged output when renderer throws", async () => {
  const dir = await mkdtemp(join(tmpdir(), "namaste-atomic-"));
  try {
    const destination = join(dir, "lesson.mp4");
    await assert.rejects(renderToAtomicOutput(makeJob(destination), async (staged) => {
      await writeFile(staged.output.uri, "partial");
      throw new Error("encoder crashed");
    }, valid), /encoder crashed/);
    assert.deepEqual(await readdir(dir), []);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("does not publish when cancellation arrives before validation", async () => {
  const dir = await mkdtemp(join(tmpdir(), "namaste-atomic-"));
  try {
    const destination = join(dir, "lesson.mp4");
    await writeFile(destination, "previous-good-video");
    const controller = new AbortController();
    await assert.rejects(renderToAtomicOutput(makeJob(destination), async (staged) => {
      await writeFile(staged.output.uri, "rendered-but-cancelled");
      controller.abort(new Error("cancelled"));
    }, valid, controller.signal), /cancelled/);
    assert.equal(await readFile(destination, "utf8"), "previous-good-video");
    assert.deepEqual(await readdir(dir), ["lesson.mp4"]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
