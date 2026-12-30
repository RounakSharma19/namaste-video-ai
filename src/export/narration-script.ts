import type { NarrationScript } from "../narration-script.js";

/** Format an authored narration script for recording or review. */
export function exportNarrationScript(script: NarrationScript): string {
  if (!script.title.trim()) throw new TypeError("Narration script title is required");
  if (script.scenes.length === 0) throw new TypeError("Narration script must contain at least one scene");

  const sceneSections = script.scenes.map((scene) => {
    const timing = scene.fitsScene
      ? `Estimated ${scene.estimatedDurationSeconds}s / allocated ${scene.allocatedDurationSeconds}s`
      : `OVER BUDGET: estimated ${scene.estimatedDurationSeconds}s / allocated ${scene.allocatedDurationSeconds}s`;
    return [
      `## Scene ${scene.sequence}: ${scene.heading}`,
      `Scene ID: ${scene.sceneId}`,
      `Timing: ${timing}`,
      "",
      scene.narrationText,
    ].join("\n");
  });

  return [
    `# Narration Script: ${script.title}`,
    `Audience: ${script.audience}`,
    `Speaking rate: ${script.wordsPerMinute} words per minute`,
    `Estimated total: ${script.estimatedDurationSeconds}s / allocated ${script.allocatedDurationSeconds}s`,
    "",
    ...sceneSections,
    "",
  ].join("\n\n");
}
