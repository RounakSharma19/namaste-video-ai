export type MediaAssetKind = "image" | "audio" | "video" | "subtitle";
export type MediaAssetStatus = "planned" | "ready" | "approved" | "rejected";

export interface MediaAsset {
  id: string;
  sceneId: string;
  kind: MediaAssetKind;
  title: string;
  status: MediaAssetStatus;
  uri?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  durationSeconds?: number;
  altText?: string;
  notes?: string;
}

export interface MediaAssetFilter {
  sceneId?: string;
  kind?: MediaAssetKind;
  status?: MediaAssetStatus;
}

export interface MediaAssetSummary {
  total: number;
  byKind: Record<MediaAssetKind, number>;
  byStatus: Record<MediaAssetStatus, number>;
  totalSizeBytes: number;
}

const kinds: MediaAssetKind[] = ["image", "audio", "video", "subtitle"];
const statuses: MediaAssetStatus[] = ["planned", "ready", "approved", "rejected"];

const transitions: Record<MediaAssetStatus, MediaAssetStatus[]> = {
  planned: ["ready", "rejected"],
  ready: ["approved", "rejected", "planned"],
  approved: ["ready"],
  rejected: ["planned"],
};

function validateAsset(asset: MediaAsset): void {
  if (!asset || typeof asset !== "object") throw new TypeError("Asset must be an object");
  for (const [field, value] of [["id", asset.id], ["sceneId", asset.sceneId], ["title", asset.title]] as const) {
    if (typeof value !== "string" || !value.trim()) throw new TypeError(field + " must be a non-empty string");
  }
  if (!kinds.includes(asset.kind)) throw new TypeError("Unsupported media asset kind");
  if (!statuses.includes(asset.status)) throw new TypeError("Unsupported media asset status");
  if (asset.uri !== undefined && (typeof asset.uri !== "string" || !asset.uri.trim())) {
    throw new TypeError("uri must be a non-empty string when provided");
  }
  if (asset.sizeBytes !== undefined &&
      (!Number.isSafeInteger(asset.sizeBytes) || asset.sizeBytes < 0)) {
    throw new RangeError("sizeBytes must be a non-negative safe integer");
  }
  if (asset.durationSeconds !== undefined &&
      (!Number.isFinite(asset.durationSeconds) || asset.durationSeconds < 0)) {
    throw new RangeError("durationSeconds must be non-negative");
  }
  for (const field of ["fileName", "mimeType", "altText", "notes"] as const) {
    const value = asset[field];
    if (value !== undefined && typeof value !== "string") {
      throw new TypeError(field + " must be a string when provided");
    }
  }
}

function cloneAsset(asset: MediaAsset): MediaAsset {
  return { ...asset };
}

/**
 * Lightweight in-memory registry for assets associated with storyboard scenes.
 * Persistence and binary file storage are intentionally left to a future adapter.
 */
export class MediaAssetRegistry {
  private readonly assets = new Map<string, MediaAsset>();

  register(asset: MediaAsset): MediaAsset {
    validateAsset(asset);
    if (this.assets.has(asset.id)) throw new Error("Asset ID already exists: " + asset.id);
    const stored = cloneAsset(asset);
    this.assets.set(stored.id, stored);
    return cloneAsset(stored);
  }

  get(id: string): MediaAsset | undefined {
    const asset = this.assets.get(id);
    return asset ? cloneAsset(asset) : undefined;
  }

  list(filter: MediaAssetFilter = {}): MediaAsset[] {
    return [...this.assets.values()]
      .filter((asset) =>
        (filter.sceneId === undefined || asset.sceneId === filter.sceneId) &&
        (filter.kind === undefined || asset.kind === filter.kind) &&
        (filter.status === undefined || asset.status === filter.status))
      .map(cloneAsset);
  }

  setStatus(id: string, nextStatus: MediaAssetStatus): MediaAsset {
    if (!statuses.includes(nextStatus)) throw new TypeError("Unsupported media asset status");
    const asset = this.assets.get(id);
    if (!asset) throw new Error("Unknown media asset: " + id);
    if (asset.status !== nextStatus && !transitions[asset.status].includes(nextStatus)) {
      throw new Error("Invalid asset status transition: " + asset.status + " -> " + nextStatus);
    }
    const updated = { ...asset, status: nextStatus };
    this.assets.set(id, updated);
    return cloneAsset(updated);
  }

  remove(id: string): boolean {
    return this.assets.delete(id);
  }

  summary(): MediaAssetSummary {
    const result: MediaAssetSummary = {
      total: this.assets.size,
      byKind: { image: 0, audio: 0, video: 0, subtitle: 0 },
      byStatus: { planned: 0, ready: 0, approved: 0, rejected: 0 },
      totalSizeBytes: 0,
    };
    for (const asset of this.assets.values()) {
      result.byKind[asset.kind] += 1;
      result.byStatus[asset.status] += 1;
      result.totalSizeBytes += asset.sizeBytes ?? 0;
    }
    return result;
  }

  clear(): void {
    this.assets.clear();
  }
}
