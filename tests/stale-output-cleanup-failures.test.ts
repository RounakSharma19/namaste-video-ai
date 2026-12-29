import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { cleanupStaleRenderArtifacts } from "../src/render/stale-output-cleanup.js";

const hour = 60 * 60 * 1000;

test("missing directory is surfaced to the caller", async () => {
  const root = await mkdtemp(join(tmpdir(), "namaste-cleanup-"));
  await assert.rejects(cleanupStaleRenderArtifacts(join(root, "missing")), /ENOENT/);
});

test("keeps recent temporary files even when deletion is enabled", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-cleanup-"));
  const file = join(directory, ".clip.123e4567-e89b-12d3-a456-426614174000.partial.webm");
  await writeFile(file, "in progress");
  const now = Date.now();
  const recent = new Date(now - 2 * hour);
  await utimes(file, recent, recent);
  const result = await cleanupStaleRenderArtifacts(directory, { now, minAgeMs: 24 * hour, dryRun: false });
  assert.deepEqual(result.matched, []);
  assert.deepEqual(result.deleted, []);
});

test("does not recurse into nested render directories", async () => {
  const root = await mkdtemp(join(tmpdir(), "namaste-cleanup-"));
  const nested = join(root, "nested");
  await mkdir(nested);
  const file = join(nested, ".clip.123e4567-e89b-12d3-a456-426614174000.partial.mp4");
  await writeFile(file, "partial");
  const old = new Date(Date.now() - 48 * hour);
  await utimes(file, old, old);
  const result = await cleanupStaleRenderArtifacts(root, { minAgeMs: hour, dryRun: false });
  assert.deepEqual(result.deleted, []);
});
