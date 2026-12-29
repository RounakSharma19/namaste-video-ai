import { lstat, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";

const DEFAULT_MIN_AGE_MS = 24 * 60 * 60 * 1000;
const MIN_SAFE_AGE_MS = 60 * 60 * 1000;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PARTIAL_NAME = new RegExp("^\\..+\\." + UUID + "\\.partial(?:\\.[^/]+)?$");

export interface StaleOutputCleanupOptions {
  /** Files younger than this are never considered. Defaults to 24 hours. */
  minAgeMs?: number;
  /** Defaults to true; set false only in a worker-owned render directory. */
  dryRun?: boolean;
  /** Injectable clock for deterministic tests. */
  now?: number;
}

export interface StaleOutputCleanupResult {
  scanned: number;
  matched: string[];
  deleted: string[];
  failures: Array<{ name: string; message: string }>;
  dryRun: boolean;
}

/**
 * Finds abandoned temporary outputs created by renderToAtomicOutput.
 * It is deliberately non-recursive and only considers regular files whose
 * names match the exact UUID-based staging convention.
 */
export async function cleanupStaleRenderArtifacts(
  directory: string,
  options: StaleOutputCleanupOptions = {},
): Promise<StaleOutputCleanupResult> {
  const minAgeMs = options.minAgeMs ?? DEFAULT_MIN_AGE_MS;
  const dryRun = options.dryRun ?? true;
  const now = options.now ?? Date.now();
  if (!Number.isFinite(minAgeMs) || minAgeMs < MIN_SAFE_AGE_MS) {
    throw new RangeError("minAgeMs must be at least one hour");
  }
  if (!Number.isFinite(now) || now < 0) throw new RangeError("now must be a non-negative timestamp");

  const entries = await readdir(directory, { withFileTypes: true });
  const result: StaleOutputCleanupResult = { scanned: entries.length, matched: [], deleted: [], failures: [], dryRun };
  for (const entry of entries) {
    if (!entry.isFile() || !PARTIAL_NAME.test(entry.name)) continue;
    const path = join(directory, entry.name);
    try {
      const metadata = await lstat(path);
      if (!metadata.isFile() || metadata.isSymbolicLink() || now - metadata.mtimeMs < minAgeMs) continue;
      result.matched.push(entry.name);
      if (!dryRun) {
        await unlink(path);
        result.deleted.push(entry.name);
      }
    } catch (error) {
      result.failures.push({ name: entry.name, message: error instanceof Error ? error.message : String(error) });
    }
  }
  return result;
}
