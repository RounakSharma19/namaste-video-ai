import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type { RenderJob } from "../render-job.js";
import type { OutputValidationResult } from "./output-validation.js";
import { resolveLocalMediaPath } from "./local-media-path.js";

export type StagedRender = (job: RenderJob) => Promise<void>;
export type StagedOutputValidator = (job: RenderJob) => Promise<OutputValidationResult>;

function cloneWithOutput(job: RenderJob, uri: string): RenderJob {
  return { ...job, output: { ...job.output, uri }, scenes: job.scenes.map((scene) => ({ ...scene })), warnings: [...job.warnings] };
}

/** Render and validate a sibling temporary file before atomically replacing the destination. */
export async function renderToAtomicOutput(
  job: RenderJob,
  render: StagedRender,
  validate: StagedOutputValidator,
  signal?: AbortSignal,
): Promise<void> {
  const destination = resolveLocalMediaPath(job.output.uri);
  const extension = extname(destination);
  const temporaryPath = join(dirname(destination), "." + basename(destination, extension) + "." + randomUUID() + ".partial" + extension);
  const temporaryUri = job.output.uri.startsWith("file:") ? pathToFileURL(temporaryPath).href : temporaryPath;
  const stagedJob = cloneWithOutput(job, temporaryUri);
  try {
    signal?.throwIfAborted();
    await render(stagedJob);
    signal?.throwIfAborted();
    const result = await validate(stagedJob);
    if (!result.valid) throw new Error("Staged render validation failed: " + result.issues.map((item) => item.code + ": " + item.message).join("; "));
    signal?.throwIfAborted();
    await rename(temporaryPath, destination);
  } finally {
    await rm(temporaryPath, { force: true }).catch(() => undefined);
  }
}
