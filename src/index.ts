/** Core domain model for educational video planning. */

export interface LessonInput {
  topic: string;
  audience: string;
  targetDurationMinutes: number;
  learningObjectives: string[];
}

export interface LessonPlan {
  title: string;
  audience: string;
  targetDurationMinutes: number;
  learningObjectives: string[];
  scenes: LessonScene[];
}

export interface LessonScene {
  id: string;
  title: string;
  objective: string;
  estimatedDurationSeconds: number;
  narrationBrief: string;
  visualDirection: string;
}

export type LessonInputError =
  | "topic_required"
  | "audience_required"
  | "duration_must_be_positive"
  | "at_least_one_objective_required";

export type LessonPlanResult =
  | { success: true; plan: LessonPlan }
  | { success: false; errors: LessonInputError[] };

/** Creates a validated draft and distributes the target duration across scenes. */
export function createLessonPlan(input: LessonInput): LessonPlanResult {
  const errors: LessonInputError[] = [];
  if (!input.topic.trim()) errors.push("topic_required");
  if (!input.audience.trim()) errors.push("audience_required");
  if (!Number.isFinite(input.targetDurationMinutes) || input.targetDurationMinutes <= 0) {
    errors.push("duration_must_be_positive");
  }
  if (input.learningObjectives.length === 0 || input.learningObjectives.some((item) => !item.trim())) {
    errors.push("at_least_one_objective_required");
  }
  if (errors.length > 0) return { success: false, errors };

  const objectives = input.learningObjectives.map((objective) => objective.trim());
  const totalSeconds = Math.round(input.targetDurationMinutes * 60);
  const secondsPerScene = Math.floor(totalSeconds / objectives.length);
  const scenes = objectives.map((objective, index): LessonScene => ({
    id: "scene-" + String(index + 1).padStart(2, "0"),
    title: "Key idea " + (index + 1),
    objective,
    estimatedDurationSeconds: index === objectives.length - 1
      ? totalSeconds - secondsPerScene * (objectives.length - 1)
      : secondsPerScene,
    narrationBrief: "Explain: " + objective,
    visualDirection: "Choose an example or diagram that clarifies: " + objective,
  }));

  return {
    success: true,
    plan: {
      title: input.topic.trim(),
      audience: input.audience.trim(),
      targetDurationMinutes: input.targetDurationMinutes,
      learningObjectives: objectives,
      scenes,
    },
  };
}

const example = createLessonPlan({
  topic: "How the internet works",
  audience: "Beginners",
  targetDurationMinutes: 3,
  learningObjectives: [
    "Understand what a network is",
    "Explain how devices exchange data",
    "Recognize the role of servers",
  ],
});

console.log(JSON.stringify(example, null, 2));
