import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RenderJob } from "../src/render-job.js";
import { inspectRenderInputs, assertRenderInputsReady } from "../src/render/render-preflight.js";

async function withDirectory(run: (directory: string) => Promise<void>): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), "namaste-render-preflight-"));
  try { await run(directory); } finally { await rm(directory, { recursive: true, force: true }); }
}
function fixture(directory: string): RenderJob {
  return {
    jobVersion: 1, title: "Test lesson",
    output: { uri: join(directory, "out.mp4"), width: 1080, height: 1920, framesPerSecond: 30, format: "mp4", videoCodec: "libx264" },
    totalDurationSeconds: 4,
    scenes: [{ sceneId: "s1", sequence: 1, startSeconds: 0, durationSeconds: 4,
      imageUri: join(directory, "scene.png"), narrationAudioUri: join(directory, "voice.wav"),
      subtitleUri: join(directory, "captions.srt") }],
    warnings: [],
  };
}
test("accepts readable scene assets and a writable output directory", async () => withDirectory(async (directory) => {
  const render = fixture(directory);
  const inputs = [render.scenes[0]!.imageUri, render.scenes[0]!.narrationAudioUri!, render.scenes[0]!.subtitleUri!];
  await Promise.all(inputs.map((path) => writeFile(path, "fixture")));
  const result = await inspectRenderInputs(render);
  assert.equal(result.ready, true);
  assert.equal(result.checkedInputs, 3);
  await assertRenderInputsReady(render);
}));
test("reports missing scene assets before rendering", async () => withDirectory(async (directory) => {
  const result = await inspectRenderInputs(fixture(directory));
  assert.equal(result.ready, false);
  assert.equal(result.issues.filter((item) => item.code === "missing_input").length, 3);
}));
test("rejects remote media URIs", async () => withDirectory(async (directory) => {
  const render = fixture(directory);
  render.scenes[0]!.imageUri = "https://example.com/scene.png";
  const result = await inspectRenderInputs(render);
  assert.equal(result.issues.some((item) => item.code === "unsupported_uri"), true);
}));
test("prevents output from overwriting one of its own inputs", async () => withDirectory(async (directory) => {
  const render = fixture(directory);
  render.output.uri = render.scenes[0]!.imageUri;
  const result = await inspectRenderInputs(render);
  assert.equal(result.issues.some((item) => item.code === "input_output_collision"), true);
}));
