import test from "node:test";
import assert from "node:assert/strict";
import type { RenderJob } from "../src/render-job.js";
import { validateRenderedOutput } from "../src/render/output-validation.js";

const job = {
  totalDurationSeconds: 12,
  output: { uri: "/tmp/lesson.mp4", width: 1080, height: 1920, format: "mp4", framesPerSecond: 30 },
  scenes: [{ narrationAudioUri: "/tmp/voice.wav" }],
} as RenderJob;

test("accepts output with expected video, narration, dimensions and duration", async () => {
  const result = await validateRenderedOutput(job, { probe: async () => ({
    format: { duration: "12.2" },
    streams: [{ codec_type: "video", width: 1080, height: 1920 }, { codec_type: "audio" }],
  }) });
  assert.equal(result.valid, true);
  assert.deepEqual(result.issues, []);
});

test("reports missing audio and incorrect dimensions", async () => {
  const result = await validateRenderedOutput(job, { probe: async () => ({
    format: { duration: "12" }, streams: [{ codec_type: "video", width: 720, height: 1280 }],
  }) });
  assert.equal(result.valid, false);
  assert.deepEqual(result.issues.map((issue) => issue.code), ["dimensions_mismatch", "missing_audio"]);
});

test("rejects duration outside the configured tolerance", async () => {
  const result = await validateRenderedOutput(job, { probe: async () => ({
    format: { duration: "9" }, streams: [{ codec_type: "video", width: 1080, height: 1920 }, { codec_type: "audio" }],
  }) });
  assert.equal(result.issues.some((issue) => issue.code === "duration_mismatch"), true);
});

test("returns a structured failure when probing fails", async () => {
  const result = await validateRenderedOutput(job, { probe: async () => { throw new Error("corrupt file"); } });
  assert.equal(result.valid, false);
  assert.equal(result.issues[0]?.code, "probe_failed");
});
