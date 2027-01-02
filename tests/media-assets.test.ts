import test from "node:test";
import assert from "node:assert/strict";
import { MediaAssetRegistry, type MediaAsset } from "../src/media-assets.js";
import {
  createMediaAssetManifest,
  parseMediaAssetManifest,
  serializeMediaAssetManifest,
} from "../src/export/media-assets-json.js";

const sample: MediaAsset = {
  id: "image-01",
  sceneId: "scene-01",
  kind: "image",
  title: "Request lifecycle diagram",
  status: "planned",
  sizeBytes: 1200,
  altText: "A client sends a request to a server",
};

test("registers assets and returns defensive copies", () => {
  const registry = new MediaAssetRegistry();
  const added = registry.register(sample);
  added.title = "Changed outside registry";
  assert.equal(registry.get(sample.id)?.title, sample.title);
  assert.throws(() => registry.register(sample), /already exists/);
});

test("filters assets by scene, kind, and status", () => {
  const registry = new MediaAssetRegistry();
  registry.register(sample);
  registry.register({ ...sample, id: "audio-01", kind: "audio", status: "ready" });
  assert.equal(registry.list({ sceneId: "scene-01", kind: "image" }).length, 1);
  assert.equal(registry.list({ status: "ready" }).length, 1);
});

test("enforces valid lifecycle transitions", () => {
  const registry = new MediaAssetRegistry();
  registry.register(sample);
  registry.setStatus(sample.id, "ready");
  registry.setStatus(sample.id, "approved");
  assert.equal(registry.get(sample.id)?.status, "approved");
  assert.throws(() => registry.setStatus(sample.id, "rejected"), /Invalid asset status transition/);
});

test("summarizes asset counts and known file sizes", () => {
  const registry = new MediaAssetRegistry();
  registry.register(sample);
  registry.register({ ...sample, id: "audio-01", kind: "audio", status: "ready", sizeBytes: 800 });
  const summary = registry.summary();
  assert.equal(summary.total, 2);
  assert.equal(summary.byKind.image, 1);
  assert.equal(summary.byStatus.ready, 1);
  assert.equal(summary.totalSizeBytes, 2000);
});

test("validates metadata and supports removal", () => {
  const registry = new MediaAssetRegistry();
  assert.throws(() => registry.register({ ...sample, sizeBytes: -1 }), /sizeBytes/);
  registry.register(sample);
  assert.equal(registry.remove(sample.id), true);
  assert.equal(registry.remove(sample.id), false);
});

test("round-trips a versioned JSON manifest", () => {
  const manifest = createMediaAssetManifest([sample]);
  assert.deepEqual(parseMediaAssetManifest(serializeMediaAssetManifest([sample])), manifest);
  assert.throws(() => parseMediaAssetManifest(JSON.stringify({ version: 2, assets: [] })), /Unsupported/);
  assert.throws(() => createMediaAssetManifest([sample, sample]), /already exists/);
});
