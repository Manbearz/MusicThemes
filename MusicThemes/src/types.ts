export const CATEGORY_IDS = ['tv', 'anime', 'movie', 'game', 'jingle', 'music'] as const

export type CategoryId = (typeof CATEGORY_IDS)[number]

export type PlayMode = 'daily' | 'unlimited'

export type ExtraAnswer = {
  id: string
  category: CategoryId
  title: string
  themeName: string
  year: number
  aliases: string[]
}

export type Theme = ExtraAnswer & {
  youtubeId: string
  start: number
  /** Stored mix hint 0–100. Playback always uses full YouTube volume so 0.5s clips stay audible. */
  volume: number
}

export type CategoryMeta = {
  id: CategoryId
  label: string
  shortLabel: string
  blurb: string
  hint: string
}

export type GuessKind = 'wrong' | 'skip' | 'correct'

export type GuessEntry = {
  kind: GuessKind
  label: string
}

export type GameStats = {
  played: number
  wins: number
  streak: number
  bestStreak: number
}

/** Wins on guess 1–5, then misses. */
export type GuessDist = [number, number, number, number, number, number]

export type DailyRun = {
  date: string
  themeId: string
  guesses: GuessEntry[]
  finished: boolean
}
