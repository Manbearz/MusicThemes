import { MAX_GUESSES } from './clips.ts'
import { easternDateKey, formatEasternDate } from './daily.ts'
import type { CategoryMeta, GuessEntry } from '../types.ts'

/** Spoiler-free daily brag. No title, song, year, or typed guesses. */
export function dailyShareText(
  category: CategoryMeta,
  won: boolean,
  guesses: GuessEntry[],
  dateKey = easternDateKey(),
): string {
  const score = won ? `${guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`
  const squares = guesses
    .map((guess) => (guess.kind === 'correct' ? '🟩' : guess.kind === 'skip' ? '⬛' : '🟥'))
    .join('')
  return `HearSay Daily · ${formatEasternDate(dateKey)}\n${category.label} ${score}\n${squares}`
}

export async function shareOrCopy(text: string): Promise<'shared' | 'copied'> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error
    }
  }

  try {
    await navigator.clipboard.writeText(text)
  } catch {
    window.prompt('Copy your result', text)
  }
  return 'copied'
}
