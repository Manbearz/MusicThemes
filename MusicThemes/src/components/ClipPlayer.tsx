import { useEffect, useRef, useState } from 'react'
import { CLIP_TIERS, SEGMENT_WEIGHTS, formatDuration, unlockedAt } from '../lib/clips.ts'
import {
  canUseYouTubeEmbed,
  clipSources,
  loadYouTubeAPI,
  youtubePlayerVars,
} from '../lib/youtube.ts'

type ClipPlayerProps = {
  videoId: string
  start: number
  volume: number
  stage: number
  finished: boolean
  accentClass: string
  onError?: () => void
}

type Engine = 'file' | 'youtube'

export function ClipPlayer({
  videoId,
  start,
  volume: _volume,
  stage,
  finished,
  accentClass,
  onError,
}: ClipPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ytMountRef = useRef<HTMLDivElement | null>(null)
  const ytPlayerRef = useRef<YT.Player | null>(null)
  const rafRef = useRef(0)
  const unlockedRef = useRef(0.5)
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError
  const [engine, setEngine] = useState<Engine>('file')
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [failed, setFailed] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  const unlocked = unlockedAt(stage, finished)
  unlockedRef.current = unlocked

  useEffect(() => {
    setEngine('file')
    setReady(false)
    setFailed(false)
    setPlaying(false)
    setElapsed(0)
  }, [videoId, start, reloadToken])

  useEffect(() => {
    if (engine !== 'file') return
    let cancelled = false
    let readyTimer = 0
    setReady(false)
    setFailed(false)
    setPlaying(false)
    setElapsed(0)

    const audio = audioRef.current
    if (!audio) return

    audio.preload = 'auto'
    audio.volume = 1

    const failOrYouTube = () => {
      if (cancelled) return
      window.clearTimeout(readyTimer)
      if (canUseYouTubeEmbed()) {
        setEngine('youtube')
        return
      }
      setFailed(true)
      onErrorRef.current?.()
    }

    const sources = clipSources(videoId, start)
    let sourceIndex = 0

    const onReady = () => {
      if (cancelled) return
      window.clearTimeout(readyTimer)
      setReady(true)
    }
    const onAudioError = () => {
      if (cancelled) return
      sourceIndex += 1
      if (sourceIndex < sources.length) {
        audio.src = sources[sourceIndex]
        audio.load()
        return
      }
      failOrYouTube()
    }

    audio.addEventListener('canplay', onReady)
    audio.addEventListener('loadeddata', onReady)
    audio.addEventListener('error', onAudioError)
    audio.src = sources[0]
    audio.load()

    readyTimer = window.setTimeout(failOrYouTube, 8000)
    return () => {
      cancelled = true
      window.clearTimeout(readyTimer)
      cancelAnimationFrame(rafRef.current)
      audio.removeEventListener('canplay', onReady)
      audio.removeEventListener('loadeddata', onReady)
      audio.removeEventListener('error', onAudioError)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [engine, videoId, start, reloadToken])

  useEffect(() => {
    if (engine !== 'youtube') return
    let cancelled = false
    let readyTimer = 0
    const mount = ytMountRef.current
    if (!mount) return

    setReady(false)
    setFailed(false)
    setPlaying(false)
    setElapsed(0)

    const fail = () => {
      if (cancelled) return
      window.clearTimeout(readyTimer)
      setFailed(true)
      onErrorRef.current?.()
    }

    void loadYouTubeAPI()
      .then(() => {
        if (cancelled || !window.YT) {
          fail()
          return
        }
        const player = new window.YT.Player(mount, {
          width: 280,
          height: 160,
          videoId,
          playerVars: {
            ...youtubePlayerVars(),
            start: Math.max(0, Math.floor(start)),
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return
              event.target.setVolume(100)
              event.target.unMute()
              window.clearTimeout(readyTimer)
              ytPlayerRef.current = event.target
              setReady(true)
            },
            onError: fail,
          },
        })
        ytPlayerRef.current = player
      })
      .catch(fail)

    readyTimer = window.setTimeout(fail, 20000)
    return () => {
      cancelled = true
      window.clearTimeout(readyTimer)
      cancelAnimationFrame(rafRef.current)
      try {
        ytPlayerRef.current?.destroy()
      } catch {
        /* player may already be gone */
      }
      ytPlayerRef.current = null
    }
  }, [engine, videoId, start, reloadToken])

  useEffect(() => {
    cancelAnimationFrame(rafRef.current)
    if (audioRef.current) audioRef.current.pause()
    if (audioRef.current) audioRef.current.currentTime = 0
    try {
      ytPlayerRef.current?.pauseVideo()
      ytPlayerRef.current?.seekTo(start, true)
    } catch {
      /* not ready */
    }
    setPlaying(false)
    setElapsed(0)
  }, [stage, start])

  useEffect(() => {
    if (!finished) return
    cancelAnimationFrame(rafRef.current)
    audioRef.current?.pause()
    try {
      ytPlayerRef.current?.pauseVideo()
    } catch {
      /* not ready */
    }
    setPlaying(false)
  }, [finished])

  function stopPlayback() {
    cancelAnimationFrame(rafRef.current)
    const audio = audioRef.current
    if (audio) {
      audio.loop = false
      audio.pause()
      audio.currentTime = 0
    }
    const player = ytPlayerRef.current
    if (player) {
      try {
        player.pauseVideo()
        player.seekTo(start, true)
      } catch {
        /* not ready */
      }
    }
    setPlaying(false)
  }

  function playFromStart() {
    const limit = unlockedRef.current
    cancelAnimationFrame(rafRef.current)
    setElapsed(0)
    setPlaying(true)

    if (engine === 'youtube') {
      const player = ytPlayerRef.current
      if (!player) return
      try {
        player.setVolume(100)
        player.unMute()
        player.seekTo(start, true)
        player.playVideo()
      } catch {
        setPlaying(false)
        setFailed(true)
        onErrorRef.current?.()
        return
      }
      const started = performance.now()
      const tick = () => {
        let heard = (performance.now() - started) / 1000
        try {
          const current = player.getCurrentTime()
          if (Number.isFinite(current) && current >= start) {
            heard = Math.max(heard, current - start)
          }
        } catch {
          /* keep timer */
        }
        setElapsed(Math.min(limit, Math.max(0, heard)))
        if (heard >= limit - 0.02) {
          stopPlayback()
          setElapsed(limit)
          return
        }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
      return
    }

    const audio = audioRef.current
    if (!audio?.src) return
    audio.muted = false
    audio.volume = 1
    audio.loop = true
    audio.currentTime = 0
    const started = performance.now()
    void audio.play().catch(() => {
      setPlaying(false)
      setFailed(true)
      onErrorRef.current?.()
    })

    const tick = () => {
      if (audio.error) {
        setPlaying(false)
        setFailed(true)
        onErrorRef.current?.()
        return
      }
      const heard = (performance.now() - started) / 1000
      setElapsed(Math.min(limit, Math.max(0, heard)))
      if (heard >= limit - 0.02) {
        stopPlayback()
        setElapsed(limit)
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  function togglePlay() {
    if (!ready || failed) return
    if (playing) {
      stopPlayback()
      return
    }
    playFromStart()
  }

  const unlockedIndex = finished ? CLIP_TIERS.length - 1 : stage
  const playhead = playing ? elapsed : 0

  return (
    <div className={`cat-${accentClass} flex flex-col items-center`}>
      <audio ref={audioRef} className="hidden" preload="auto" playsInline />
      {engine === 'youtube' && (
        <>
          <div className="clip-audio-host" aria-hidden>
            <div key={`${videoId}-${start}-${reloadToken}`} ref={ytMountRef} />
          </div>
          <div className="clip-audio-mask" aria-hidden />
        </>
      )}
      <div className="relative grid h-28 w-28 place-items-center">
        <button
          type="button"
          onClick={() => {
            if (failed) {
              setFailed(false)
              setReady(false)
              setReloadToken((value) => value + 1)
              return
            }
            togglePlay()
          }}
          disabled={!failed && !ready}
          className="relative grid h-28 w-28 place-items-center rounded-full border border-line bg-panel shadow-[0_0_60px_-20px_var(--cat)] transition enabled:hover:scale-[1.03] disabled:opacity-50"
          aria-label={failed ? 'Retry clip' : playing ? 'Pause clip' : 'Play clip'}
        >
          <span
            className="absolute inset-2 rounded-full border"
            style={{ borderColor: 'color-mix(in oklab, var(--cat) 45%, transparent)' }}
          />
          {playing ? (
            <span className="flex h-10 items-end gap-1">
              {Array.from({ length: 5 }, (_, index) => (
                <span
                  key={index}
                  className="eq-bar w-1.5 rounded-full"
                  style={{
                    height: `${18 + (index % 3) * 8}px`,
                    background: 'var(--cat)',
                    animationDelay: `${index * 90}ms`,
                  }}
                />
              ))}
            </span>
          ) : (
            <span
              className="ml-1 h-0 w-0 border-y-[12px] border-y-transparent border-l-[20px]"
              style={{ borderLeftColor: 'var(--cat)' }}
            />
          )}
        </button>
      </div>

      <p className="mt-4 text-xs tracking-[0.22em] text-muted uppercase">
        {failed
          ? 'This clip could not load'
          : ready
            ? `${formatDuration(unlocked)} unlocked`
            : 'Loading clip'}
      </p>

      <div className="mt-4 flex w-full max-w-xl gap-1">
        {CLIP_TIERS.map((segEnd, index) => {
          const increment = SEGMENT_WEIGHTS[index]
          const segStart = index === 0 ? 0 : CLIP_TIERS[index - 1]
          const open = index <= unlockedIndex
          const fill = !open
            ? 0
            : playhead >= segEnd
              ? 1
              : playhead <= segStart
                ? 0
                : (playhead - segStart) / increment
          return (
            <div
              key={segEnd}
              className="relative h-8 overflow-hidden rounded-md border border-line bg-ink"
              style={{ flex: SEGMENT_WEIGHTS[index] }}
            >
              {open && (
                <div
                  className="absolute inset-0"
                  style={{
                    background: 'color-mix(in oklab, var(--cat) 18%, #101018)',
                  }}
                />
              )}
              {fill > 0 && (
                <div
                  className="absolute inset-y-0 left-0"
                  style={{
                    width: `${fill * 100}%`,
                    background: 'color-mix(in oklab, var(--cat) 80%, white)',
                  }}
                />
              )}
              <span className="absolute inset-0 grid place-items-center font-mono text-[10px] text-cream/80">
                {formatDuration(segEnd)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
