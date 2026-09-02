import type { GuessDist } from '../types.ts'

const EMPTY: GuessDist = [0, 0, 0, 0, 0, 0]

function statsUrl(themeId?: string): string {
  const base = (import.meta.env.VITE_HEARSAY_STATS_URL as string | undefined)?.replace(/\/$/, '')
  const path = base ? `${base}` : '/api/stats'
  if (!themeId) return path
  const join = path.includes('?') ? '&' : '?'
  return `${path}${join}theme=${encodeURIComponent(themeId)}`
}

function asDist(value: unknown): GuessDist {
  const next: GuessDist = [...EMPTY]
  if (!Array.isArray(value)) return next
  for (let i = 0; i < next.length; i += 1) {
    const n = Number(value[i])
    next[i] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  }
  return next
}

export async function fetchThemeDist(themeId: string): Promise<GuessDist> {
  const res = await fetch(statsUrl(themeId), { method: 'GET' })
  if (!res.ok) throw new Error(`stats ${res.status}`)
  const data = (await res.json()) as { dist?: unknown }
  return asDist(data.dist)
}

export async function recordThemeGuess(themeId: string, bucket: number): Promise<GuessDist> {
  const res = await fetch(statsUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ themeId, bucket }),
  })
  if (!res.ok) throw new Error(`stats ${res.status}`)
  const data = (await res.json()) as { dist?: unknown }
  return asDist(data.dist)
}

export function bumpDist(dist: GuessDist, bucket: number): GuessDist {
  const next: GuessDist = [...dist]
  const i = Math.min(5, Math.max(0, bucket))
  next[i] += 1
  return next
}
