import { CATEGORY_IDS, type CategoryId, type DailyRun, type GameStats, type GuessDist, type PlayMode } from '../types.ts'
import { easternDateKey } from './daily.ts'

const PREFIX = 'hearsay'
const LEGACY_PREFIX = 'themeless'
const DEVICE_KEY = `${PREFIX}:device`

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key) ?? localStorage.getItem(key.replace(PREFIX, LEGACY_PREFIX))
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function migrateInto(deviceId: string) {
  if (localStorage.getItem(`${PREFIX}:migrated:${deviceId}`)) return
  for (const category of CATEGORY_IDS) {
    for (const kind of ['seen', 'stats', 'guesses', 'daily'] as const) {
      const nextKey = `${PREFIX}:${deviceId}:${kind}:${category}`
      if (localStorage.getItem(nextKey)) continue
      const value =
        localStorage.getItem(`${PREFIX}:${kind}:${category}`) ??
        localStorage.getItem(`${LEGACY_PREFIX}:${kind}:${category}`)
      if (value) localStorage.setItem(nextKey, value)
    }
  }
  write(`${PREFIX}:migrated:${deviceId}`, true)
}

/** Stable id for this browser on this device. Phones and PCs never share it. */
export function deviceId(): string {
  const existing = localStorage.getItem(DEVICE_KEY) ?? localStorage.getItem(`${PREFIX}:player`)
  if (existing) {
    if (!localStorage.getItem(DEVICE_KEY)) localStorage.setItem(DEVICE_KEY, existing)
    migrateInto(existing)
    return existing
  }
  const id = newId()
  localStorage.setItem(DEVICE_KEY, id)
  migrateInto(id)
  return id
}

function scoped(suffix: string): string {
  return `${PREFIX}:${deviceId()}:${suffix}`
}

export function getSeen(category: CategoryId): string[] {
  return read<string[]>(scoped(`seen:${category}`), [])
}

export function markSeen(category: CategoryId, id: string) {
  const next = new Set(getSeen(category))
  next.add(id)
  write(scoped(`seen:${category}`), [...next])
}

export function getStats(category: CategoryId): GameStats {
  return read<GameStats>(scoped(`stats:${category}`), {
    played: 0,
    wins: 0,
    streak: 0,
    bestStreak: 0,
  })
}

function emptyDist(): GuessDist {
  return [0, 0, 0, 0, 0, 0]
}

export function getGuessDist(category: CategoryId): GuessDist {
  const raw = read<number[]>(scoped(`guesses:${category}`), emptyDist())
  const next = emptyDist()
  for (let i = 0; i < next.length; i += 1) next[i] = raw[i] ?? 0
  return next
}

export function recordResult(
  category: CategoryId,
  won: boolean,
  solvedOn: number,
): { stats: GameStats; dist: GuessDist } {
  const prev = getStats(category)
  const streak = won ? prev.streak + 1 : 0
  const stats: GameStats = {
    played: prev.played + 1,
    wins: prev.wins + (won ? 1 : 0),
    streak,
    bestStreak: Math.max(prev.bestStreak, streak),
  }
  write(scoped(`stats:${category}`), stats)

  const dist = getGuessDist(category)
  const bucket = won ? Math.min(4, Math.max(0, solvedOn - 1)) : 5
  dist[bucket] += 1
  write(scoped(`guesses:${category}`), dist)

  return { stats, dist }
}

export function hasSeenHelp(): boolean {
  return read(`${PREFIX}:help`, false)
}

export function markHelpSeen() {
  write(`${PREFIX}:help`, true)
}

export function getPlayMode(): PlayMode {
  return read<string>(`${PREFIX}:mode`, 'daily') === 'unlimited' ? 'unlimited' : 'daily'
}

export function setPlayMode(mode: PlayMode) {
  write(`${PREFIX}:mode`, mode)
}

export function getDailyRun(category: CategoryId, date = easternDateKey()): DailyRun | null {
  const run = read<DailyRun | null>(scoped(`daily:${category}`), null)
  if (!run || run.date !== date || !Array.isArray(run.guesses)) return null
  return run
}

export function saveDailyRun(category: CategoryId, run: DailyRun) {
  write(scoped(`daily:${category}`), run)
}
