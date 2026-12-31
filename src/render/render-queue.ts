import { randomUUID } from "node:crypto";
import type { RenderJob } from "../render-job.js";
import { validateRenderJob } from "../export/render-job-json.js";
import { buildFfmpegCommand } from "./ffmpeg-command.js";
import { validateRenderedOutput } from "./output-validation.js";
import { renderToAtomicOutput } from "./atomic-output.js";
import { assertRenderInputsReady } from "./render-preflight.js";
import { createRenderInputSnapshot, assertRenderInputSnapshotUnchanged } from "./render-input-integrity.js";
import { runFfmpeg, type FfmpegProgress } from "./ffmpeg-runner.js";
import type {
  RenderExecutor,
  RenderQueueEntry,
  RenderQueueListener,
  RenderQueueOptions,
  RenderQueueStatus,
} from "./render-queue-types.js";

interface QueueRecord {
  entry: RenderQueueEntry;
  job: RenderJob;
  controller: AbortController;
}
const terminalStatuses: RenderQueueStatus[] = ["succeeded", "failed", "cancelled"];
function cloneJob(job: RenderJob): RenderJob { return JSON.parse(JSON.stringify(job)) as RenderJob; }
function cloneEntry(entry: RenderQueueEntry): RenderQueueEntry { return { ...entry, progress: { ...entry.progress } }; }

function defaultExecutor(executable: string): RenderExecutor {
  return async (job, signal, onProgress) => {
    await renderToAtomicOutput(job, async (stagedJob) => {
      await assertRenderInputsReady(stagedJob);
      const inputSnapshot = await createRenderInputSnapshot(stagedJob);
      const command = buildFfmpegCommand(stagedJob, executable);
      await assertRenderInputSnapshotUnchanged(inputSnapshot);
      await runFfmpeg(command.args, {
        executable: command.executable,
        signal,
        totalDurationSeconds: stagedJob.totalDurationSeconds,
        onProgress,
      });
    }, validateRenderedOutput, signal);
  };
}

/** In-process FFmpeg queue. Queue state is ephemeral; persist/coordinate workers for production. */
export class RenderQueue {
  private readonly records = new Map<string, QueueRecord>();
  private readonly listeners = new Set<RenderQueueListener>();
  private readonly idleWaiters = new Set<() => void>();
  private readonly concurrency: number;
  private readonly executor: RenderExecutor;
  private readonly validateOutput?: RenderQueueOptions["validateOutput"];
  private activeCount = 0;

  constructor(options: RenderQueueOptions = {}) {
    this.concurrency = options.concurrency ?? 1;
    if (!Number.isInteger(this.concurrency) || this.concurrency < 1 || this.concurrency > 16) {
      throw new RangeError("concurrency must be an integer between 1 and 16");
    }
    this.executor = options.execute ?? defaultExecutor(options.ffmpegExecutable ?? "ffmpeg");
    this.validateOutput = options.validateOutput ?? (options.execute ? undefined : validateRenderedOutput);
  }

  enqueue(job: RenderJob, id = randomUUID()): RenderQueueEntry {
    validateRenderJob(job);
    if (!id.trim()) throw new TypeError("Render job ID must be non-empty");
    if (this.records.has(id)) throw new Error("Render job ID already exists: " + id);
    const entry: RenderQueueEntry = {
      id, status: "queued", progress: { outTimeSeconds: 0, percent: 0 },
      createdAt: new Date().toISOString(), outputUri: job.output.uri,
    };
    this.records.set(id, { entry, job: cloneJob(job), controller: new AbortController() });
    const queuedSnapshot = cloneEntry(entry);
    this.emit(entry);
    this.pump();
    return queuedSnapshot;
  }

  get(id: string): RenderQueueEntry | undefined {
    const record = this.records.get(id);
    return record ? cloneEntry(record.entry) : undefined;
  }
  list(status?: RenderQueueStatus): RenderQueueEntry[] {
    return [...this.records.values()].map((record) => record.entry)
      .filter((entry) => status === undefined || entry.status === status).map(cloneEntry);
  }
  subscribe(listener: RenderQueueListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  cancel(id: string): boolean {
    const record = this.records.get(id);
    if (!record || terminalStatuses.includes(record.entry.status)) return false;
    if (record.entry.status === "queued") {
      record.entry.status = "cancelled";
      record.entry.completedAt = new Date().toISOString();
      this.emit(record.entry);
      this.resolveIdleIfNeeded();
    } else record.controller.abort(new Error("Render job cancelled"));
    return true;
  }
  async waitForIdle(): Promise<void> {
    if (this.activeCount === 0 && !this.hasQueuedJobs()) return;
    await new Promise<void>((resolve) => this.idleWaiters.add(resolve));
  }
  private pump(): void {
    while (this.activeCount < this.concurrency) {
      const next = [...this.records.values()].find((record) => record.entry.status === "queued");
      if (!next) break;
      this.activeCount += 1;
      void this.run(next);
    }
    this.resolveIdleIfNeeded();
  }
  private async run(record: QueueRecord): Promise<void> {
    const entry = record.entry;
    entry.status = "running";
    entry.startedAt = new Date().toISOString();
    this.emit(entry);
    try {
      await this.executor(record.job, record.controller.signal, (progress) => {
        if (entry.status !== "running" || !Number.isFinite(progress.percent) || !Number.isFinite(progress.outTimeSeconds)) return;
        entry.progress = { ...progress, percent: Math.min(100, Math.max(0, progress.percent)), outTimeSeconds: Math.max(0, progress.outTimeSeconds) };
        this.emit(entry);
      });
      if (record.controller.signal.aborted) entry.status = "cancelled";
      else {
        const validation = await this.validateOutput?.(record.job);
        if (validation && !validation.valid) {
          throw new Error("Rendered output validation failed: " + validation.issues.map((issue) => issue.code + ": " + issue.message).join("; "));
        }
      }
      if (record.controller.signal.aborted) entry.status = "cancelled";
      else { entry.status = "succeeded"; entry.progress = { ...entry.progress, percent: 100 }; }
    } catch (error) {
      if (record.controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) entry.status = "cancelled";
      else { entry.status = "failed"; entry.error = error instanceof Error ? error.message : String(error); }
    } finally {
      entry.completedAt = new Date().toISOString();
      this.emit(entry);
      this.activeCount -= 1;
      this.pump();
    }
  }
  private emit(entry: RenderQueueEntry): void {
    const snapshot = cloneEntry(entry);
    for (const listener of this.listeners) {
      try { listener(snapshot); } catch { /* Listener failures must not break queue transitions. */ }
    }
  }
  private hasQueuedJobs(): boolean { return [...this.records.values()].some((record) => record.entry.status === "queued"); }
  private resolveIdleIfNeeded(): void {
    if (this.activeCount !== 0 || this.hasQueuedJobs()) return;
    for (const resolve of this.idleWaiters) resolve();
    this.idleWaiters.clear();
  }
}
