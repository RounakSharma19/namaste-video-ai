import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RenderJob } from "../src/render-job.js";
import { renderToAtomicOutput } from "../src/render/atomic-output.js";

test("a failed output gate never publishes an incomplete export", async () => {
  const dir = await mkdtemp(join(tmpdir(), "namaste-render-gate-"));
  try {
    const output = join(dir, "final.mp4");
    await writeFile(output, "known-good");
    const job: RenderJob = { jobVersion: 1, title: "Lesson",
      output: { uri: output, width: 1080, height: 1920, framesPerSecond: 30, format: "mp4", videoCodec: "libx264" },
      totalDurationSeconds: 3,
      scenes: [{ sceneId: "one", sequence: 1, startSeconds: 0, durationSeconds: 3, imageUri: "./one.png" }], warnings: [] };
    await assert.rejects(renderToAtomicOutput(job, async (staged) => {
      await writeFile(staged.output.uri, "truncated");
    }, async () => ({ valid: false, issues: [{ code: "invalid_duration", message: "truncated output" }] })));
    assert.equal(await readFile(output, "utf8"), "known-good");
    assert.deepEqual(await readdir(dir), ["final.mp4"]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
