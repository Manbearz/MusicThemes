import { playableThemesFor } from '../data/catalog.ts'
import type { CategoryId, Theme } from '../types.ts'

export const EASTERN_TZ = 'America/New_York'

export function easternDateKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: EASTERN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function formatEasternDate(dateKey = easternDateKey()): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day, 12)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

function hashKey(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function dailyTheme(category: CategoryId, dateKey = easternDateKey()): Theme {
  const pool = playableThemesFor(category)
  return pool[hashKey(`${dateKey}:${category}`) % pool.length]
}

export function themeById(category: CategoryId, id: string): Theme | undefined {
  return playableThemesFor(category).find((theme) => theme.id === id)
}

function easternHour(at: Date): number {
  return Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: EASTERN_TZ,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(at),
  )
}

export function nextEasternMidnight(now = new Date()): Date {
  const [year, month, day] = easternDateKey(now).split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1, day + 1))
  const nextKey = next.toISOString().slice(0, 10)
  for (const offset of ['-04:00', '-05:00'] as const) {
    const candidate = new Date(`${nextKey}T00:00:00${offset}`)
    if (easternDateKey(candidate) === nextKey && easternHour(candidate) === 0) {
      return candidate
    }
  }
  return new Date(`${nextKey}T00:00:00-05:00`)
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (hours <= 0 && minutes <= 0) return 'soon'
  if (hours <= 0) return `${minutes}m`
  return `${hours}h ${minutes}m`
}
