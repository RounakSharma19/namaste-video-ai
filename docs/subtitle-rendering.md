# Subtitle rendering

The FFmpeg adapter burns scene-level subtitle assets into their corresponding
scene video streams using FFmpeg's `subtitles` (libass) filter. Each
`RenderJobScene.subtitleUri` is optional; scenes without one remain unchanged.
Subtitles are applied before the scene streams are concatenated, so each
subtitle file uses timestamps local to that scene rather than the full lesson.

## Input requirements

- Provide a local filesystem path readable by the FFmpeg process.
- Use SRT or WebVTT content supported by the installed FFmpeg/libass build.
- Keep cue timestamps within the scene duration. The renderer does not rewrite
  or retime cues; validate alignment before enqueueing.
- Install an FFmpeg build with the `subtitles` filter and libass enabled.

The path is escaped as a filtergraph filename value. It is never executed
through a shell. This does not make an untrusted path safe to access: callers
must authorize and stage assets before creating a render job.

## Limitations

This first implementation uses FFmpeg's default subtitle styling and font
fallback. Font selection, safe-area checks, caption collision detection,
custom style controls, and rendered-frame visual QA remain separate work.
A missing subtitle file or unavailable libass filter causes FFmpeg to fail the
render; the queue records the failure and does not mark the output successful.

## Example

See `examples/subtitle-render.ts` for a small manifest illustrating local
per-scene subtitle paths. Run it only after staging the image, audio, and
subtitle files and installing FFmpeg with libass support.
