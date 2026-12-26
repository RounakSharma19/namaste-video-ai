import test from "node:test";
import assert from "node:assert/strict";
import { probeMedia } from "../src/render/media-probe.js";

test("probeMedia rejects an empty path before spawning", async () => {
  await assert.rejects(probeMedia("  "), /non-empty/);
});

test("probeMedia rejects an invalid output bound", async () => {
  await assert.rejects(probeMedia("movie.mp4", { maxOutputBytes: 12 }), /at least 1024/);
});

test("probeMedia reports a missing executable", async () => {
  await assert.rejects(probeMedia("movie.mp4", { executable: "/definitely/missing/ffprobe" }));
});
