import { resolve } from "node:path";
import { cleanupStaleRenderArtifacts } from "../src/render/stale-output-cleanup.js";

const directory = resolve(process.argv[2] ?? "./renders");
const apply = process.argv.includes("--apply");
const report = await cleanupStaleRenderArtifacts(directory, {
  dryRun: !apply,
  minAgeMs: 24 * 60 * 60 * 1000,
});
console.log(JSON.stringify(report, null, 2));
if (report.failures.length > 0) process.exitCode = 1;
