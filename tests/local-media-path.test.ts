import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { resolveLocalMediaPath } from "../src/render/local-media-path.js";

test("resolves relative and absolute local paths", () => {
  assert.equal(resolveLocalMediaPath("./assets/scene.png"), resolve(process.cwd(), "./assets/scene.png"));
  assert.equal(resolveLocalMediaPath("/tmp/scene.png"), "/tmp/scene.png");
});
test("accepts file URLs", () => {
  const path = resolve("/tmp/lesson scene.png");
  assert.equal(resolveLocalMediaPath(pathToFileURL(path).href), path);
});
test("rejects remote schemes and empty paths", () => {
  assert.throws(() => resolveLocalMediaPath("https://example.com/scene.png"), /Only local filesystem/);
  assert.throws(() => resolveLocalMediaPath("s3://bucket/scene.png"), /Only local filesystem/);
  assert.throws(() => resolveLocalMediaPath(""), /non-empty/);
});
