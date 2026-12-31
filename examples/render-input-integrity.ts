import {
  createRenderInputSnapshot,
  assertRenderInputSnapshotUnchanged,
} from "../src/render/render-input-integrity.js";
import type { RenderJob } from "../src/render-job.js";

declare const renderJob: RenderJob;

const snapshot = await createRenderInputSnapshot(renderJob);
process.stdout.write(`Captured ${snapshot.inputs.length} input digests\n`);
for (const input of snapshot.inputs) {
  process.stdout.write(`${input.sha256}  ${input.uri}\n`);
}

// Re-check immediately before starting the renderer.
await assertRenderInputSnapshotUnchanged(snapshot);
process.stdout.write("Render inputs still match the captured snapshot.\n");
