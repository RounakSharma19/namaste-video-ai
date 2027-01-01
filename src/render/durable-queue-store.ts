import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { RenderJob } from "../render-job.js";
import type { RenderQueueEntry, RenderQueueStatus } from "./render-queue-types.js";

export interface DurableRenderRecord {
  schemaVersion: 1;
  entry: RenderQueueEntry;
  job: RenderJob;
}

export interface DurableRenderQueueStore {
  load(): Promise<DurableRenderRecord[]>;
  save(records: readonly DurableRenderRecord[]): Promise<void>;
}

function isStatus(value: unknown): value is RenderQueueStatus {
  return value === "queued" || value === "running" || value === "succeeded" ||
    value === "failed" || value === "cancelled";
}

function validateRecord(value: unknown, index: number): DurableRenderRecord {
  if (!value || typeof value !== "object") throw new Error(`Invalid durable render record at index ${index}`);
  const record = value as Partial<DurableRenderRecord>;
  const entry = record.entry;
  if (record.schemaVersion !== 1 || !entry || typeof entry.id !== "string" ||
      !entry.id.trim() || !isStatus(entry.status) || !entry.progress ||
      typeof entry.outputUri !== "string" || typeof entry.createdAt !== "string" ||
      !record.job || record.job.jobVersion !== 1) {
    throw new Error(`Unsupported durable render record at index ${index}`);
  }
  return record as DurableRenderRecord;
}

/**
 * Single-process JSON snapshot store. Writes use a sibling temp file + rename;
 * callers must ensure only one process owns a given store path.
 */
export class FileDurableRenderQueueStore implements DurableRenderQueueStore {
  constructor(readonly filePath: string) {
    if (!filePath.trim()) throw new TypeError("Store file path must be non-empty");
  }

  async load(): Promise<DurableRenderRecord[]> {
    let source: string;
    try {
      source = await readFile(this.filePath, "utf8");
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return [];
      throw error;
    }
    let parsed: unknown;
    try { parsed = JSON.parse(source); }
    catch { throw new Error("Durable render queue store contains invalid JSON"); }
    if (!parsed || typeof parsed !== "object" ||
        (parsed as { schemaVersion?: unknown }).schemaVersion !== 1 ||
        !Array.isArray((parsed as { records?: unknown }).records)) {
      throw new Error("Unsupported durable render queue store format");
    }
    const records = (parsed as { records: unknown[] }).records.map(validateRecord);
    const ids = new Set<string>();
    for (const record of records) {
      if (ids.has(record.entry.id)) throw new Error("Duplicate durable render job ID: " + record.entry.id);
      ids.add(record.entry.id);
    }
    return records;
  }

  async save(records: readonly DurableRenderRecord[]): Promise<void> {
    const ids = new Set<string>();
    for (const record of records) {
      validateRecord(record, ids.size);
      if (ids.has(record.entry.id)) throw new Error("Duplicate durable render job ID: " + record.entry.id);
      ids.add(record.entry.id);
    }
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = this.filePath + "." + randomUUID() + ".tmp";
    try {
      await writeFile(temporaryPath, JSON.stringify({ schemaVersion: 1, records }, null, 2), {
        encoding: "utf8",
        mode: 0o600,
        flag: "wx",
      });
      await rename(temporaryPath, this.filePath);
    } catch (error) {
      const { rm } = await import("node:fs/promises");
      await rm(temporaryPath, { force: true }).catch(() => undefined);
      throw error;
    }
  }
}
