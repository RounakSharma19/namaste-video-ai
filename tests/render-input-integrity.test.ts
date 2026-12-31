import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RenderJob } from "../src/render-job.js";
import {
  createRenderInputSnapshot,
  verifyRenderInputSnapshot,
} from "../src/render/render-input-integrity.js";

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), "namaste-integrity-"));
  await mkdir(join(directory, "media"));
  const image = join(directory, "media", "scene.png");
  const audio = join(directory, "media", "voice.wav");
  await writeFile(image, Buffer.from("image bytes"));
  await writeFile(audio, Buffer.from("audio bytes"));
  const job = {
    jobVersion: 1, title: "Integrity test",
    output: { uri: join(directory, "out.mp4"), width: 1920, height: 1080, framesPerSecond: 30, format: "mp4", videoCodec: "libx264" },
    totalDurationSeconds: 5,
    scenes: [{ sceneId: "s1", sequence: 1, startSeconds: 0, durationSeconds: 5, imageUri: image, narrationAudioUri: audio }],
    warnings: [],
  } as RenderJob;
  return { directory, image, audio, job };
}

test("captures unique input files with SHA-256 digests", async () => {
  const f = await fixture();
  try {
    f.job.scenes.push({ ...f.job.scenes[0], sceneId: "s2", sequence: 2 });
    const snapshot = await createRenderInputSnapshot(f.job);
    assert.equal(snapshot.schemaVersion, 1);
    assert.equal(snapshot.inputs.length, 2);
    assert.ok(snapshot.inputs.every((item) => /^[a-f0-9]{64}$/.test(item.sha256)));
    assert.equal((await verifyRenderInputSnapshot(snapshot)).valid, true);
  } finally { await rm(f.directory, { recursive: true, force: true }); }
});

test("detects changed bytes even when file size stays the same", async () => {
  const f = await fixture();
  try {
    const snapshot = await createRenderInputSnapshot(f.job);
    await writeFile(f.image, Buffer.from("other bytes"));
    const result = await verifyRenderInputSnapshot(snapshot);
    assert.equal(result.valid, false);
    assert.equal(result.issues[0]?.code, "changed");
  } finally { await rm(f.directory, { recursive: true, force: true }); }
});

test("reports removed input files", async () => {
  const f = await fixture();
  try {
    const snapshot = await createRenderInputSnapshot(f.job);
    await rm(f.audio);
    const result = await verifyRenderInputSnapshot(snapshot);
    assert.equal(result.valid, false);
    assert.ok(result.issues.some((issue) => issue.code === "missing"));
  } finally { await rm(f.directory, { recursive: true, force: true }); }
});
