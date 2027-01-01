# Durable Render Queue

`DurableRenderQueue` wraps the existing in-process `RenderQueue` with a file-backed state snapshot. It persists each job manifest before submission and records lifecycle/progress updates so queued jobs can be recovered after a process restart.

## Usage

```ts
import { RenderQueue } from "../src/render/render-queue.js";
import { DurableRenderQueue } from "../src/render/durable-render-queue.js";
import { FileDurableRenderQueueStore } from "../src/render/durable-queue-store.js";

const queue = new RenderQueue({ concurrency: 1 });
const durable = await DurableRenderQueue.open(
  queue,
  new FileDurableRenderQueueStore("./var/render-queue/state.json"),
);
const entry = await durable.enqueue(renderJob);
await durable.waitForIdle();
console.log(durable.get(entry.id));
await durable.close();
```

## Restart behavior

- Queued jobs are re-enqueued with their original IDs and manifests.
- Terminal jobs remain available for status inspection.
- Jobs persisted as running are marked failed with a manual-retry message. They are not automatically replayed because a previous FFmpeg process may have left output side effects.
- A retry should be an explicit new submission after checking the output/staging artifacts.

## Operational boundaries

This is a single-process local persistence adapter, not a distributed queue. Only one process may own a given state file. Atomic sibling-file replacement reduces partial JSON writes but does not provide a cross-process lock, replicated durability, or a transactional database guarantee. Keep the state directory private because manifests contain local media and output paths. Back up or retain the state file according to deployment needs.

For multi-worker deployments, replace the store with a transactional database implementation and add atomic job claims/leases before running more than one worker. This implementation deliberately does not claim that a process crash during an active FFmpeg invocation can safely resume from the last encoded frame.
