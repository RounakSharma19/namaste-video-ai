import type { RenderJob } from "../render-job.js";

export function validateRenderJob(job: RenderJob): void {
  if (!job || typeof job !== "object") throw new TypeError("Render job must be an object");
  if (job.jobVersion !== 1) throw new TypeError("Unsupported render job version");
  if (typeof job.title !== "string" || !job.title.trim()) throw new TypeError("title must be non-empty");
  if (!Number.isFinite(job.totalDurationSeconds) || job.totalDurationSeconds <= 0) {
    throw new TypeError("totalDurationSeconds must be positive");
  }
  if (!job.output || typeof job.output.uri !== "string" || !job.output.uri.trim()) {
    throw new TypeError("output.uri must be non-empty");
  }
  if (!Number.isInteger(job.output.width) || job.output.width < 2 || job.output.width % 2 !== 0 ||
      !Number.isInteger(job.output.height) || job.output.height < 2 || job.output.height % 2 !== 0) {
    throw new TypeError("Output dimensions must be positive even integers");
  }
  if (!Number.isFinite(job.output.framesPerSecond) ||
      job.output.framesPerSecond <= 0 || job.output.framesPerSecond > 120) {
    throw new TypeError("Invalid output frame rate");
  }
  if (job.output.format !== "mp4" && job.output.format !== "webm") {
    throw new TypeError("Unsupported output format");
  }
  const expectedCodec = job.output.format === "mp4" ? "libx264" : "libvpx-vp9";
  if (job.output.videoCodec !== expectedCodec) throw new TypeError("Codec does not match output format");
  if (!Array.isArray(job.scenes) || job.scenes.length === 0) throw new TypeError("scenes must not be empty");

  const ids = new Set<string>();
  let cursor = 0;
  for (const scene of job.scenes) {
    if (!scene || typeof scene.sceneId !== "string" || !scene.sceneId.trim() || ids.has(scene.sceneId)) {
      throw new TypeError("Scene IDs must be non-empty and unique");
    }
    ids.add(scene.sceneId);
    if (!Number.isInteger(scene.sequence) || scene.sequence < 1) throw new TypeError("Invalid scene sequence");
    if (!Number.isFinite(scene.startSeconds) || scene.startSeconds !== cursor) {
      throw new TypeError("Scene start times must be contiguous");
    }
    if (!Number.isFinite(scene.durationSeconds) || scene.durationSeconds <= 0) {
      throw new TypeError("Scene duration must be positive");
    }
    if (typeof scene.imageUri !== "string" || !scene.imageUri.trim()) {
      throw new TypeError("Every render scene requires an image URI");
    }
    for (const [field, value] of [["narrationAudioUri", scene.narrationAudioUri], ["subtitleUri", scene.subtitleUri]] as const) {
      if (value !== undefined && (typeof value !== "string" || !value.trim())) {
        throw new TypeError(field + " must be non-empty when provided");
      }
    }
    cursor += scene.durationSeconds;
  }
  if (cursor !== job.totalDurationSeconds) throw new TypeError("Scene durations must equal totalDurationSeconds");
  if (!Array.isArray(job.warnings) || job.warnings.some((warning) => typeof warning !== "string")) {
    throw new TypeError("warnings must be an array of strings");
  }
}

export function serializeRenderJob(job: RenderJob): string {
  validateRenderJob(job);
  return JSON.stringify(job, null, 2);
}

export function parseRenderJobJson(json: string): RenderJob {
  const parsed: unknown = JSON.parse(json);
  validateRenderJob(parsed as RenderJob);
  return parsed as RenderJob;
}
