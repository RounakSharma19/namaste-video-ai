import type { Storyboard } from "../storyboard.js";
import { assertValidStoryboard } from "../validation/storyboard-validator.js";

/** Serializes a storyboard as readable JSON for storage or downstream tools. */
export function serializeStoryboard(storyboard: Storyboard): string {
  assertValidStoryboard(storyboard);
  return JSON.stringify(storyboard, null, 2);
}

/** Parses JSON and validates every scene before returning a storyboard. */
export function parseStoryboardJson(json: string): Storyboard {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (error) {
    throw new SyntaxError("Storyboard content is not valid JSON", { cause: error });
  }

  assertValidStoryboard(value);
  return value;
}
