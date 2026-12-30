import { RenderQueue } from "../src/render/render-queue.js";
import {
  RenderQueueAdmission,
  RenderQueueAdmissionError,
} from "../src/render/render-queue-admission.js";
import type { RenderJob } from "../src/render-job.js";

declare const renderJob: RenderJob;

const queue = new RenderQueue({
  concurrency: 2,
  ffmpegExecutable: process.env.FFMPEG_PATH ?? "ffmpeg",
});
const admission = new RenderQueueAdmission(queue, {
  maxOutstanding: 12,
  maxQueued: 10,
});

try {
  const entry = admission.enqueue(renderJob);
  process.stdout.write(`Accepted render ${entry.id}\n`);
  await queue.waitForIdle();
  const completed = queue.get(entry.id);
  if (completed?.status !== "succeeded") {
    throw new Error(completed?.error ?? `Render ended as ${completed?.status ?? "missing"}`);
  }
} catch (error) {
  if (error instanceof RenderQueueAdmissionError) {
    process.stderr.write(`Rejected: ${error.code}; retry after about ${error.retryAfterMs}ms\n`);
    process.exitCode = 75;
  } else {
    throw error;
  }
}
