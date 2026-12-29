import { RenderQueue } from "../src/render/render-queue.js";
import {
  readRenderQueueJournal,
  RenderQueueJournal,
} from "../src/render/render-queue-journal.js";
import type { RenderJob } from "../src/render-job.js";

declare const renderJob: RenderJob;

const journalPath = process.env.RENDER_QUEUE_JOURNAL ?? "./var/render-events/events.jsonl";
const queue = new RenderQueue({
  concurrency: 1,
  ffmpegExecutable: process.env.FFMPEG_PATH ?? "ffmpeg",
});
const journal = new RenderQueueJournal(queue, journalPath);

try {
  const entry = queue.enqueue(renderJob);
  await queue.waitForIdle();
  await journal.flush();

  const history = await readRenderQueueJournal(journalPath);
  const finalRecord = [...history].reverse().find((record) => record.entry.id === entry.id);
  if (!finalRecord || finalRecord.entry.status !== "succeeded") {
    throw new Error(finalRecord?.entry.error ?? "Render did not complete successfully");
  }
  process.stdout.write(`Journaled ${history.length} queue events to ${journalPath}\n`);
} finally {
  await journal.close();
}
