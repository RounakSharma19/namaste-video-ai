import { readFile } from "node:fs/promises";
import type { RenderJob } from "../src/render-job.js";
import { validateRenderJob } from "../src/export/render-job-json.js";
import { buildFfmpegCommand } from "../src/render/ffmpeg-command.js";
import { runFfmpeg } from "../src/render/ffmpeg-runner.js";
import { validateRenderedOutput } from "../src/render/output-validation.js";
import { assertRenderInputsReady } from "../src/render/render-preflight.js";
import { renderToAtomicOutput } from "../src/render/atomic-output.js";

const manifestPath = process.argv[2];
if (!manifestPath) throw new Error("Usage: npx tsx examples/atomic-render.ts <render-job.json>");
const parsed: unknown = JSON.parse(await readFile(manifestPath, "utf8"));
validateRenderJob(parsed);
const job = parsed as RenderJob;

await renderToAtomicOutput(job, async (stagedJob) => {
  await assertRenderInputsReady(stagedJob);
  const command = buildFfmpegCommand(stagedJob);
  await runFfmpeg(command.args, { executable: command.executable, totalDurationSeconds: stagedJob.totalDurationSeconds });
}, validateRenderedOutput);

process.stdout.write("Validated render published to " + job.output.uri + "\n");
