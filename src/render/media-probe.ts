import { spawn } from "node:child_process";

export interface MediaStreamInfo {
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  sample_rate?: string;
  channels?: number;
  duration?: string;
}

export interface MediaProbeResult {
  format?: { duration?: string; format_name?: string };
  streams: MediaStreamInfo[];
}

export interface MediaProbeOptions {
  executable?: string;
  maxOutputBytes?: number;
  signal?: AbortSignal;
}

/** Reads container and stream metadata using ffprobe's JSON output. */
export function probeMedia(input: string, options: MediaProbeOptions = {}): Promise<MediaProbeResult> {
  if (!input.trim()) return Promise.reject(new TypeError("Media input path must be non-empty"));
  if (options.signal?.aborted) return Promise.reject(options.signal.reason ?? new Error("Probe aborted"));
  const executable = options.executable ?? "ffprobe";
  const maxOutputBytes = options.maxOutputBytes ?? 1_048_576;
  if (!executable.trim()) return Promise.reject(new TypeError("ffprobe executable must be non-empty"));
  if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1024) {
    return Promise.reject(new RangeError("maxOutputBytes must be an integer of at least 1024"));
  }

  return new Promise((resolve, reject) => {
    const child = spawn(executable, ["-v", "error", "-show_format", "-show_streams", "-of", "json", input], {
      shell: false, stdio: ["ignore", "pipe", "pipe"], signal: options.signal,
    });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const fail = (error: Error) => { if (!settled) { settled = true; reject(error); } };
    child.once("error", fail);
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
      if (Buffer.byteLength(stdout, "utf8") > maxOutputBytes) {
        child.kill();
        fail(new Error("ffprobe output exceeded configured limit"));
      }
    });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => { stderr = (stderr + chunk).slice(-8192); });
    child.once("close", (code) => {
      if (settled) return;
      if (code !== 0) { fail(new Error(`ffprobe exited with code ${String(code)}: ${stderr.trim()}`)); return; }
      try {
        const parsed: unknown = JSON.parse(stdout);
        if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as { streams?: unknown }).streams)) {
          throw new TypeError("ffprobe returned an invalid media document");
        }
        settled = true;
        resolve(parsed as MediaProbeResult);
      } catch (error) {
        fail(error instanceof Error ? error : new Error(String(error)));
      }
    });
  });
}
