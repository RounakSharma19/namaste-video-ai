import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, symlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { cleanupStaleRenderArtifacts } from "../src/render/stale-output-cleanup.js";

const hour = 60 * 60 * 1000;
async function fixture(): Promise<string> {
  return mkdtemp(join(tmpdir(), "namaste-render-cleanup-"));
}
async function age(path: string, now: number, ageMs: number): Promise<void> {
  const date = new Date(now - ageMs);
  await utimes(path, date, date);
}

test("dry-run reports only old files matching the atomic staging convention", async () => {
  const directory = await fixture();
  const now = Date.now();
  const stale = join(directory, ".lesson.123e4567-e89b-12d3-a456-426614174000.partial.mp4");
  const fresh = join(directory, ".lesson.123e4567-e89b-12d3-a456-426614174001.partial.mp4");
  const ordinary = join(directory, "lesson.partial.mp4");
  await Promise.all([writeFile(stale, "old"), writeFile(fresh, "fresh"), writeFile(ordinary, "keep")]);
  await age(stale, now, 25 * hour);
  const result = await cleanupStaleRenderArtifacts(directory, { now, minAgeMs: 24 * hour });
  assert.equal(result.dryRun, true);
  assert.deepEqual(result.matched, [".lesson.123e4567-e89b-12d3-a456-426614174000.partial.mp4"]);
  assert.deepEqual(result.deleted, []);
  assert.equal(await readFile(stale, "utf8"), "old");
});

test("deletes only matching stale regular files when explicitly enabled", async () => {
  const directory = await fixture();
  const now = Date.now();
  const stale = join(directory, ".lesson.123e4567-e89b-12d3-a456-426614174000.partial.mp4");
  const normal = join(directory, "lesson.mp4");
  await Promise.all([writeFile(stale, "partial"), writeFile(normal, "final")]);
  await age(stale, now, 48 * hour);
  const result = await cleanupStaleRenderArtifacts(directory, { now, minAgeMs: 24 * hour, dryRun: false });
  assert.equal(result.deleted.length, 1);
  assert.deepEqual(await readdir(directory), ["lesson.mp4"]);
});

test("does not follow or remove symlinks or inspect nested directories", async () => {
  const directory = await fixture();
  const nested = join(directory, "nested");
  await mkdir(nested);
  const target = join(directory, "target");
  const link = join(directory, ".lesson.123e4567-e89b-12d3-a456-426614174000.partial.mp4");
  await writeFile(target, "keep");
  await symlink(target, link);
  const result = await cleanupStaleRenderArtifacts(directory, { dryRun: false, minAgeMs: hour });
  assert.deepEqual(result.deleted, []);
  assert.equal(await readFile(target, "utf8"), "keep");
});

test("rejects unsafe age thresholds", async () => {
  const directory = await fixture();
  await assert.rejects(cleanupStaleRenderArtifacts(directory, { minAgeMs: hour - 1 }), RangeError);
});
