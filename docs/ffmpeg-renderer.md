# FFmpeg Renderer Adapter

The render adapter turns a validated `RenderJob` into an FFmpeg command and provides a process runner with progress callbacks.

## Build a command

```ts
import { buildFfmpegCommand } from "../src/render/ffmpeg-command.js";

const command = buildFfmpegCommand(renderJob);
console.log(command.executable, command.args);
```

The command builder:
- Creates one looped still-image input per scene.
- Scales and pads images to the requested output dimensions.
- Concatenates scenes in storyboard order and preserves scene durations.
- Places each approved narration clip at its scene start time.
- Mixes available narration clips and pads the track to the full video duration.
- Selects H.264/AAC for MP4 or VP9/Opus for WebM.

## Execute with progress

```ts
import { buildFfmpegCommand } from "../src/render/ffmpeg-command.js";
import { runFfmpeg } from "../src/render/ffmpeg-runner.js";

const command = buildFfmpegCommand(renderJob);
const result = await runFfmpeg(command.args, {
  executable: command.executable,
  totalDurationSeconds: renderJob.totalDurationSeconds,
  onProgress: (progress) => console.log(progress.percent),
});
```

The runner uses Node's `spawn` with `shell: false`, streams FFmpeg's progress protocol, bounds captured stderr, and supports `AbortSignal`.

## Important limitations

- FFmpeg must be installed and available on the host.
- Input URIs must be readable by the FFmpeg process; this package does not upload or resolve assets.
- Subtitle files are not yet mapped or burned into the output.
- Background music beds, transitions, crossfades, image motion, and per-scene audio fades are not implemented.
- This adapter has not been exercised against real media files in CI yet. Validate codec availability and media compatibility in the target deployment environment.
