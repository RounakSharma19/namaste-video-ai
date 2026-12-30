import type { RenderJob } from "../render-job.js";
import type { RenderQueue } from "./render-queue.js";
import type { RenderQueueEntry } from "./render-queue-types.js";
import {
  DEFAULT_RENDER_QUEUE_LIMITS,
  validateRenderQueueLimits,
  type RenderQueueLimits,
} from "./render-queue-limits.js";

export type RenderQueueAdmissionCode = "QUEUE_CAPACITY" | "QUEUE_WAITING_CAPACITY";

export class RenderQueueAdmissionError extends Error {
  readonly code: RenderQueueAdmissionCode;
  readonly retryAfterMs: number;

  constructor(code: RenderQueueAdmissionCode, message: string, retryAfterMs: number) {
    super(message);
    this.name = "RenderQueueAdmissionError";
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

export interface RenderQueueAdmissionSnapshot {
  queued: number;
  running: number;
  outstanding: number;
  limits: Readonly<RenderQueueLimits>;
}

/**
 * Applies process-local admission limits in front of RenderQueue. It rejects
 * overload synchronously instead of allowing an unbounded in-memory backlog.
 */
export class RenderQueueAdmission {
  private readonly limits: Readonly<RenderQueueLimits>;

  constructor(
    private readonly queue: RenderQueue,
    limits: RenderQueueLimits = { ...DEFAULT_RENDER_QUEUE_LIMITS },
    private readonly retryAfterMs = 5_000,
  ) {
    validateRenderQueueLimits(limits);
    if (!Number.isInteger(retryAfterMs) || retryAfterMs < 0) {
      throw new RangeError("retryAfterMs must be a non-negative integer");
    }
    this.limits = Object.freeze({ ...limits });
  }

  enqueue(job: RenderJob, id?: string): RenderQueueEntry {
    const snapshot = this.snapshot();
    if (snapshot.outstanding >= this.limits.maxOutstanding) {
      throw new RenderQueueAdmissionError(
        "QUEUE_CAPACITY",
        "Render queue is at its outstanding-job capacity",
        this.retryAfterMs,
      );
    }
    if (snapshot.queued >= this.limits.maxQueued) {
      throw new RenderQueueAdmissionError(
        "QUEUE_WAITING_CAPACITY",
        "Render queue has reached its waiting-job capacity",
        this.retryAfterMs,
      );
    }
    return this.queue.enqueue(job, id);
  }

  snapshot(): RenderQueueAdmissionSnapshot {
    const entries = this.queue.list();
    const queued = entries.filter((entry) => entry.status === "queued").length;
    const running = entries.filter((entry) => entry.status === "running").length;
    return {
      queued,
      running,
      outstanding: queued + running,
      limits: this.limits,
    };
  }
}
