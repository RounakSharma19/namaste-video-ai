import type { FfmpegProgress } from "./ffmpeg-runner.js";
import type { OutputValidationResult } from "./output-validation.js";

export type RenderQueueStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export interface RenderQueueEntry {
  id: string;
  status: RenderQueueStatus;
  progress: FfmpegProgress;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  outputUri: string;
  error?: string;
}

export type RenderQueueListener = (entry: RenderQueueEntry) => void;

export type RenderExecutor = (
  job: import("../render-job.js").RenderJob,
  signal: AbortSignal,
  onProgress: (progress: FfmpegProgress) => void,
) => Promise<void>;

export interface RenderQueueOptions {
  concurrency?: number;
  ffmpegExecutable?: string;
  execute?: RenderExecutor;
  validateOutput?: (job: import("../render-job.js").RenderJob) => Promise<OutputValidationResult>;
}
