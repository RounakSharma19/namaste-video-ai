import type { Storyboard } from "../storyboard.js";
import { assertValidStoryboard } from "../validation/storyboard-validator.js";

/** Export a validated storyboard as a human-readable Markdown document. */
export function exportStoryboardMarkdown(storyboard: Storyboard): string {
  assertValidStoryboard(storyboard);

  const scenes = storyboard.scenes.map((scene) => [
    `## Scene ${scene.sequence}: ${scene.heading}`,
    "",
    `- **Scene ID:** ${scene.sceneId}`,
    `- **Duration:** ${scene.durationSeconds} seconds`,
    `- **Learning objective:** ${scene.learningObjective}`,
    "",
    "**Narration direction**",
    "",
    scene.narrationPrompt,
    "",
    "**Visual direction**",
    "",
    scene.visualPrompt,
  ].join("\n"));

  return [
    `# ${storyboard.lessonTitle}`,
    "",
    `**Audience:** ${storyboard.audience}`,
    `**Total duration:** ${storyboard.totalDurationSeconds} seconds`,
    "",
    ...scenes,
    "",
  ].join("\n");
}
