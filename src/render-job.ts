import type { Storyboard } from "./storyboard.js";
import type { MediaAsset } from "./media-assets.js";

export type RenderFormat = "mp4" | "webm";

export interface RenderSettings {
  outputUri: string;
  width?: number;
  height?: number;
  framesPerSecond?: number;
  format?: RenderFormat;
}

export interface RenderJobScene {
  sceneId: string;
  sequence: number;
  startSeconds: number;
  durationSeconds: number;
  imageUri: string;
  narrationAudioUri?: string;
  subtitleUri?: string;
}

export interface RenderJob {
  jobVersion: 1;
  title: string;
  output: {
    uri: string;
    width: number;
    height: number;
    framesPerSecond: number;
    format: RenderFormat;
    videoCodec: "libx264" | "libvpx-vp9";
  };
  totalDurationSeconds: number;
  scenes: RenderJobScene[];
  warnings: string[];
}

function validateSettings(settings: RenderSettings): Required<RenderSettings> {
  const width = settings.width ?? 1920;
  const height = settings.height ?? 1080;
  const framesPerSecond = settings.framesPerSecond ?? 30;
  const format = settings.format ?? "mp4";
  if (typeof settings.outputUri !== "string" || !settings.outputUri.trim()) {
    throw new TypeError("outputUri must be a non-empty string");
  }
  if (!Number.isInteger(width) || width < 2 || width % 2 !== 0) {
    throw new RangeError("width must be a positive even integer");
  }
  if (!Number.isInteger(height) || height < 2 || height % 2 !== 0) {
    throw new RangeError("height must be a positive even integer");
  }
  if (!Number.isFinite(framesPerSecond) || framesPerSecond <= 0 || framesPerSecond > 120) {
    throw new RangeError("framesPerSecond must be greater than 0 and at most 120");
  }
  if (format !== "mp4" && format !== "webm") throw new TypeError("Unsupported render format");
  return { outputUri: settings.outputUri, width, height, framesPerSecond, format };
}

/**
 * Builds a renderer-neutral job manifest from approved scene assets.
 * This module does not execute FFmpeg or access the filesystem/network.
 */
export function createRenderJob(
  storyboard: Storyboard,
  assets: MediaAsset[],
  settings: RenderSettings,
): RenderJob {
  const output = validateSettings(settings);
  if (!storyboard || !Array.isArray(storyboard.scenes) || storyboard.scenes.length === 0) {
    throw new TypeError("Storyboard must contain at least one scene");
  }
  if (typeof storyboard.lessonTitle !== "string" || !storyboard.lessonTitle.trim()) {
    throw new TypeError("Storyboard title must be non-empty");
  }

  const seenScenes = new Set<string>();
  let cursor = 0;
  const warnings: string[] = [];
  const scenes = storyboard.scenes.map((scene) => {
    if (!scene.sceneId || seenScenes.has(scene.sceneId)) {
      throw new TypeError("Storyboard scene IDs must be non-empty and unique");
    }
    seenScenes.add(scene.sceneId);
    if (!Number.isFinite(scene.durationSeconds) || scene.durationSeconds <= 0) {
      throw new RangeError("Scene duration must be positive");
    }
    const sceneAssets = assets.filter((asset) =>
      asset.sceneId === scene.sceneId && asset.status === "approved" && typeof asset.uri === "string" && asset.uri.trim());
    const image = sceneAssets.find((asset) => asset.kind === "image");
    if (!image?.uri) {
      throw new Error("Missing approved image asset for scene: " + scene.sceneId);
    }
    const audio = sceneAssets.find((asset) => asset.kind === "audio");
    const subtitle = sceneAssets.find((asset) => asset.kind === "subtitle");
    if (!audio) warnings.push("No approved narration audio for scene " + scene.sceneId);
    cursor += scene.durationSeconds;
    return {
      sceneId: scene.sceneId,
      sequence: scene.sequence,
      startSeconds: cursor - scene.durationSeconds,
      durationSeconds: scene.durationSeconds,
      imageUri: image.uri,
      ...(audio?.uri ? { narrationAudioUri: audio.uri } : {}),
      ...(subtitle?.uri ? { subtitleUri: subtitle.uri } : {}),
    };
  });

  return {
    jobVersion: 1,
    title: storyboard.lessonTitle,
    output: {
      uri: output.outputUri,
      width: output.width,
      height: output.height,
      framesPerSecond: output.framesPerSecond,
      format: output.format,
      videoCodec: output.format === "mp4" ? "libx264" : "libvpx-vp9",
    },
    totalDurationSeconds: cursor,
    scenes,
    warnings,
  };
}
