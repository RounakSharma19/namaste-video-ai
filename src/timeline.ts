import type { Storyboard } from "./storyboard.js";

export interface TimelineScene {
  sceneId: string;
  sequence: number;
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  narrationPrompt: string;
  visualPrompt: string;
}

export interface VideoTimeline {
  title: string;
  audience: string;
  totalDurationSeconds: number;
  scenes: TimelineScene[];
}

/** Assign cumulative start and end times to ordered storyboard scenes. */
export function createTimeline(storyboard: Storyboard): VideoTimeline {
  let cursor = 0;
  const scenes = storyboard.scenes.map((scene) => {
    const startSeconds = cursor;
    cursor += scene.durationSeconds;
    return {
      sceneId: scene.sceneId,
      sequence: scene.sequence,
      startSeconds,
      endSeconds: cursor,
      durationSeconds: scene.durationSeconds,
      narrationPrompt: scene.narrationPrompt,
      visualPrompt: scene.visualPrompt,
    };
  });
  return {
    title: storyboard.lessonTitle,
    audience: storyboard.audience,
    totalDurationSeconds: cursor,
    scenes,
  };
}
