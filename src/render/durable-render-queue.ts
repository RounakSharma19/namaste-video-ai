import { randomUUID } from "node:crypto";
import type { RenderJob } from "../render-job.js";
import { validateRenderJob } from "../export/render-job-json.js";
import type { RenderQueue } from "./render-queue.js";
import type { RenderQueueEntry } from "./render-queue-types.js";
import type { DurableRenderQueueStore, DurableRenderRecord } from "./durable-queue-store.js";

function cloneEntry(entry: RenderQueueEntry): RenderQueueEntry {
  return { ...entry, progress: { ...entry.progress } };
}
function cloneJob(job: RenderJob): RenderJob {
  return JSON.parse(JSON.stringify(job)) as RenderJob;
}

/**
 * Adds single-process persistence and queued-job recovery around RenderQueue.
 * Running jobs are marked interrupted on restart rather than blindly replayed,
 * because the previous FFmpeg process may have produced partial side effects.
 */
export class DurableRenderQueue {
  private readonly records = new Map<string, DurableRenderRecord>();
  private pending: Promise<void> = Promise.resolve();
  private failure: unknown;
  private readonly unsubscribe: () => void;

  private constructor(
    private readonly queue: RenderQueue,
    private readonly store: DurableRenderQueueStore,
  ) {
    this.unsubscribe = queue.subscribe((entry) => {
      const record = this.records.get(entry.id);
      if (!record) return;
      record.entry = cloneEntry(entry);
      this.scheduleSave();
    });
  }

  static async open(
    queue: RenderQueue,
    store: DurableRenderQueueStore,
  ): Promise<DurableRenderQueue> {
    const durable = new DurableRenderQueue(queue, store);
    const saved = await store.load();
    for (const record of saved) {
      const copy: DurableRenderRecord = {
        schemaVersion: 1,
        entry: cloneEntry(record.entry),
        job: cloneJob(record.job),
      };
      if (copy.entry.status === "running") {
        copy.entry.status = "failed";
        copy.entry.error = "Render interrupted by process restart; manual retry is required";
        copy.entry.completedAt = new Date().toISOString();
      }
      durable.records.set(copy.entry.id, copy);
    }
    await durable.persistNow();
    for (const record of durable.records.values()) {
      if (record.entry.status === "queued") {
        queue.enqueue(record.job, record.entry.id);
      }
    }
    await durable.flush();
    return durable;
  }

  /** Persist the manifest before admitting it to the in-memory executor. */
  async enqueue(job: RenderJob, id?: string): Promise<RenderQueueEntry> {
    validateRenderJob(job);
    const entry: RenderQueueEntry = {
      id: id ?? randomUUID(),
      status: "queued",
      progress: { outTimeSeconds: 0, percent: 0 },
      createdAt: new Date().toISOString(),
      outputUri: job.output.uri,
    };
    if (!entry.id.trim()) throw new TypeError("Render job ID must be non-empty");
    if (this.records.has(entry.id)) throw new Error("Render job ID already exists: " + entry.id);
    this.records.set(entry.id, { schemaVersion: 1, entry, job: cloneJob(job) });
    await this.persistNow();
    try {
      this.queue.enqueue(job, entry.id);
    } catch (error) {
      this.records.delete(entry.id);
      await this.persistNow();
      throw error;
    }
    return cloneEntry(entry);
  }

  get(id: string): RenderQueueEntry | undefined {
    const record = this.records.get(id);
    return record ? cloneEntry(record.entry) : undefined;
  }

  list(): RenderQueueEntry[] {
    return [...this.records.values()].map((record) => cloneEntry(record.entry));
  }

  cancel(id: string): boolean {
    return this.queue.cancel(id);
  }

  async waitForIdle(): Promise<void> {
    await this.queue.waitForIdle();
    await this.flush();
  }

  async flush(): Promise<void> {
    await this.pending;
    if (this.failure !== undefined) {
      throw new Error("Durable render queue persistence failed", { cause: this.failure });
    }
  }

  async close(): Promise<void> {
    this.unsubscribe();
    await this.flush();
  }

  private scheduleSave(): void {
    this.pending = this.pending.then(async () => {
      if (this.failure !== undefined) return;
      try { await this.store.save([...this.records.values()]); }
      catch (error) { this.failure = error; }
    });
  }

  private async persistNow(): Promise<void> {
    await this.pending;
    if (this.failure !== undefined) {
      throw new Error("Durable render queue persistence failed", { cause: this.failure });
    }
    await this.store.save([...this.records.values()]);
  }
}

function cryptoRandomId(): string {
  return `render-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
