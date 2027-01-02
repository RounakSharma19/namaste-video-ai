export interface CaptionCue {
  sequence: number;
  sceneId: string;
  startSeconds: number;
  endSeconds: number;
  text: string;
}

/**
 * Split narration into readable caption cues and distribute them across a scene.
 * This is a timing estimate, not speech recognition or word-level alignment.
 */
export function createCaptionCues(
  sceneId: string,
  narration: string,
  sceneDurationSeconds: number,
  maxWordsPerCue = 8,
): CaptionCue[] {
  if (!sceneId.trim()) throw new TypeError("sceneId is required");
  if (!Number.isFinite(sceneDurationSeconds) || sceneDurationSeconds <= 0) {
    throw new RangeError("sceneDurationSeconds must be positive");
  }
  if (!Number.isInteger(maxWordsPerCue) || maxWordsPerCue <= 0) {
    throw new RangeError("maxWordsPerCue must be a positive integer");
  }

  const words = narration.trim().match(/\S+/g) ?? [];
  if (words.length === 0) return [];

  const chunks: string[] = [];
  for (let index = 0; index < words.length; index += maxWordsPerCue) {
    chunks.push(words.slice(index, index + maxWordsPerCue).join(" "));
  }

  let elapsedWords = 0;
  return chunks.map((text, index) => {
    const cueWords = text.split(/\s+/).length;
    const startSeconds = sceneDurationSeconds * (elapsedWords / words.length);
    elapsedWords += cueWords;
    const endSeconds = index === chunks.length - 1
      ? sceneDurationSeconds
      : sceneDurationSeconds * (elapsedWords / words.length);
    return { sequence: index + 1, sceneId, startSeconds, endSeconds, text };
  });
}
