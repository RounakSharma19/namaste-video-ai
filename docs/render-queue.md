# Render Job Queue

The render queue executes validated render manifests through the FFmpeg adapter. It provides bounded concurrency, lifecycle tracking, progress events, and cancellation.

## Usage

```ts
import { RenderQueue } from "../src/render/render-queue.js";

const queue = new RenderQueue({
  concurrency: 1,
  ffmpegExecutable: "ffmpeg",
});

queue.subscribe((entry) => {
  console.log(entry.id, entry.status, entry.progress.percent);
});

const entry = queue.enqueue(renderJob);
console.log("Queued:", entry.id);

// Later, from an API cancellation endpoint:
queue.cancel(entry.id);

await queue.waitForIdle();
console.log(queue.get(entry.id));
```

## Lifecycle

`queued → running → succeeded | failed | cancelled`

Queued jobs can be cancelled before execution. Running jobs receive an abort signal that is forwarded to the FFmpeg process. Terminal jobs cannot be cancelled again. Queue listeners receive immutable snapshots; listener exceptions are isolated from queue execution.

## Concurrency and progress

Concurrency defaults to one and is limited to 1–16 workers per queue instance. Progress events are normalized to 0–100 percent. `waitForIdle()` resolves when there are no running or queued jobs.

## Production boundary

This implementation is an in-process queue, not a distributed worker system. State is lost when the process exits, jobs are not retried, and there is no persistence, API server, authentication, rate limiting, or cross-process locking. For multi-instance deployments, place a durable queue and database behind the same lifecycle contract. Ensure the host has FFmpeg installed and sufficient CPU, memory, and disk capacity before increasing concurrency.
