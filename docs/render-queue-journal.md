# Render Queue Event Journal

`RenderQueueJournal` subscribes to an in-process `RenderQueue` and appends every observed queue snapshot to a newline-delimited JSON (JSONL) file. It is intended for operational audit trails, debugging, and offline inspection.

## Usage

```ts
import { RenderQueue } from "../src/render/render-queue.js";
import { RenderQueueJournal, readRenderQueueJournal } from "../src/render/render-queue-journal.js";

const queue = new RenderQueue({ concurrency: 1 });
const journal = new RenderQueueJournal(queue, "./var/render-events/events.jsonl");

const job = queue.enqueue(renderJob);
await queue.waitForIdle();
await journal.close(); // flushes pending writes and detaches the listener

const history = await readRenderQueueJournal("./var/render-events/events.jsonl");
console.log(history.filter((record) => record.entry.id === job.id));
```

## Record format and ordering

Each line is a versioned object containing `schemaVersion`, `recordedAt`, and an immutable queue-entry snapshot. Appends are serialized in the order callbacks are received. Parent directories are created as needed. New files are requested with owner-only permissions (subject to the host platform and umask).

Call `flush()` to wait for pending writes without detaching. Call `close()` when the observer is no longer needed. Both surface filesystem write failures rather than silently treating the journal as complete. The reader validates records and reports malformed or unsupported lines with their line number. A missing file is treated as an empty journal.

## Important boundaries

- This is an event log, not a durable queue: it does not recreate jobs, assets, abort controllers, or active FFmpeg processes after restart.
- Queue state remains in memory. A process crash can lose buffered events, and filesystem append durability depends on the operating system and storage.
- The journal is local to one process and file. Do not have multiple processes append to the same file without an external coordination strategy.
- Protect the journal directory because records may contain local output paths and error messages.
- Retention, rotation, encryption, and remote log shipping are deployment responsibilities.
