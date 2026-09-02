import { CATEGORIES, CATEGORY_ORDER } from '../data/categories.ts'
import type { CategoryId, DailyRun, GuessEntry, Theme } from '../types.ts'
import { CLIP_TIERS, MAX_GUESSES } from './clips.ts'
import { dailyTheme, easternDateKey, formatEasternDate, themeById } from './daily.ts'
import { getDailyRun } from './storage.ts'

export type DailyBoardRow = {
  category: CategoryId
  label: string
  run: DailyRun
  theme: Theme
  won: boolean
  solvedOn: number
  turnLabel: string
  squares: string
}

function squaresOf(guesses: GuessEntry[]): string {
  return guesses
    .map((guess) => (guess.kind === 'correct' ? '🟩' : guess.kind === 'skip' ? '⬛' : '🟥'))
    .join('')
}

function rowFromRun(category: CategoryId, run: DailyRun, date: string): DailyBoardRow {
  const theme = themeById(category, run.themeId) ?? dailyTheme(category, date)
  const won = run.guesses.some((guess) => guess.kind === 'correct')
  const solvedOn = won ? run.guesses.length : 0
  return {
    category,
    label: CATEGORIES[category].label,
    run,
    theme,
    won,
    solvedOn,
    turnLabel: won ? `${CLIP_TIERS[solvedOn - 1]}s` : 'X',
    squares: squaresOf(run.guesses),
  }
}

export function getDailyBoard(
  date = easternDateKey(),
  override?: { category: CategoryId; run: DailyRun },
): DailyBoardRow[] | null {
  const rows: DailyBoardRow[] = []
  for (const category of CATEGORY_ORDER) {
    const run =
      override?.category === category ? override.run : getDailyRun(category, date)
    if (!run?.finished) return null
    rows.push(rowFromRun(category, run, date))
  }
  return rows
}

export function dailyBoardShareText(rows: DailyBoardRow[], date = easternDateKey()): string {
  const heard = rows.filter((row) => row.won).length
  const lines = rows.map((row) => {
    const score = row.won ? `${row.run.guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`
    return `${row.label} ${score}\n${row.squares}`
  })
  return [`HearSay Daily · ${formatEasternDate(date)}\n${heard}/${rows.length}`, ...lines].join('\n\n')
}
