import type { CaptionCue } from "../captions.js";

function formatTimestamp(seconds: number, decimalSeparator: "," | "."): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new RangeError("Caption timestamps must be non-negative finite numbers");
  }
  const milliseconds = Math.round(seconds * 1000);
  const hours = Math.floor(milliseconds / 3_600_000);
  const minutes = Math.floor((milliseconds % 3_600_000) / 60_000);
  const wholeSeconds = Math.floor((milliseconds % 60_000) / 1000);
  const remainder = milliseconds % 1000;
  const pad = (value: number, length = 2) => String(value).padStart(length, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(wholeSeconds)}${decimalSeparator}${pad(remainder, 3)}`;
}

function validateCues(cues: CaptionCue[]): void {
  let previousEnd = 0;
  cues.forEach((cue, index) => {
    if (!cue.text.trim()) throw new TypeError(`Caption cue ${index + 1} has no text`);
    if (!Number.isFinite(cue.startSeconds) || !Number.isFinite(cue.endSeconds)) {
      throw new TypeError(`Caption cue ${index + 1} has an invalid timestamp`);
    }
    if (cue.startSeconds < previousEnd || cue.endSeconds <= cue.startSeconds) {
      throw new RangeError(`Caption cue ${index + 1} overlaps or has an invalid duration`);
    }
    previousEnd = cue.endSeconds;
  });
}

/** Export caption cues in SubRip (.srt) format. */
export function exportSrt(cues: CaptionCue[]): string {
  validateCues(cues);
  return cues.map((cue, index) => [
    String(index + 1),
    `${formatTimestamp(cue.startSeconds, ",")} --> ${formatTimestamp(cue.endSeconds, ",")}`,
    cue.text,
  ].join("\n")).join("\n\n");
}

/** Export caption cues in WebVTT (.vtt) format. */
export function exportWebVtt(cues: CaptionCue[]): string {
  validateCues(cues);
  const body = cues.map((cue) => [
    `${formatTimestamp(cue.startSeconds, ".")} --> ${formatTimestamp(cue.endSeconds, ".")}`,
    cue.text,
  ].join("\n")).join("\n\n");
  return body ? `WEBVTT\n\n${body}\n` : "WEBVTT\n";
}
