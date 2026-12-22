# Render Job Planning

The render-job planner converts a storyboard and approved media metadata into a deterministic render manifest. It is the hand-off contract between lesson planning and a future renderer.

## Example

```ts
import { createRenderJob } from "../src/render-job.js";

const job = createRenderJob(storyboard, approvedAssets, {
  outputUri: "./renders/http-basics.mp4",
  width: 1920,
  height: 1080,
  framesPerSecond: 30,
  format: "mp4",
});
```

## Asset rules

Every storyboard scene must have an approved image asset with a non-empty URI. Approved audio and subtitle assets are attached when present. Missing narration audio produces a warning rather than blocking a silent render.

Only assets with status `approved` are considered. A planned, ready, or rejected asset is never silently selected.

## Output settings

Defaults are 1920×1080 at 30 fps in MP4 format. Dimensions must be even integers for common encoder compatibility. Frame rates above 120 fps are rejected. WebM selects the VP9 codec label; MP4 selects H.264.

## Export

Use `serializeRenderJob` to validate and export the render manifest as JSON. Use `parseRenderJobJson` to parse and validate a saved manifest.

## Current limitations

This creates a renderer-neutral job description only. It does not invoke FFmpeg, read local files, verify that URIs exist, download remote assets, mix audio, burn subtitles, or create a video. A future renderer adapter should resolve asset URIs safely, verify media metadata, execute a media pipeline, capture logs, and report output status.
