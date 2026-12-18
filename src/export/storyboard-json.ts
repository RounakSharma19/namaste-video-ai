import type { Storyboard } from "../storyboard.js";

/** Serializes a storyboard as readable JSON for storage or downstream tools. */
export function serializeStoryboard(storyboard: Storyboard): string {
  return JSON.stringify(storyboard, null, 2);
}

/** Parses JSON and performs lightweight structural checks before returning it. */
export function parseStoryboardJson(json: string): Storyboard {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (error) {
    throw new SyntaxError("Storyboard content is not valid JSON", { cause: error });
  }

  if (!value || typeof value !== "object") {
    throw new TypeError("Storyboard must be a JSON object");
  }

  const candidate = value as Partial<Storyboard>;
  if (
    typeof candidate.lessonTitle !== "string" ||
    typeof candidate.audience !== "string" ||
    typeof candidate.totalDurationSeconds !== "number" ||
    !Array.isArray(candidate.scenes)
  ) {
    throw new TypeError("Storyboard is missing required top-level fields");
  }

  return candidate as Storyboard;
}
