import type { AudioProductionPlan } from "../audio-plan.js";

export function serializeAudioProductionPlan(plan: AudioProductionPlan): string {
  validateAudioProductionPlan(plan);
  return JSON.stringify(plan, null, 2);
}

export function parseAudioProductionPlanJson(json: string): AudioProductionPlan {
  const parsed: unknown = JSON.parse(json);
  validateAudioProductionPlan(parsed as AudioProductionPlan);
  return parsed as AudioProductionPlan;
}

export function validateAudioProductionPlan(plan: AudioProductionPlan): void {
  if (!plan || typeof plan !== "object") throw new TypeError("Audio plan must be an object");
  if (typeof plan.lessonTitle !== "string" || !plan.lessonTitle.trim()) {
    throw new TypeError("lessonTitle must be a non-empty string");
  }
  if (!Number.isFinite(plan.totalDurationSeconds) || plan.totalDurationSeconds < 0) {
    throw new TypeError("totalDurationSeconds must be non-negative");
  }
  const volume = (value: number, field: string) => {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new TypeError(field + " must be between 0 and 1");
    }
  };
  if (!plan.musicBed || plan.musicBed.startSeconds !== 0 ||
      plan.musicBed.endSeconds !== plan.totalDurationSeconds) {
    throw new TypeError("musicBed must span the complete lesson");
  }
  if (!["calm", "curious", "uplifting", "focused"].includes(plan.musicBed.mood)) {
    throw new TypeError("musicBed.mood is unsupported");
  }
  volume(plan.musicBed.volume, "musicBed.volume");
  volume(plan.narration?.targetVolume, "narration.targetVolume");
  if (typeof plan.musicBed.duckDuringNarration !== "boolean") {
    throw new TypeError("musicBed.duckDuringNarration must be a boolean");
  }
  if (!Array.isArray(plan.transitionCues)) throw new TypeError("transitionCues must be an array");

  const ids = new Set<string>();
  for (const cue of plan.transitionCues) {
    if (!cue || typeof cue !== "object") throw new TypeError("Each cue must be an object");
    if (!cue.cueId || ids.has(cue.cueId)) throw new TypeError("Cue IDs must be non-empty and unique");
    ids.add(cue.cueId);
    if (!cue.sceneId || !Number.isInteger(cue.sequence) || cue.sequence < 1) {
      throw new TypeError("Each cue needs a scene ID and positive sequence");
    }
    if (!Number.isFinite(cue.startSeconds) || !Number.isFinite(cue.endSeconds) ||
        cue.startSeconds < 0 || cue.endSeconds < cue.startSeconds ||
        cue.endSeconds > plan.totalDurationSeconds) {
      throw new TypeError("Cue timing is outside the lesson duration");
    }
    if (!["soft-whoosh", "gentle-chime"].includes(cue.sound)) {
      throw new TypeError("Cue sound is unsupported");
    }
    if (typeof cue.purpose !== "string" || !cue.purpose.trim()) {
      throw new TypeError("Cue purpose must be a non-empty string");
    }
  }
}
