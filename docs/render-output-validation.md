# Rendered output validation

A successful FFmpeg exit is not sufficient evidence that a lesson is ready.
`validateRenderedOutput` probes the resulting container with the free FFmpeg
companion utility `ffprobe` and checks:

- a video stream exists;
- video dimensions match the render manifest;
- an audio stream exists whenever any scene requests narration;
- container (or video-stream) duration is positive and within a configurable
  tolerance of the planned duration.

The validator returns structured issue codes rather than treating an
unreadable, truncated, or mismatched file as ready. It does not claim that
audio is intelligible, captions are readable, or narration is semantically
synchronized; those still require media-level and human QA.

## Queue integration

The default FFmpeg render-queue executor runs this validation after FFmpeg
exits successfully. A failed probe or any validation issue moves the job to
`failed`, not `succeeded`. If a custom executor is injected, provide the
`validateOutput` callback in `RenderQueueOptions` to retain the same guarantee;
custom executors without that callback are treated as externally validated. Install `ffprobe` alongside FFmpeg and ensure it can read the
render output path. The probe process is shell-free and its JSON output is
bounded to prevent unbounded memory use.

Tests inject probe metadata, so the unit suite does not require FFmpeg or
ffprobe binaries. For a real acceptance check, render a representative MP4
and inspect playback, caption safe areas, and audio/video synchronization.
