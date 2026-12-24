import test from "node:test";
import assert from "node:assert/strict";
import { buildFfmpegCommand } from "../src/render/ffmpeg-command.js";
import { runFfmpeg } from "../src/render/ffmpeg-runner.js";
import { createLessonPlan } from "../src/index.js";
import { createStoryboard } from "../src/storyboard.js";
import { createRenderJob } from "../src/render-job.js";
import type { MediaAsset } from "../src/media-assets.js";

function sampleJob(withAudio = true) {
  const result = createLessonPlan({
    topic: "HTTP basics",
    audience: "New developers",
    targetDurationMinutes: 1,
    learningObjectives: ["Requests", "Responses"],
  });
  assert.equal(result.success, true);
  if (!result.success) throw new Error("Expected valid lesson");
  const storyboard = createStoryboard(result.plan);
  const assets: MediaAsset[] = storyboard.scenes.flatMap((scene, index) => [
    { id: "image-" + index, sceneId: scene.sceneId, kind: "image", title: "Image", status: "approved", uri: "./image " + index + ".png" },
    ...(withAudio && index === 1
      ? [{ id: "audio-" + index, sceneId: scene.sceneId, kind: "audio" as const, title: "Voice", status: "approved" as const, uri: "./voice.wav" }]
      : []),
  ]);
  return createRenderJob(storyboard, assets, { outputUri: "./final video.mp4" });
}

test("builds shell-free FFmpeg args for ordered still-image scenes", () => {
  const command = buildFfmpegCommand(sampleJob());
  assert.equal(command.executable, "ffmpeg");
  assert.ok(command.args.includes("./image 0.png"));
  assert.ok(command.args.includes("./image 1.png"));
  assert.ok(command.args.includes("./voice.wav"));
  assert.ok(command.args.includes("[vout]"));
  assert.ok(command.args.includes("[aout]"));
  assert.equal(command.args.at(-1), "./final video.mp4");
  assert.ok(command.args.includes("libx264"));
});

test("builds a silent video when no scene has narration audio", () => {
  const command = buildFfmpegCommand(sampleJob(false));
  assert.ok(!command.args.includes("[aout]"));
  assert.ok(!command.args.includes("-c:a"));
});

test("selects VP9 and Opus for WebM output", () => {
  const job = sampleJob(false);
  job.output.format = "webm";
  job.output.videoCodec = "libvpx-vp9";
  const command = buildFfmpegCommand(job);
  assert.ok(command.args.includes("libvpx-vp9"));
  assert.equal(command.args.includes("libopus"), false);
});

test("runs a process and parses FFmpeg-style progress", async () => {
  const progress: number[] = [];
  const script = "process.stdout.write('frame=12\\nout_time_us=5000000\\nspeed=1.2x\\nprogress=continue\\n')";
  const result = await runFfmpeg(["-e", script], {
    executable: process.execPath,
    totalDurationSeconds: 10,
    onProgress: (event) => progress.push(event.percent),
  });
  assert.equal(result.exitCode, 0);
  assert.deepEqual(progress, [50]);
});

test("rejects a process that exits unsuccessfully", async () => {
  await assert.rejects(
    runFfmpeg(["-e", "process.stderr.write('bad input'); process.exit(2)"], { executable: process.execPath }),
    /exited with code 2: bad input/,
  );
});

test("rejects invalid runner configuration", async () => {
  await assert.rejects(runFfmpeg([], { totalDurationSeconds: 0 }), /positive/);
  await assert.rejects(runFfmpeg([], { executable: "" }), /non-empty/);
});
