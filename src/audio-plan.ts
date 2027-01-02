import type { Storyboard } from "./storyboard.js";

export type MusicMood = "calm" | "curious" | "uplifting" | "focused";
export type TransitionSound = "soft-whoosh" | "gentle-chime" | "none";

export interface AudioPlanOptions {
  musicMood?: MusicMood;
  transitionSound?: TransitionSound;
  musicVolume?: number;
  narrationVolume?: number;
  duckMusicDuringNarration?: boolean;
}

export interface AudioCue {
  cueId: string;
  sceneId: string;
  sequence: number;
  startSeconds: number;
  endSeconds: number;
  sound: Exclude<TransitionSound, "none">;
  purpose: string;
}

export interface AudioProductionPlan {
  lessonTitle: string;
  totalDurationSeconds: number;
  musicBed: {
    mood: MusicMood;
    startSeconds: number;
    endSeconds: number;
    volume: number;
    duckDuringNarration: boolean;
  };
  narration: {
    targetVolume: number;
  };
  transitionCues: AudioCue[];
}

const moods: MusicMood[] = ["calm", "curious", "uplifting", "focused"];
const transitions: TransitionSound[] = ["soft-whoosh", "gentle-chime", "none"];

function assertVolume(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(name + " must be between 0 and 1");
  }
}

/**
 * Builds an editor-ready audio cue sheet. It describes sound choices and timing;
 * it does not synthesize, download, or attach audio files.
 */
export function createAudioProductionPlan(
  storyboard: Storyboard,
  options: AudioPlanOptions = {},
): AudioProductionPlan {
  const mood = options.musicMood ?? "calm";
  const transition = options.transitionSound ?? "soft-whoosh";
  const musicVolume = options.musicVolume ?? 0.18;
  const narrationVolume = options.narrationVolume ?? 1;
  const duckMusicDuringNarration = options.duckMusicDuringNarration ?? true;

  if (!moods.includes(mood)) throw new TypeError("Unsupported musicMood");
  if (!transitions.includes(transition)) throw new TypeError("Unsupported transitionSound");
  assertVolume("musicVolume", musicVolume);
  assertVolume("narrationVolume", narrationVolume);

  let cursor = 0;
  const transitionCues: AudioCue[] = [];

  storyboard.scenes.forEach((scene, index) => {
    const startSeconds = cursor;
    cursor += scene.durationSeconds;
    if (index > 0 && transition !== "none") {
      transitionCues.push({
        cueId: "transition-" + scene.sceneId,
        sceneId: scene.sceneId,
        sequence: scene.sequence,
        startSeconds,
        endSeconds: Math.min(startSeconds + 1, cursor),
        sound: transition,
        purpose: "Mark the transition into " + scene.heading,
      });
    }
  });

  return {
    lessonTitle: storyboard.lessonTitle,
    totalDurationSeconds: cursor,
    musicBed: {
      mood,
      startSeconds: 0,
      endSeconds: cursor,
      volume: musicVolume,
      duckDuringNarration,
    },
    narration: { targetVolume: narrationVolume },
    transitionCues,
  };
}
