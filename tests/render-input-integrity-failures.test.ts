import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RenderJob } from "../src/render-job.js";
import { createRenderInputSnapshot, verifyRenderInputSnapshot } from "../src/render/render-input-integrity.js";

test("rejects a directory supplied as a render input", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-integrity-"));
  try {
    const job = {
      scenes: [{ imageUri: directory }],
    } as unknown as RenderJob;
    await assert.rejects(createRenderInputSnapshot(job), /regular file/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("verifies snapshots with multiple independently changed files", async () => {
  const directory = await mkdtemp(join(tmpdir(), "namaste-integrity-"));
  const first = join(directory, "first.png");
  const second = join(directory, "second.png");
  try {
    await writeFile(first, "first");
    await writeFile(second, "second");
    const snapshot = {
      schemaVersion: 1 as const,
      createdAt: new Date().toISOString(),
      inputs: [
        { uri: first, path: first, sizeBytes: 5, sha256: "0".repeat(64) },
        { uri: second, path: second, sizeBytes: 6, sha256: "1".repeat(64) },
      ],
    };
    const result = await verifyRenderInputSnapshot(snapshot);
    assert.equal(result.valid, false);
    assert.equal(result.issues.length, 2);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
