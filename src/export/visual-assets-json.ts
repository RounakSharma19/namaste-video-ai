import type { VisualAssetPlan } from "../visual-assets.js";

/** Serialize scene visual briefs for a downstream image-generation workflow. */
export function exportVisualAssetPlanJson(plan: VisualAssetPlan): string {
  if (!plan.lessonTitle.trim()) throw new TypeError("Visual asset plan title is required");
  if (!Array.isArray(plan.assets) || plan.assets.length === 0) {
    throw new TypeError("Visual asset plan must contain at least one asset");
  }

  const sceneIds = new Set<string>();
  for (const [index, asset] of plan.assets.entries()) {
    if (!asset.sceneId.trim()) throw new TypeError(`Asset ${index + 1} requires a sceneId`);
    if (sceneIds.has(asset.sceneId)) throw new TypeError(`Duplicate visual asset sceneId: ${asset.sceneId}`);
    sceneIds.add(asset.sceneId);
    if (!asset.prompt.trim()) throw new TypeError(`Asset ${asset.sceneId} requires a prompt`);
    if (!asset.altText.trim()) throw new TypeError(`Asset ${asset.sceneId} requires alt text`);
  }

  return JSON.stringify(plan, null, 2);
}
