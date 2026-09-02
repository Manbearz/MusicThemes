export const CLIP_TIERS = [0.5, 2, 5, 10, 15] as const

export const MAX_GUESSES = CLIP_TIERS.length

export const SEGMENT_WEIGHTS = CLIP_TIERS.map((end, index) => {
  const prev = index === 0 ? 0 : CLIP_TIERS[index - 1]
  return end - prev
})

export function unlockedAt(stage: number, finished = false): number {
  const index = finished ? CLIP_TIERS.length - 1 : stage
  return CLIP_TIERS[Math.min(index, CLIP_TIERS.length - 1)]
}

export function formatDuration(seconds: number): string {
  return `${seconds}s`
}

/** 0–4 for a win on that guess, 5 for a miss. */
export function guessBucket(won: boolean, solvedOn: number): number {
  return won ? Math.min(4, Math.max(0, solvedOn - 1)) : 5
}
