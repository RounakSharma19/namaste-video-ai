import { RenderQueue } from "../src/render/render-queue.js";
import type { RenderJob } from "../src/render-job.js";

// Supply a RenderJob created from a storyboard and approved media assets.
declare const renderJob: RenderJob;

const queue = new RenderQueue({
  concurrency: 1,
  ffmpegExecutable: process.env.FFMPEG_PATH ?? "ffmpeg",
});

queue.subscribe((entry) => {
  const percent = entry.progress.percent.toFixed(1);
  process.stdout.write(`[${entry.id}] ${entry.status} ${percent}%\n`);
});

const entry = queue.enqueue(renderJob);
await queue.waitForIdle();

const completed = queue.get(entry.id);
if (!completed) throw new Error("Render job disappeared from the queue");
if (completed.status !== "succeeded") {
  throw new Error(completed.error ?? `Render finished with status: ${completed.status}`);
}

process.stdout.write(`Video created: ${completed.outputUri}\n`);
