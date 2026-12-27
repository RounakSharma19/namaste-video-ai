import { constants } from "node:fs";
import { access, stat } from "node:fs/promises";
import { dirname } from "node:path";
import type { RenderJob } from "../render-job.js";
import { resolveLocalMediaPath } from "./local-media-path.js";

export interface RenderPreflightIssue {
  code: "unsupported_uri" | "missing_input" | "not_a_file" | "unreadable_input" |
    "output_directory_missing" | "output_directory_not_writable" | "output_not_file" |
    "output_not_writable" | "input_output_collision";
  uri: string;
  message: string;
}
export interface RenderPreflightResult {
  ready: boolean;
  checkedInputs: number;
  outputPath?: string;
  issues: RenderPreflightIssue[];
}
function issue(issues: RenderPreflightIssue[], code: RenderPreflightIssue["code"], uri: string, message: string): void {
  issues.push({ code, uri, message });
}

/** Read-only checks for every local input and the output destination. */
export async function inspectRenderInputs(job: RenderJob): Promise<RenderPreflightResult> {
  const issues: RenderPreflightIssue[] = [];
  let outputPath: string;
  try { outputPath = resolveLocalMediaPath(job.output.uri); }
  catch (error) {
    return { ready: false, checkedInputs: 0, issues: [{
      code: "unsupported_uri", uri: job.output.uri, message: error instanceof Error ? error.message : String(error),
    }] };
  }
  const inputs = job.scenes.flatMap((scene) =>
    [scene.imageUri, scene.narrationAudioUri, scene.subtitleUri].filter((uri): uri is string => uri !== undefined));
  const checked = new Set<string>();
  for (const uri of inputs) {
    let inputPath: string;
    try { inputPath = resolveLocalMediaPath(uri); }
    catch (error) {
      issue(issues, "unsupported_uri", uri, error instanceof Error ? error.message : String(error));
      continue;
    }
    if (inputPath === outputPath) {
      issue(issues, "input_output_collision", uri, "Output path must not overwrite a render input");
      continue;
    }
    checked.add(inputPath);
    try {
      const metadata = await stat(inputPath);
      if (!metadata.isFile()) { issue(issues, "not_a_file", uri, "Render input is not a regular file"); continue; }
      await access(inputPath, constants.R_OK);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      issue(issues, code === "ENOENT" ? "missing_input" : "unreadable_input", uri,
        code === "ENOENT" ? "Render input does not exist" : "Render input is not readable: " + (error instanceof Error ? error.message : String(error)));
    }
  }
  const outputDirectory = dirname(outputPath);
  try {
    const directory = await stat(outputDirectory);
    if (!directory.isDirectory()) issue(issues, "output_directory_missing", job.output.uri, "Output parent is not a directory");
    else await access(outputDirectory, constants.W_OK | constants.X_OK);
  } catch (error) {
    issue(issues, "output_directory_not_writable", job.output.uri,
      "Output directory is missing or not writable: " + (error instanceof Error ? error.message : String(error)));
  }
  try {
    const existing = await stat(outputPath);
    if (!existing.isFile()) issue(issues, "output_not_file", job.output.uri, "Existing output path is not a regular file");
    else await access(outputPath, constants.W_OK);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      issue(issues, "output_not_writable", job.output.uri,
        "Existing output cannot be overwritten: " + (error instanceof Error ? error.message : String(error)));
    }
  }
  return { ready: issues.length === 0, checkedInputs: checked.size, outputPath, issues };
}
export async function assertRenderInputsReady(job: RenderJob): Promise<void> {
  const result = await inspectRenderInputs(job);
  if (!result.ready) throw new Error("Render input preflight failed: " +
    result.issues.map((item) => item.code + " (" + item.uri + "): " + item.message).join("; "));
}
