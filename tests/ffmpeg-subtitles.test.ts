import assert from "node:assert/strict";
import test from "node:test";
import type { RenderJob } from "../src/render-job.js";
import { buildFfmpegCommand } from "../src/render/ffmpeg-command.js";

const job: RenderJob = {
  jobVersion: 1,
  title: "Lesson",
  output: { uri: "/tmp/lesson.mp4", width: 1080, height: 1920, framesPerSecond: 30, format: "mp4", videoCodec: "libx264" },
  totalDurationSeconds: 4,
  scenes: [
    { sceneId: "intro", sequence: 1, startSeconds: 0, durationSeconds: 2, imageUri: "/tmp/intro.png", subtitleUri: "/tmp/intro.srt" },
    { sceneId: "detail", sequence: 2, startSeconds: 2, durationSeconds: 2, imageUri: "/tmp/detail.png" },
  ],
  warnings: [],
};

test("burns each scene subtitle before concatenating the scene video", () => {
  const { args } = buildFfmpegCommand(job);
  const graph = args[args.indexOf("-filter_complex") + 1]!;
  assert.match(graph, /subtitles=filename='\/tmp\/intro\.srt'/);
  assert.match(graph, /\[v0\].*concat=n=2/);
  assert.doesNotMatch(graph, /detail\.srt/);
});

test("keeps subtitle paths inside the filtergraph as escaped literals", () => {
  const special = structuredClone(job);
  special.scenes[0]!.subtitleUri = "/tmp/lesson, part:1.srt";
  const { args } = buildFfmpegCommand(special);
  const graph = args[args.indexOf("-filter_complex") + 1]!;
  assert.match(graph, /lesson\\, part\\:1\.srt/);
});
