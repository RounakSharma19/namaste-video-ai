import type { RenderJob } from "../render-job.js";
import { validateRenderJob } from "../export/render-job-json.js";
import { buildSubtitleFilter } from "./subtitle-filter.js";

export interface FfmpegCommand {
  executable: string;
  args: string[];
}

/**
 * Converts a validated render manifest into an FFmpeg argument vector.
 * Arguments are returned separately; callers must use spawn/execFile, never a shell.
 */
export function buildFfmpegCommand(job: RenderJob, executable = "ffmpeg"): FfmpegCommand {
  validateRenderJob(job);
  if (!executable.trim()) throw new TypeError("FFmpeg executable must be non-empty");

  const args: string[] = ["-hide_banner", "-y", "-progress", "pipe:1", "-nostats"];
  const imageInputCount = job.scenes.length;
  const audioInputs: { sceneIndex: number; inputIndex: number; startMs: number; duration: number }[] = [];

  for (const scene of job.scenes) {
    args.push("-loop", "1", "-t", String(scene.durationSeconds), "-i", scene.imageUri);
  }

  let nextInputIndex = imageInputCount;
  job.scenes.forEach((scene, sceneIndex) => {
    if (!scene.narrationAudioUri) return;
    args.push("-i", scene.narrationAudioUri);
    audioInputs.push({
      sceneIndex,
      inputIndex: nextInputIndex++,
      startMs: Math.round(scene.startSeconds * 1000),
      duration: scene.durationSeconds,
    });
  });

  const filters: string[] = [];
  job.scenes.forEach((scene, index) => {
    const subtitle = scene.subtitleUri ? buildSubtitleFilter(scene.subtitleUri) + "," : "";
    filters.push(
      `[${index}:v]scale=${job.output.width}:${job.output.height}:force_original_aspect_ratio=decrease,` +
      `pad=${job.output.width}:${job.output.height}:(ow-iw)/2:(oh-ih)/2,` +
      `setsar=1,fps=${job.output.framesPerSecond},trim=duration=${scene.durationSeconds},` +
      `${subtitle}setpts=PTS-STARTPTS[v${index}]`,
    );
  });
  const videoInputs = job.scenes.map((_, index) => `[v${index}]`).join("");
  filters.push(`${videoInputs}concat=n=${job.scenes.length}:v=1:a=0[vout]`);

  for (const audio of audioInputs) {
    filters.push(
      `[${audio.inputIndex}:a]atrim=duration=${audio.duration},asetpts=PTS-STARTPTS,` +
      `adelay=${audio.startMs}|${audio.startMs}[a${audio.sceneIndex}]`,
    );
  }
  if (audioInputs.length > 0) {
    const audioLabels = audioInputs.map((audio) => `[a${audio.sceneIndex}]`).join("");
    filters.push(
      `${audioLabels}amix=inputs=${audioInputs.length}:duration=longest:dropout_transition=0,` +
      `apad,atrim=duration=${job.totalDurationSeconds}[aout]`,
    );
  }

  args.push("-filter_complex", filters.join(";"), "-map", "[vout]");
  if (audioInputs.length > 0) args.push("-map", "[aout]");
  args.push("-t", String(job.totalDurationSeconds), "-r", String(job.output.framesPerSecond));

  if (job.output.format === "mp4") {
    args.push("-c:v", "libx264", "-pix_fmt", "yuv420p");
    if (audioInputs.length > 0) args.push("-c:a", "aac", "-b:a", "192k");
    args.push("-movflags", "+faststart");
  } else {
    args.push("-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "32");
    if (audioInputs.length > 0) args.push("-c:a", "libopus", "-b:a", "128k");
  }
  args.push(job.output.uri);

  return { executable, args };
}
