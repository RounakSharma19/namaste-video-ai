import type { LessonInput } from "../index.js";

export interface PromptMessage {
  role: "system" | "user";
  content: string;
}

/**
 * Builds structured prompt messages for a future lesson-planning provider.
 * This function only prepares text; it does not call an AI service.
 */
export function buildLessonPlanPrompt(input: LessonInput): PromptMessage[] {
  const system = [
    "You are an instructional designer creating educational video lesson plans.",
    "Return valid JSON only. Do not include markdown fences or commentary.",
    "Use the requested audience and learning objectives as constraints.",
    "Create one scene per learning objective, in the supplied order.",
    "Each scene must include title, objective, narrationBrief, and visualDirection.",
    "Do not invent factual claims, citations, or sources.",
  ].join(" ");

  const user = [
    "Create a lesson plan using these details:",
    JSON.stringify({
      topic: input.topic,
      audience: input.audience,
      targetDurationMinutes: input.targetDurationMinutes,
      learningObjectives: input.learningObjectives,
    }, null, 2),
    "Return an object with title, audience, learningObjectives, and scenes.",
  ].join("\n\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}
