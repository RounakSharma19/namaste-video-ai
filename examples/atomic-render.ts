import { readFile } from "node:fs/promises";
import { parseRenderJobJson } from "../src/export/render-job-json.js";
import { buildFfmpegCommand } from "../src/render/ffmpeg-command.js";
import { runFfmpeg } from "../src/render/ffmpeg-runner.js";
import { validateRenderedOutput } from "../src/render/output-validation.js";
import { assertRenderInputsReady } from "../src/render/render-preflight.js";
import { renderToAtomicOutput } from "../src/render/atomic-output.js";

const manifestPath = process.argv[2];
if (!manifestPath) throw new Error("Usage: npx tsx examples/atomic-render.ts <render-job.json>");
const job = parseRenderJobJson(await readFile(manifestPath, "utf8"));

await renderToAtomicOutput(job, async (stagedJob) => {
  await assertRenderInputsReady(stagedJob);
  const command = buildFfmpegCommand(stagedJob);
  await runFfmpeg(command.args, { executable: command.executable, totalDurationSeconds: stagedJob.totalDurationSeconds });
}, validateRenderedOutput);

process.stdout.write("Validated render published to " + job.output.uri + "\n");
