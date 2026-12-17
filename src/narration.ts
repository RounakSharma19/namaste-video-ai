export interface NarrationEstimate {
  wordCount: number;
  wordsPerMinute: number;
  estimatedDurationSeconds: number;
}

/** Estimate spoken duration; actual delivery varies with pauses and speaking style. */
export function estimateNarrationDuration(text: string, wordsPerMinute = 140): NarrationEstimate {
  if (!Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    throw new RangeError("wordsPerMinute must be a positive number");
  }
  const words = text.trim().match(/\S+/g) ?? [];
  return {
    wordCount: words.length,
    wordsPerMinute,
    estimatedDurationSeconds: Math.ceil((words.length / wordsPerMinute) * 60),
  };
}
