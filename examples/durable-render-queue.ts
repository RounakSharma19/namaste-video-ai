import { RenderQueue } from "../src/render/render-queue.js";
import { DurableRenderQueue } from "../src/render/durable-render-queue.js";
import { FileDurableRenderQueueStore } from "../src/render/durable-queue-store.js";
import type { RenderJob } from "../src/render-job.js";

declare const renderJob: RenderJob;

const queue = new RenderQueue({
  concurrency: 1,
  ffmpegExecutable: process.env.FFMPEG_PATH ?? "ffmpeg",
});
const durable = await DurableRenderQueue.open(
  queue,
  new FileDurableRenderQueueStore(
    process.env.RENDER_QUEUE_STATE ?? "./var/render-queue/state.json",
  ),
);

try {
  const entry = await durable.enqueue(renderJob);
  await durable.waitForIdle();
  const result = durable.get(entry.id);
  if (!result || result.status !== "succeeded") {
    throw new Error(result?.error ?? "Render did not complete successfully");
  }
  process.stdout.write(`Durable render completed: ${result.outputUri}\n`);
} finally {
  await durable.close();
}
