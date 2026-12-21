import type { Storyboard } from "./storyboard.js";

export type VisualAspectRatio = "16:9" | "1:1" | "9:16";
export type VisualStyle = "clean-educational" | "whiteboard" | "editorial-illustration" | "photorealistic";

export interface VisualAssetOptions {
  aspectRatio?: VisualAspectRatio;
  style?: VisualStyle;
  includeTextInImage?: boolean;
  backgroundContext?: string;
}

export interface SceneVisualAsset {
  sceneId: string;
  sequence: number;
  title: string;
  learningObjective: string;
  aspectRatio: VisualAspectRatio;
  style: VisualStyle;
  prompt: string;
  altText: string;
  textOverlayRecommended: boolean;
}

export interface VisualAssetPlan {
  lessonTitle: string;
  assets: SceneVisualAsset[];
}

/**
 * Convert storyboard visual directions into structured image-generation briefs.
 * This is prompt preparation only; it does not call an image model or create images.
 */
export function createVisualAssetPlan(
  storyboard: Storyboard,
  options: VisualAssetOptions = {},
): VisualAssetPlan {
  if (!storyboard.scenes.length) throw new TypeError("Storyboard must contain at least one scene");

  const aspectRatio = options.aspectRatio ?? "16:9";
  const style = options.style ?? "clean-educational";
  const allowedRatios: VisualAspectRatio[] = ["16:9", "1:1", "9:16"];
  const allowedStyles: VisualStyle[] = [
    "clean-educational",
    "whiteboard",
    "editorial-illustration",
    "photorealistic",
  ];
  if (!allowedRatios.includes(aspectRatio)) throw new TypeError("Unsupported visual aspect ratio");
  if (!allowedStyles.includes(style)) throw new TypeError("Unsupported visual style");

  const context = options.backgroundContext?.trim();
  const assets = storyboard.scenes.map((scene) => {
    const promptParts = [
      `Create one educational visual for the lesson "${storyboard.lessonTitle}".`,
      `Scene ${scene.sequence}: ${scene.heading}.`,
      `Learning objective: ${scene.learningObjective}.`,
      `Visual direction: ${scene.visualPrompt}.`,
      `Style: ${style}.`,
      `Composition: ${aspectRatio} aspect ratio; keep the main subject clear and visually balanced.`,
      context ? `Additional context: ${context}.` : "",
      options.includeTextInImage
        ? "If labels are essential, use only short, correctly spelled labels supplied by the lesson author."
        : "Do not render words, captions, logos, watermarks, or UI text inside the image; add typography during video composition.",
      "Use an accurate, accessible visual metaphor. Do not invent data, quotations, citations, or factual labels.",
    ].filter(Boolean);

    return {
      sceneId: scene.sceneId,
      sequence: scene.sequence,
      title: scene.heading,
      learningObjective: scene.learningObjective,
      aspectRatio,
      style,
      prompt: promptParts.join("\n"),
      altText: `Educational visual for ${scene.heading}: ${scene.learningObjective}`,
      textOverlayRecommended: !options.includeTextInImage,
    };
  });

  return { lessonTitle: storyboard.lessonTitle, assets };
}
