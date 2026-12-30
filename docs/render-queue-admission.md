# Render Queue Admission Control

The render queue is process-local and stores job records in memory. An API that calls it without limits can accumulate an unbounded backlog, retaining render manifests and eventually exhausting memory or disk capacity. `RenderQueueAdmission` adds synchronous limits in front of an existing queue.

## Usage

```ts
import { RenderQueue } from "../src/render/render-queue.js";
import { RenderQueueAdmission } from "../src/render/render-queue-admission.js";

const queue = new RenderQueue({ concurrency: 2 });
const admission = new RenderQueueAdmission(queue, {
  maxOutstanding: 12,
  maxQueued: 10,
});

try {
  const entry = admission.enqueue(renderJob, requestId);
  console.log("Accepted", entry.id);
} catch (error) {
  // Map RenderQueueAdmissionError to HTTP 429 or 503 at the API boundary.
  // Return its code and retryAfterMs; do not silently drop the request.
  throw error;
}
```

## Limits and semantics

- `maxOutstanding` counts queued plus running jobs.
- `maxQueued` counts only jobs waiting for a worker.
- Defaults are 32 outstanding and 24 waiting jobs per process.
- The default retry hint is 5 seconds and is advisory, not a reservation.
- Cancelled and completed jobs do not consume admission capacity.
- The underlying queue remains responsible for worker concurrency and execution.

## Operational boundary

These limits apply to one Node.js process only. Multiple replicas each enforce their own cap; they do not form a global quota. For a multi-replica deployment, enforce a second limit in a shared durable job store or broker. Do not treat the retry hint as a guaranteed availability time. Tune limits against measured render memory, CPU, disk use, and expected job duration. The wrapper does not implement authentication, per-user fairness, persistence, or rate limiting by identity.
