import { spawn } from "node:child_process";

export interface FfmpegProgress {
  outTimeSeconds: number;
  percent: number;
  speed?: string;
  frame?: number;
}

export interface FfmpegRunOptions {
  executable?: string;
  signal?: AbortSignal;
  totalDurationSeconds?: number;
  onProgress?: (progress: FfmpegProgress) => void;
  maxStderrBytes?: number;
}

export interface FfmpegRunResult {
  exitCode: number;
  stderr: string;
}

/** Runs FFmpeg without a shell and parses its machine-readable progress stream. */
export function runFfmpeg(args: string[], options: FfmpegRunOptions = {}): Promise<FfmpegRunResult> {
  const executable = options.executable ?? "ffmpeg";
  if (!executable.trim()) return Promise.reject(new TypeError("FFmpeg executable must be non-empty"));
  if (!Array.isArray(args) || args.some((arg) => typeof arg !== "string")) {
    return Promise.reject(new TypeError("FFmpeg args must be an array of strings"));
  }
  if (options.totalDurationSeconds !== undefined &&
      (!Number.isFinite(options.totalDurationSeconds) || options.totalDurationSeconds <= 0)) {
    return Promise.reject(new RangeError("totalDurationSeconds must be positive"));
  }
  if (options.signal?.aborted) {
    return Promise.reject(options.signal.reason ?? new Error("FFmpeg execution aborted"));
  }

  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
      signal: options.signal,
    });
    let stdoutBuffer = "";
    let stderr = "";
    let settled = false;
    const maxStderrBytes = options.maxStderrBytes ?? 16_384;

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    child.once("error", (error) => fail(error));
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdoutBuffer += chunk;
      const lines = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = lines.pop() ?? "";
      const fields = new Map<string, string>();
      for (const line of lines) {
        const separator = line.indexOf("=");
        if (separator > 0) fields.set(line.slice(0, separator), line.slice(separator + 1));
        if (line === "progress=continue" || line === "progress=end") {
          const rawTime = fields.get("out_time_us") ?? fields.get("out_time_ms");
          const outTimeSeconds = rawTime ? Number(rawTime) / 1_000_000 : 0;
          const total = options.totalDurationSeconds;
          options.onProgress?.({
            outTimeSeconds,
            percent: total ? Math.min(100, Math.max(0, (outTimeSeconds / total) * 100)) : 0,
            ...(fields.has("speed") ? { speed: fields.get("speed") } : {}),
            ...(fields.has("frame") && Number.isFinite(Number(fields.get("frame")))
              ? { frame: Number(fields.get("frame")) } : {}),
          });
          fields.clear();
        }
      }
    });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => {
      stderr = (stderr + chunk).slice(-maxStderrBytes);
    });
    child.once("close", (code) => {
      if (settled) return;
      settled = true;
      if (code === 0) resolve({ exitCode: 0, stderr });
      else reject(new Error(`FFmpeg exited with code ${String(code)}: ${stderr.trim()}`));
    });
  });
}
