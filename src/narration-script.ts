import type { Storyboard } from "./storyboard.js";
import { estimateNarrationDuration } from "./narration.js";

export interface NarrationScriptScene {
  sceneId: string;
  sequence: number;
  heading: string;
  narrationText: string;
  allocatedDurationSeconds: number;
  estimatedDurationSeconds: number;
  fitsScene: boolean;
}

export interface NarrationScript {
  title: string;
  audience: string;
  wordsPerMinute: number;
  estimatedDurationSeconds: number;
  allocatedDurationSeconds: number;
  scenes: NarrationScriptScene[];
}

export interface NarrationScriptOptions {
  wordsPerMinute?: number;
}

/**
 * Attach human-written narration to storyboard scenes and estimate its speaking time.
 * The function does not generate narration or synthesize audio.
 */
export function createNarrationScript(
  storyboard: Storyboard,
  narrationBySceneId: Record<string, string>,
  options: NarrationScriptOptions = {},
): NarrationScript {
  const wordsPerMinute = options.wordsPerMinute ?? 140;
  if (!Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    throw new RangeError("wordsPerMinute must be a positive number");
  }

  const sceneIds = new Set(storyboard.scenes.map((scene) => scene.sceneId));
  const suppliedIds = Object.keys(narrationBySceneId);
  const missing = [...sceneIds].filter((id) => !(id in narrationBySceneId));
  const unexpected = suppliedIds.filter((id) => !sceneIds.has(id));
  if (missing.length || unexpected.length) {
    const details = [
      missing.length ? `Missing narration for: ${missing.join(", ")}.` : "",
      unexpected.length ? `Unknown scene IDs: ${unexpected.join(", ")}.` : "",
    ].filter(Boolean).join(" ");
    throw new TypeError(details);
  }

  const scenes = storyboard.scenes.map((scene) => {
    const narrationText = narrationBySceneId[scene.sceneId]?.trim();
    if (!narrationText) {
      throw new TypeError(`Narration for ${scene.sceneId} must not be empty`);
    }
    const estimate = estimateNarrationDuration(narrationText, wordsPerMinute);
    return {
      sceneId: scene.sceneId,
      sequence: scene.sequence,
      heading: scene.heading,
      narrationText,
      allocatedDurationSeconds: scene.durationSeconds,
      estimatedDurationSeconds: estimate.estimatedDurationSeconds,
      fitsScene: estimate.estimatedDurationSeconds <= scene.durationSeconds,
    };
  });

  return {
    title: storyboard.lessonTitle,
    audience: storyboard.audience,
    wordsPerMinute,
    estimatedDurationSeconds: scenes.reduce((sum, scene) => sum + scene.estimatedDurationSeconds, 0),
    allocatedDurationSeconds: scenes.reduce((sum, scene) => sum + scene.allocatedDurationSeconds, 0),
    scenes,
  };
}
