/** Resource-protection limits for a single in-process render queue. */
export interface RenderQueueLimits {
  /** Maximum queued plus currently running jobs. */
  maxOutstanding: number;
  /** Maximum jobs waiting for a worker (does not include running jobs). */
  maxQueued: number;
}

export const DEFAULT_RENDER_QUEUE_LIMITS: Readonly<RenderQueueLimits> = Object.freeze({
  maxOutstanding: 32,
  maxQueued: 24,
});

export function validateRenderQueueLimits(limits: RenderQueueLimits): void {
  if (!Number.isInteger(limits.maxOutstanding) || limits.maxOutstanding < 1) {
    throw new RangeError("maxOutstanding must be a positive integer");
  }
  if (!Number.isInteger(limits.maxQueued) || limits.maxQueued < 0) {
    throw new RangeError("maxQueued must be a non-negative integer");
  }
  if (limits.maxQueued >= limits.maxOutstanding) {
    throw new RangeError("maxQueued must be less than maxOutstanding");
  }
}
