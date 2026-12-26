import { useEffect, useRef, useState } from 'react'
import { CLIP_TIERS, SEGMENT_WEIGHTS, formatDuration, unlockedAt } from '../lib/clips.ts'
import { savedClipUrl } from '../lib/youtube.ts'
import { playbackGain, setVolume, useVolume } from '../lib/volume.ts'

type ClipPlayerProps = {
  videoId: string
  start: number
  volume: number
  stage: number
  finished: boolean
  accentClass: string
  replayShort?: boolean
  onError?: () => void
}

export function ClipPlayer({
  videoId, start, volume, stage, finished, accentClass, replayShort = false, onError,
}: ClipPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const timerRef = useRef(0)
  const replayRef = useRef(0)
  const frameRef = useRef(0)
  const activeRef = useRef(false)
  const errorRef = useRef(onError)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [retry, setRetry] = useState(0)
  const limit = unlockedAt(stage, finished)
  const masterVolume = useVolume()

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = playbackGain(volume, masterVolume)
  }, [volume, masterVolume])

  useEffect(() => { errorRef.current = onError }, [onError])

  function clearPlayback() {
    activeRef.current = false
    window.clearTimeout(timerRef.current)
    window.clearTimeout(replayRef.current)
    cancelAnimationFrame(frameRef.current)
    audioRef.current?.pause()
    setPlaying(false)
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    let cancelled = false
    setStatus('loading')
    setElapsed(0)
    const fail = () => {
      if (cancelled) return
      clearPlayback()
      setStatus('failed')
      errorRef.current?.()
    }
    const ready = () => {
      if (cancelled) return
      window.clearTimeout(loadTimer)
      setStatus('ready')
    }
    const loadTimer = window.setTimeout(fail, 15000)
    audio.addEventListener('canplay', ready)
    audio.addEventListener('error', fail)
    audio.preload = 'auto'
    audio.src = savedClipUrl(videoId, start)
    audio.load()
    return () => {
      cancelled = true
      window.clearTimeout(loadTimer)
      activeRef.current = false
      window.clearTimeout(timerRef.current)
      window.clearTimeout(replayRef.current)
      cancelAnimationFrame(frameRef.current)
      audio.removeEventListener('canplay', ready)
      audio.removeEventListener('error', fail)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
    // Each clip is loaded again only when its source or retry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, start, retry])

  useEffect(() => {
    activeRef.current = false
    window.clearTimeout(timerRef.current)
    window.clearTimeout(replayRef.current)
    cancelAnimationFrame(frameRef.current)
    audioRef.current?.pause()
    setPlaying(false)
    setElapsed(0)
  }, [stage, finished])

  function play() {
    if (status === 'failed') {
      setRetry((value) => value + 1)
      return
    }
    if (activeRef.current) {
      clearPlayback()
      return
    }
    const audio = audioRef.current
    if (!audio) return
    activeRef.current = true
    audio.muted = false
    audio.volume = playbackGain(volume, masterVolume)
    audio.currentTime = 0
    setElapsed(0)
    void audio.play().then(() => {
      if (!activeRef.current) { audio.pause(); return }
      setPlaying(true)
      const began = performance.now()
      const tick = () => {
        if (!activeRef.current) return
        const heard = Math.min(limit, (performance.now() - began) / 1000)
        setElapsed(heard)
        frameRef.current = requestAnimationFrame(tick)
      }
      frameRef.current = requestAnimationFrame(tick)
      timerRef.current = window.setTimeout(() => {
        clearPlayback()
        setElapsed(limit)
      }, limit * 1000)
    }).catch(() => {
      clearPlayback()
      setStatus('failed')
      errorRef.current?.()
    })
  }

  function onEnded() {
    if (!activeRef.current) return
    if (!replayShort) {
      clearPlayback()
      return
    }
    replayRef.current = window.setTimeout(() => {
      const audio = audioRef.current
      if (!audio || !activeRef.current) return
      audio.currentTime = 0
      void audio.play().catch(() => {
        clearPlayback()
        setStatus('failed')
        errorRef.current?.()
      })
    }, 1500)
  }

  const unlockedIndex = finished ? CLIP_TIERS.length - 1 : stage
  return (
    <div className={'cat-' + accentClass + ' flex flex-col items-center'}>
      <audio ref={audioRef} className="hidden" preload="auto" playsInline onEnded={onEnded} />
      <div className="relative grid h-28 w-28 place-items-center">
        <button type="button" onClick={play}
          className="relative grid h-28 w-28 place-items-center rounded-full border border-line bg-panel shadow-[0_0_60px_-20px_var(--cat)] transition enabled:hover:scale-[1.03] disabled:opacity-50"
          aria-label={status === 'failed' ? 'Retry audio' : playing ? 'Pause clip' : 'Play clip'}>
          <span className="absolute inset-2 rounded-full border"
            style={{ borderColor: 'color-mix(in oklab, var(--cat) 45%, transparent)' }} />
          {playing ? (
            <span className="flex h-10 items-end gap-1">
              {Array.from({ length: 5 }, (_, index) => (
                <span key={index} className="eq-bar w-1.5 rounded-full"
                  style={{ height: (18 + (index % 3) * 8) + 'px', background: 'var(--cat)', animationDelay: index * 90 + 'ms' }} />
              ))}
            </span>
          ) : (
            <span className="ml-1 h-0 w-0 border-y-[12px] border-y-transparent border-l-[20px]"
              style={{ borderLeftColor: 'var(--cat)' }} />
          )}
        </button>
      </div>
      <label className="mt-4 flex w-full max-w-52 items-center gap-3 text-xs text-muted">
        <span>Volume</span>
        <input type="range" min="0" max="100" step="1" value={masterVolume}
          onChange={(event) => setVolume(Number(event.target.value))}
          aria-label="Volume" aria-valuetext={masterVolume + ' percent'}
          className="min-w-0 flex-1 cursor-pointer accent-[var(--cat)]" />
        <span className="w-8 text-right font-mono">{masterVolume}%</span>
      </label>
      <p role="status" className="mt-4 text-xs tracking-[0.22em] text-muted uppercase">
        {status === 'failed' ? 'Audio unavailable · tap to retry' : status === 'loading' ? 'Loading sound…' : formatDuration(limit) + ' unlocked'}
      </p>
      {status === 'failed' && (
        <p className="mt-2 max-w-sm text-center text-xs text-muted">
          This sound could not be loaded. Please retry or return to categories.
        </p>
      )}
      <div className="mt-4 flex w-full max-w-xl gap-1">
        {CLIP_TIERS.map((segEnd, index) => {
          const segStart = index === 0 ? 0 : CLIP_TIERS[index - 1]
          const open = index <= unlockedIndex
          const fill = open ? Math.min(1, Math.max(0, (elapsed - segStart) / SEGMENT_WEIGHTS[index])) : 0
          return (
            <div key={segEnd} className="relative h-8 overflow-hidden rounded-md border border-line bg-ink"
              style={{ flex: SEGMENT_WEIGHTS[index] }}>
              {open && <div className="absolute inset-0" style={{ background: 'color-mix(in oklab, var(--cat) 18%, #101018)' }} />}
              {fill > 0 && <div className="absolute inset-y-0 left-0" style={{ width: fill * 100 + '%', background: 'color-mix(in oklab, var(--cat) 80%, white)' }} />}
              <span className="absolute inset-0 grid place-items-center font-mono text-[10px] text-cream/80">{formatDuration(segEnd)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
