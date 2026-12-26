import type { RenderJob } from "../render-job.js";
import { probeMedia, type MediaProbeResult } from "./media-probe.js";

export interface OutputValidationIssue {
  code: string;
  message: string;
}

export interface OutputValidationResult {
  valid: boolean;
  durationSeconds?: number;
  issues: OutputValidationIssue[];
}

export interface OutputValidationOptions {
  probe?: (uri: string) => Promise<MediaProbeResult>;
  durationToleranceSeconds?: number;
}

/** Checks a rendered file against its requested render manifest. */
export async function validateRenderedOutput(
  job: RenderJob,
  options: OutputValidationOptions = {},
): Promise<OutputValidationResult> {
  const issues: OutputValidationIssue[] = [];
  const probe = options.probe ?? probeMedia;
  const tolerance = options.durationToleranceSeconds ?? 0.75;
  if (!Number.isFinite(tolerance) || tolerance < 0) throw new RangeError("durationToleranceSeconds must be non-negative");

  let media: MediaProbeResult;
  try {
    media = await probe(job.output.uri);
  } catch (error) {
    return { valid: false, issues: [{ code: "probe_failed", message: error instanceof Error ? error.message : String(error) }] };
  }

  const video = media.streams.find((stream) => stream.codec_type === "video");
  const audio = media.streams.find((stream) => stream.codec_type === "audio");
  if (!video) issues.push({ code: "missing_video", message: "Output contains no video stream" });
  else {
    if (video.width !== job.output.width || video.height !== job.output.height) {
      issues.push({ code: "dimensions_mismatch", message: `Expected ${job.output.width}x${job.output.height}, received ${String(video.width)}x${String(video.height)}` });
    }
  }

  const expectsAudio = job.scenes.some((scene) => Boolean(scene.narrationAudioUri));
  if (expectsAudio && !audio) issues.push({ code: "missing_audio", message: "Narration was requested but output contains no audio stream" });

  const rawDuration = media.format?.duration ?? video?.duration;
  const duration = rawDuration === undefined ? Number.NaN : Number(rawDuration);
  if (!Number.isFinite(duration) || duration <= 0) {
    issues.push({ code: "invalid_duration", message: "Output has no valid positive duration" });
  } else if (Math.abs(duration - job.totalDurationSeconds) > tolerance) {
    issues.push({ code: "duration_mismatch", message: `Expected approximately ${job.totalDurationSeconds}s, received ${duration}s` });
  }

  return { valid: issues.length === 0, ...(Number.isFinite(duration) ? { durationSeconds: duration } : {}), issues };
}
