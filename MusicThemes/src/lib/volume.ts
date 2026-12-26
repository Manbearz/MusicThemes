import { useSyncExternalStore } from 'react'

const KEY = 'hearsay:volume'
const DEFAULT_VOLUME = 30
const listeners = new Set<() => void>()

function readVolume(): number {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return DEFAULT_VOLUME
    const value = Number(raw)
    return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : DEFAULT_VOLUME
  } catch {
    return DEFAULT_VOLUME
  }
}

let currentVolume = readVolume()

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) {
      currentVolume = readVolume()
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function setVolume(value: number) {
  currentVolume = Math.min(100, Math.max(0, Math.round(value)))
  try { localStorage.setItem(KEY, String(currentVolume)) } catch { /* Storage may be unavailable. */ }
  listeners.forEach((listener) => listener())
}

export function useVolume() {
  return useSyncExternalStore(subscribe, () => currentVolume, () => DEFAULT_VOLUME)
}

export function playbackGain(categoryVolume: number, masterVolume: number) {
  return Math.min(1, Math.max(0, categoryVolume / 100)) * (masterVolume / 100)
}
