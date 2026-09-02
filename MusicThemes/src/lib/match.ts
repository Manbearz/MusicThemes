import { themesFor } from '../data/catalog.ts'
import type { CategoryId, Theme } from '../types.ts'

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
  return normalize(answer.title) === normalize(guess.title)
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
    themesFor(category).find((theme) =>
      titleNames(theme).some((name) => normalize(name) === guess),
    ) ?? null
  )
}

export function suggestThemes(category: CategoryId, raw: string, limit = 8): Theme[] {
  const query = normalize(raw)
  if (query.length < 1) return []

  const seen = new Set<string>()
  return themesFor(category)
    .filter((theme) => namesFor(theme).some((name) => normalize(name).includes(query)))
    .filter((theme) => {
      const key = normalize(theme.title)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, limit)
}

export function pickTheme(category: CategoryId, excludeIds: string[]): Theme {
  const pool = themesFor(category)
  const fresh = pool.filter((theme) => !excludeIds.includes(theme.id))
  const source = fresh.length > 0 ? fresh : pool
  return source[Math.floor(Math.random() * source.length)]
}
