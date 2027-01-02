import type { MediaAsset } from "../media-assets.js";
import { MediaAssetRegistry } from "../media-assets.js";

export interface MediaAssetManifest {
  version: 1;
  assets: MediaAsset[];
}

export function createMediaAssetManifest(assets: MediaAsset[]): MediaAssetManifest {
  const registry = new MediaAssetRegistry();
  for (const asset of assets) registry.register(asset);
  return { version: 1, assets: registry.list() };
}

export function serializeMediaAssetManifest(assets: MediaAsset[]): string {
  return JSON.stringify(createMediaAssetManifest(assets), null, 2);
}

export function parseMediaAssetManifest(json: string): MediaAssetManifest {
  const parsed: unknown = JSON.parse(json);
  if (!parsed || typeof parsed !== "object") throw new TypeError("Manifest must be an object");
  const candidate = parsed as Partial<MediaAssetManifest>;
  if (candidate.version !== 1 || !Array.isArray(candidate.assets)) {
    throw new TypeError("Unsupported or malformed media asset manifest");
  }
  return createMediaAssetManifest(candidate.assets);
}
