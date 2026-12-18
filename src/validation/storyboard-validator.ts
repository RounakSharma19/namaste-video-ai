import type { Storyboard } from "../storyboard.js";

export interface StoryboardValidationResult {
  valid: boolean;
  errors: string[];
}

/** Validate the full storyboard shape before it reaches an exporter or renderer. */
export function validateStoryboard(value: unknown): StoryboardValidationResult {
  const errors: string[] = [];
  if (!isRecord(value)) {
    return { valid: false, errors: ["Storyboard must be an object."] };
  }

  if (!isNonEmptyString(value.lessonTitle)) errors.push("lessonTitle must be a non-empty string.");
  if (!isNonEmptyString(value.audience)) errors.push("audience must be a non-empty string.");
  if (!isFiniteNumber(value.totalDurationSeconds) || value.totalDurationSeconds <= 0) {
    errors.push("totalDurationSeconds must be a positive finite number.");
  }
  if (!Array.isArray(value.scenes) || value.scenes.length === 0) {
    errors.push("scenes must be a non-empty array.");
  } else {
    const ids = new Set<string>();
    let durationTotal = 0;
    value.scenes.forEach((scene: unknown, index: number) => {
      const prefix = `scenes[${index}]`;
      if (!isRecord(scene)) {
        errors.push(`${prefix} must be an object.`);
        return;
      }
      if (!isNonEmptyString(scene.sceneId)) {
        errors.push(`${prefix}.sceneId must be a non-empty string.`);
      } else if (ids.has(scene.sceneId)) {
        errors.push(`${prefix}.sceneId must be unique.`);
      } else {
        ids.add(scene.sceneId);
      }
      if (scene.sequence !== index + 1) errors.push(`${prefix}.sequence must equal ${index + 1}.`);
      if (!isNonEmptyString(scene.heading)) errors.push(`${prefix}.heading must be a non-empty string.`);
      if (!isNonEmptyString(scene.learningObjective)) errors.push(`${prefix}.learningObjective must be a non-empty string.`);
      if (!isFiniteNumber(scene.durationSeconds) || scene.durationSeconds <= 0) {
        errors.push(`${prefix}.durationSeconds must be a positive finite number.`);
      } else {
        durationTotal += scene.durationSeconds;
      }
      if (!isNonEmptyString(scene.narrationPrompt)) errors.push(`${prefix}.narrationPrompt must be a non-empty string.`);
      if (!isNonEmptyString(scene.visualPrompt)) errors.push(`${prefix}.visualPrompt must be a non-empty string.`);
    });
    if (isFiniteNumber(value.totalDurationSeconds) && Math.abs(durationTotal - value.totalDurationSeconds) > 0.001) {
      errors.push("totalDurationSeconds must equal the sum of scene durations.");
    }
  }

  return { valid: errors.length === 0, errors };
}

export function assertValidStoryboard(value: unknown): asserts value is Storyboard {
  const result = validateStoryboard(value);
  if (!result.valid) throw new TypeError(`Invalid storyboard: ${result.errors.join(" ")}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
