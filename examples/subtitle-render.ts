import type { RenderJob } from "../src/render-job.js";
import { buildFfmpegCommand } from "../src/render/ffmpeg-command.js";

/**
 * Example only: stage these files locally before running the returned command.
 * Subtitle timestamps are relative to the beginning of their own scene.
 */
const job: RenderJob = {
  jobVersion: 1,
  title: "How a router forwards data",
  output: {
    uri: "./output/router-explainer.mp4",
    width: 1080,
    height: 1920,
    framesPerSecond: 30,
    format: "mp4",
    videoCodec: "libx264",
  },
  totalDurationSeconds: 8,
  scenes: [
    {
      sceneId: "request",
      sequence: 1,
      startSeconds: 0,
      durationSeconds: 4,
      imageUri: "./media/request.png",
      narrationAudioUri: "./media/request.wav",
      subtitleUri: "./media/request.srt",
    },
    {
      sceneId: "route",
      sequence: 2,
      startSeconds: 4,
      durationSeconds: 4,
      imageUri: "./media/route.png",
      narrationAudioUri: "./media/route.wav",
      subtitleUri: "./media/route.vtt",
    },
  ],
  warnings: [],
};

const command = buildFfmpegCommand(job);
process.stdout.write(command.executable + " " + command.args.map((arg) => JSON.stringify(arg)).join(" ") + "\n");
