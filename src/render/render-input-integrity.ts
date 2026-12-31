import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import type { RenderJob } from "../render-job.js";
import { resolveLocalMediaPath } from "./local-media-path.js";

export interface RenderInputDigest {
  uri: string;
  path: string;
  sizeBytes: number;
  sha256: string;
}

export interface RenderInputSnapshot {
  schemaVersion: 1;
  createdAt: string;
  inputs: RenderInputDigest[];
}

export interface RenderInputIntegrityIssue {
  uri: string;
  code: "missing" | "not_file" | "unreadable" | "changed";
  message: string;
}

export interface RenderInputIntegrityResult {
  valid: boolean;
  checked: number;
  issues: RenderInputIntegrityIssue[];
}

async function digestFile(path: string): Promise<{ sizeBytes: number; sha256: string }> {
  const metadata = await stat(path);
  if (!metadata.isFile()) throw new Error("Input is not a regular file");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk as Buffer);
  }
  return { sizeBytes: metadata.size, sha256: hash.digest("hex") };
}

function collectInputs(job: RenderJob): string[] {
  return [...new Set(job.scenes.flatMap((scene) =>
    [scene.imageUri, scene.narrationAudioUri, scene.subtitleUri]
      .filter((uri): uri is string => uri !== undefined)))];
}

/** Hash every unique local input so the exact bytes used by a render can be audited. */
export async function createRenderInputSnapshot(job: RenderJob): Promise<RenderInputSnapshot> {
  const inputs: RenderInputDigest[] = [];
  for (const uri of collectInputs(job)) {
    const path = resolveLocalMediaPath(uri);
    const digest = await digestFile(path);
    inputs.push({ uri, path, ...digest });
  }
  return { schemaVersion: 1, createdAt: new Date().toISOString(), inputs };
}

/** Re-hash inputs and report files whose bytes differ from the captured snapshot. */
export async function verifyRenderInputSnapshot(
  snapshot: RenderInputSnapshot,
): Promise<RenderInputIntegrityResult> {
  const issues: RenderInputIntegrityIssue[] = [];
  let checked = 0;
  for (const input of snapshot.inputs) {
    try {
      const current = await digestFile(input.path);
      checked += 1;
      if (current.sizeBytes !== input.sizeBytes || current.sha256 !== input.sha256) {
        issues.push({ uri: input.uri, code: "changed", message: "Input bytes changed after the render snapshot was captured" });
      }
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      issues.push({
        uri: input.uri,
        code: code === "ENOENT" ? "missing" : error instanceof Error && error.message === "Input is not a regular file" ? "not_file" : "unreadable",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { valid: issues.length === 0, checked, issues };
}

export async function assertRenderInputSnapshotUnchanged(snapshot: RenderInputSnapshot): Promise<void> {
  const result = await verifyRenderInputSnapshot(snapshot);
  if (!result.valid) {
    throw new Error("Render input integrity check failed: " +
      result.issues.map((issue) => issue.code + " (" + issue.uri + "): " + issue.message).join("; "));
  }
}
