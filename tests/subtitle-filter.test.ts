import assert from "node:assert/strict";
import test from "node:test";
import { buildSubtitleFilter } from "../src/render/subtitle-filter.js";

test("builds a libass subtitle filter for a normal path", () => {
  assert.equal(buildSubtitleFilter("/tmp/lesson.srt"), "subtitles=filename='/tmp/lesson.srt'");
});

test("escapes filtergraph-special path characters", () => {
  assert.equal(
    buildSubtitleFilter("C:\\Lessons\\a:b,'[1].srt"),
    "subtitles=filename='C:\\\\Lessons\\\\a\\:b\\,\\'\\[1\\].srt'",
  );
});

test("rejects empty and whitespace-only paths", () => {
  assert.throws(() => buildSubtitleFilter(""), /non-empty/);
  assert.throws(() => buildSubtitleFilter("   "), /non-empty/);
});
