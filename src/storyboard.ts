import type { LessonPlan, LessonScene } from "./index.js";

export interface Storyboard {
  lessonTitle: string;
  audience: string;
  totalDurationSeconds: number;
  scenes: StoryboardScene[];
}

export interface StoryboardScene {
  sceneId: string;
  sequence: number;
  heading: string;
  learningObjective: string;
  durationSeconds: number;
  narrationPrompt: string;
  visualPrompt: string;
}

/**
 * Converts a lesson plan into a renderer-friendly storyboard structure.
 * This is a deterministic transformation: it does not call an AI service.
 */
export function createStoryboard(plan: LessonPlan): Storyboard {
  const scenes = plan.scenes.map((scene: LessonScene, index): StoryboardScene => ({
    sceneId: scene.id,
    sequence: index + 1,
    heading: scene.title,
    learningObjective: scene.objective,
    durationSeconds: scene.estimatedDurationSeconds,
    narrationPrompt: scene.narrationBrief,
    visualPrompt: scene.visualDirection,
  }));

  return {
    lessonTitle: plan.title,
    audience: plan.audience,
    totalDurationSeconds: scenes.reduce((total, scene) => total + scene.durationSeconds, 0),
    scenes,
  };
}
