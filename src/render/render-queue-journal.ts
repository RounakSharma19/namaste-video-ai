import { appendFile, mkdir, readFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { RenderQueue } from "./render-queue.js";
import type { RenderQueueEntry } from "./render-queue-types.js";

export interface RenderQueueJournalRecord {
  schemaVersion: 1;
  recordedAt: string;
  entry: RenderQueueEntry;
}

/**
 * Persists queue snapshots as newline-delimited JSON for audit and recovery
 * inspection. It does not restore jobs or coordinate multiple workers.
 */
export class RenderQueueJournal {
  private readonly unsubscribe: () => void;
  private pending: Promise<void> = Promise.resolve();
  private failure: unknown;
  private closed = false;

  constructor(queue: RenderQueue, readonly filePath: string) {
    if (!filePath.trim()) throw new TypeError("Journal file path must be non-empty");
    this.unsubscribe = queue.subscribe((entry) => this.record(entry));
  }

  /** Wait until all accepted records have been appended, rejecting on I/O failure. */
  async flush(): Promise<void> {
    await this.pending;
    if (this.failure !== undefined) {
      throw new Error("Render queue journal write failed", { cause: this.failure });
    }
  }

  /** Stop observing the queue and wait for writes already accepted. */
  async close(): Promise<void> {
    if (!this.closed) {
      this.closed = true;
      this.unsubscribe();
    }
    await this.flush();
  }

  private record(entry: RenderQueueEntry): void {
    if (this.closed || this.failure !== undefined) return;
    const record: RenderQueueJournalRecord = {
      schemaVersion: 1,
      recordedAt: new Date().toISOString(),
      entry: { ...entry, progress: { ...entry.progress } },
    };
    const line = JSON.stringify(record) + "\n";
    this.pending = this.pending.then(async () => {
      if (this.failure !== undefined) return;
      try {
        await mkdir(dirname(this.filePath), { recursive: true });
        await appendFile(this.filePath, line, { encoding: "utf8", mode: 0o600 });
      } catch (error) {
        this.failure = error;
      }
    });
  }
}

/** Read and validate every complete JSONL record in a journal file. */
export async function readRenderQueueJournal(
  filePath: string,
): Promise<RenderQueueJournalRecord[]> {
  let content: string;
  try {
    content = await readFile(filePath, "utf8");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }

  const records: RenderQueueJournalRecord[] = [];
  const lines = content.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) continue;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      throw new Error(`Invalid JSON in render queue journal at line ${index + 1}`);
    }
    if (!value || typeof value !== "object") {
      throw new Error(`Invalid render queue journal record at line ${index + 1}`);
    }
    const candidate = value as Partial<RenderQueueJournalRecord>;
    if (candidate.schemaVersion !== 1 || typeof candidate.recordedAt !== "string" ||
        !candidate.entry || typeof candidate.entry.id !== "string" ||
        typeof candidate.entry.status !== "string") {
      throw new Error(`Unsupported render queue journal record at line ${index + 1}`);
    }
    records.push(candidate as RenderQueueJournalRecord);
  }
  return records;
}
