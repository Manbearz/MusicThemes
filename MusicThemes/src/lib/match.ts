import { playableThemesFor, themesFor } from '../data/catalog.ts'
import { extraAnswersFor, extraAsTheme } from '../data/extra-answers.ts'
import type { CategoryId, Theme } from '../types.ts'

function guessPool(category: CategoryId): Theme[] {
  const playable = themesFor(category)
  const workKey = (theme: Pick<Theme, 'title' | 'themeName'>) =>
    category === 'music' ? `${normalize(theme.title)}:${normalize(theme.themeName)}` : normalize(theme.title)
  const seen = new Set(playable.map(workKey))
  const extras = extraAnswersFor(category)
    .filter((item) => !seen.has(workKey(item)))
    .map(extraAsTheme)
  return [...playable, ...extras]
}

export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function namesFor(theme: Theme): string[] {
  return [theme.title, theme.themeName, ...theme.aliases]
}

export function titleNames(theme: Theme): string[] {
  return [theme.title, ...theme.aliases]
}

export function isSameWork(answer: Theme, guess: Theme): boolean {
  return answer.id === guess.id
}

export function isCorrectGuess(theme: Theme, raw: string): boolean {
  const guess = normalize(raw)
  if (!guess) return false
  return titleNames(theme).some((name) => normalize(name) === guess)
}

export function findThemeGuess(category: CategoryId, raw: string): Theme | null {
  const guess = normalize(raw)
  if (!guess) return null
  return (
    guessPool(category).find((theme) =>
      titleNames(theme).some((name) => normalize(name) === guess),
    ) ?? null
  )
}

function uniqueTitles(themes: Theme[]): Theme[] {
  const seen = new Set<string>()
  return themes.filter((theme) => {
    const key = theme.id
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function byYearThenTitle(left: Theme, right: Theme): number {
  if (left.year !== right.year) return left.year - right.year
  return left.title.localeCompare(right.title)
}

export function suggestThemes(category: CategoryId, raw: string, limit = 8): Theme[] {
  const query = normalize(raw)
  if (query.length < 1) return []
  const pool = guessPool(category)

  if (category === 'music') {
    const artistHits = pool.filter((theme) => normalize(theme.themeName).includes(query))
    const exactArtists = new Set(
      artistHits
        .filter((theme) => normalize(theme.themeName) === query)
        .map((theme) => normalize(theme.themeName)),
    )
    if (exactArtists.size > 0) {
      return uniqueTitles(
        pool.filter((theme) => exactArtists.has(normalize(theme.themeName))),
      ).sort(byYearThenTitle)
    }

    const titleHits = pool.filter((theme) =>
      [theme.title, ...theme.aliases].some((name) => normalize(name).includes(query)),
    )
    const artistNames = new Set(artistHits.map((theme) => normalize(theme.themeName)))
    if (query.length >= 3 && artistNames.size === 1 && titleHits.length === 0) {
      return uniqueTitles(artistHits).sort(byYearThenTitle)
    }

    return uniqueTitles([
      ...titleHits.sort((left, right) => {
        const leftStart = normalize(left.title).startsWith(query) ? 0 : 1
        const rightStart = normalize(right.title).startsWith(query) ? 0 : 1
        return leftStart - rightStart || byYearThenTitle(left, right)
      }),
      ...artistHits.sort(byYearThenTitle),
    ]).slice(0, Math.max(limit, 16))
  }

  return uniqueTitles(
    pool.filter((theme) => namesFor(theme).some((name) => normalize(name).includes(query))),
  ).slice(0, limit)
}

export function pickTheme(category: CategoryId, excludeIds: string[]): Theme {
  const pool = playableThemesFor(category)
  const fresh = pool.filter((theme) => !excludeIds.includes(theme.id))
  const source = fresh.length > 0 ? fresh : pool
  return source[Math.floor(Math.random() * source.length)]
}
