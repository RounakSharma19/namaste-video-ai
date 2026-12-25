/**
 * Build an FFmpeg libass subtitles filter for a local subtitle file.
 *
 * FFmpeg filtergraph values have their own escaping rules; do not interpolate
 * arbitrary paths without escaping. This helper intentionally accepts a path
 * only (not a filter expression or user-provided style string).
 */
export function buildSubtitleFilter(subtitleUri: string): string {
  if (typeof subtitleUri !== "string" || !subtitleUri.trim()) {
    throw new TypeError("Subtitle URI must be a non-empty string");
  }
  const escaped = subtitleUri
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/,/g, "\\,")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]");
  return "subtitles=filename='" + escaped + "'";
}
