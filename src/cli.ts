import { createLessonPlan } from "./index.js";
import { createStoryboard } from "./storyboard.js";
import { createTimeline } from "./timeline.js";

const result = createLessonPlan({
  topic: "How the internet works",
  audience: "Beginners",
  targetDurationMinutes: 3,
  learningObjectives: [
    "Understand what a network is",
    "Explain how devices exchange data",
    "Recognize the role of servers",
  ],
});

if (!result.success) {
  console.error("Could not create lesson plan:", result.errors);
  process.exitCode = 1;
} else {
  const storyboard = createStoryboard(result.plan);
  const timeline = createTimeline(storyboard);
  console.log(JSON.stringify({ lessonPlan: result.plan, storyboard, timeline }, null, 2));
}
