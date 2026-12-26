import { useEffect, useRef, useState } from 'react'
import { CLIP_TIERS, SEGMENT_WEIGHTS, formatDuration, unlockedAt } from '../lib/clips.ts'
import {
  canUseYouTubeEmbed,
  loadYouTubeAPI,
  probeSavedClip,
  savedClipUrl,
  youtubePlayerVars,
} from '../lib/youtube.ts'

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

type Status = 'loading' | 'ready' | 'failed'

export function ClipPlayer({
  videoId, start, volume, stage, finished, accentClass, replayShort = false, onError,
}: ClipPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YT.Player | null>(null)
  const errorRef = useRef(onError)
  const timerRef = useRef<number>(0)
  const replayRef = useRef<number>(0)
  const loadingTimerRef = useRef<number>(0)
  const requestedRef = useRef(false)
  const startedRef = useRef(0)
  const [status, setStatus] = useState<Status>('loading')
  const [engine, setEngine] = useState<'file' | 'youtube'>('file')
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [retry, setRetry] = useState(0)
  const limit = unlockedAt(stage, finished)
  const settings = useRef({ limit, volume, start, replayShort })
  useEffect(() => { errorRef.current = onError }, [onError])
  useEffect(() => { settings.current = { limit, volume, start, replayShort } }, [limit, volume, start, replayShort])

  function clearTimers() {
    window.clearTimeout(timerRef.current)
    window.clearTimeout(replayRef.current)
    window.clearInterval(startedRef.current)
    startedRef.current = 0
  }

  function stop() {
    requestedRef.current = false
    clearTimers()
    audioRef.current?.pause()
    playerRef.current?.pauseVideo()
    setPlaying(false)
  }

  function beginClock() {
    clearTimers()
    setPlaying(true)
    setElapsed(0)
    const began = performance.now()
    const duration = settings.current.limit
    timerRef.current = window.setTimeout(() => {
      stop()
      setElapsed(duration)
    }, duration * 1000)
    startedRef.current = window.setInterval(() => {
      setElapsed(Math.min(duration, (performance.now() - began) / 1000))
    }, 30)
  }

  useEffect(() => {
    let cancelled = false
    let player: YT.Player | null = null
    const audio = audioRef.current
    const host = hostRef.current
    if (!audio || !host) return
    setStatus('loading')
    setPlaying(false)
    setElapsed(0)
    requestedRef.current = false

    const fail = () => {
      if (cancelled) return
      window.clearTimeout(loadingTimerRef.current)
      requestedRef.current = false
      clearTimers()
      setPlaying(false)
      setStatus('failed')
      errorRef.current?.()
    }
    const onPlaying = () => {
      if (cancelled || !requestedRef.current) return
      window.clearTimeout(loadingTimerRef.current)
      if (!startedRef.current) beginClock()
    }
    const onEnded = () => {
      if (!requestedRef.current) return
      if (settings.current.replayShort) {
        replayRef.current = window.setTimeout(() => {
          if (!requestedRef.current) return
          if (player) {
            player.seekTo(settings.current.start, true)
            player.playVideo()
          } else {
            audio.currentTime = 0
            void audio.play().catch(fail)
          }
        }, 1500)
      } else {
        stop()
      }
    }
    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('ended', onEnded)

    let loadingYouTube = false
    const loadYouTube = () => {
      if (loadingYouTube || cancelled) return
      loadingYouTube = true
      setStatus('loading')
      if (!canUseYouTubeEmbed()) { fail(); return }
      setEngine('youtube')
      loadingTimerRef.current = window.setTimeout(fail, 20000)
      void loadYouTubeAPI().then(() => {
        if (cancelled || !window.YT?.Player) return
        const mount = document.createElement('div')
        host.appendChild(mount)
        player = new window.YT.Player(mount, {
          width: '100%',
          height: '270',
          videoId,
          playerVars: { ...youtubePlayerVars(), start: Math.max(0, Math.floor(start)), controls: 1 },
          events: {
            onReady: (event) => {
              if (cancelled) return
              playerRef.current = event.target
              event.target.getIframe().allow = 'autoplay; encrypted-media; fullscreen'
              event.target.setVolume(Math.max(0, Math.min(100, settings.current.volume)))
              window.clearTimeout(loadingTimerRef.current)
              setStatus('ready')
            },
            onStateChange: (event) => {
              if (cancelled) return
              if (event.data === 1) {
                if (!requestedRef.current) {
                  requestedRef.current = true
                  playerRef.current?.seekTo(settings.current.start, true)
                }
                onPlaying()
              }
              if (event.data === 2 && requestedRef.current) {
                requestedRef.current = false
                clearTimers()
                setPlaying(false)
              }
              if (event.data === 0) onEnded()
            },
            onError: fail,
          },
        })
      }).catch(fail)
    }

    const fileReady = () => {
      if (cancelled || !usingFile) return
      window.clearTimeout(loadingTimerRef.current)
      setStatus('ready')
    }
    let usingFile = false
    const fileError = () => {
      if (!usingFile || cancelled) return
      usingFile = false
      audio.removeAttribute('src')
      audio.load()
      loadYouTube()
    }
    audio.addEventListener('canplay', fileReady)
    audio.addEventListener('error', fileError)
    void probeSavedClip(videoId, start).then((saved) => {
      if (cancelled) return
      if (saved) {
        usingFile = true
        setEngine('file')
        audio.src = savedClipUrl(videoId, start)
        audio.preload = 'auto'
        loadingTimerRef.current = window.setTimeout(fileError, 8000)
        audio.load()
      } else {
        loadYouTube()
      }
    })

    return () => {
      cancelled = true
      requestedRef.current = false
      clearTimers()
      window.clearTimeout(loadingTimerRef.current)
      audio.removeEventListener('playing', onPlaying)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('canplay', fileReady)
      audio.removeEventListener('error', fileError)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      playerRef.current = null
      player?.destroy()
      host.replaceChildren()
    }
    // The player is prepared once for each clip and retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, start, retry])

  useEffect(() => {
    requestedRef.current = false
    window.clearTimeout(timerRef.current)
    window.clearTimeout(replayRef.current)
    window.clearInterval(startedRef.current)
    startedRef.current = 0
    audioRef.current?.pause()
    playerRef.current?.pauseVideo()
    setPlaying(false)
    setElapsed(0)
  }, [stage, finished])

  function togglePlay() {
    if (status === 'failed') {
      setRetry((value) => value + 1)
      return
    }
    if (status !== 'ready') return
    if (requestedRef.current) {
      stop()
      return
    }
    requestedRef.current = true
    setPlaying(true)
    if (engine === 'youtube') {
      const player = playerRef.current
      if (!player) {
        requestedRef.current = false
        setPlaying(false)
        setStatus('failed')
        errorRef.current?.()
        return
      }
      loadingTimerRef.current = window.setTimeout(() => {
        stop()
        setStatus('failed')
        errorRef.current?.()
      }, 12000)
      player.setVolume(Math.max(0, Math.min(100, volume)))
      player.unMute()
      player.seekTo(start, true)
      player.playVideo()
    } else {
      const audio = audioRef.current
      if (!audio) return
      audio.muted = false
      audio.volume = Math.max(0, Math.min(1, volume / 100))
      audio.currentTime = 0
      void audio.play().catch(() => {
        stop()
        setStatus('failed')
        errorRef.current?.()
      })
    }
  }

  const unlockedIndex = finished ? CLIP_TIERS.length - 1 : stage
  return (
    <div className={'cat-' + accentClass + ' flex flex-col items-center'}>
      <audio ref={audioRef} className="hidden" preload="auto" playsInline />
      <div className={engine === 'youtube' ? 'youtube-player' : 'hidden'}>
        <div ref={hostRef} />
      </div>
      <div className="relative grid h-28 w-28 place-items-center">
        <button type="button" onClick={togglePlay} disabled={status === 'loading'}
          className="relative grid h-28 w-28 place-items-center rounded-full border border-line bg-panel shadow-[0_0_60px_-20px_var(--cat)] transition enabled:hover:scale-[1.03] disabled:opacity-50"
          aria-label={status === 'failed' ? 'Retry clip' : playing ? 'Pause clip' : 'Play clip'}>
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
      <p role="status" className="mt-4 text-xs tracking-[0.22em] text-muted uppercase">
        {status === 'failed' ? 'Clip unavailable · tap to retry' : status === 'loading' ? 'Loading sound…' : formatDuration(limit) + ' unlocked'}
      </p>
      {engine === 'youtube' && status === 'ready' && (
        <p className="mt-2 max-w-sm text-center text-xs text-muted">
          You can also use the video player’s Play control.
        </p>
      )}
      {status === 'failed' && (
        <p className="mt-2 max-w-sm text-center text-xs text-muted">
          Playback may be blocked by the embed.{' '}
          <a href={window.location.href} target="_blank" rel="noreferrer" className="text-cream underline">Open game in a new tab</a>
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
