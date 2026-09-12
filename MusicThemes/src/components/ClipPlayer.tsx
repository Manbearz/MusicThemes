import { useEffect, useRef, useState } from 'react'
import { CLIP_TIERS, SEGMENT_WEIGHTS, formatDuration, unlockedAt } from '../lib/clips.ts'
import {
  EMBED_MEDIA_ALLOW,
  canUseYouTubeEmbed,
  localClipUrl,
  pageIsEmbedded,
  probeSavedClip,
  savedClipUrl,
  warmLocalClip,
  commandYouTube,
  watchYouTubePlaying,
  watchYouTubeState,
  youtubeEmbedUrl,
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

const SHORT_REPLAY_GAP = 1.5

type Engine = 'file' | 'youtube'

export function ClipPlayer({
  videoId,
  start,
  volume,
  stage,
  finished,
  accentClass,
  replayShort = false,
  onError,
}: ClipPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ytFrameRef = useRef<HTMLIFrameElement | null>(null)
  const ytWatchRef = useRef<(() => void) | null>(null)
  const ytVolumeRef = useRef(0)
  const rafRef = useRef(0)
  const stopTimerRef = useRef(0)
  const replayTimerRef = useRef(0)
  const audioEndedRef = useRef<(() => void) | null>(null)
  const playGenRef = useRef(0)
  const unlockedRef = useRef(0.5)
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError
  const [engine, setEngine] = useState<Engine>('file')
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [failed, setFailed] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  const embedded = pageIsEmbedded()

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
    audio.volume = Math.min(1, Math.max(0, volume / 100))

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

    const onReady = () => {
      if (cancelled) return
      window.clearTimeout(readyTimer)
      setReady(true)
    }
    const onAudioError = () => {
      if (cancelled) return
      failOrYouTube()
    }

    audio.addEventListener('canplay', onReady)
    audio.addEventListener('loadeddata', onReady)
    audio.addEventListener('error', onAudioError)

    void probeSavedClip(videoId, start).then((saved) => {
      if (cancelled) return
      if (saved) {
        audio.src = savedClipUrl(videoId, start)
        audio.load()
        readyTimer = window.setTimeout(failOrYouTube, 8000)
        return
      }
      warmLocalClip(videoId, start)
      if (canUseYouTubeEmbed()) {
        setEngine('youtube')
        return
      }
      audio.src = localClipUrl(videoId, start)
      audio.load()
      readyTimer = window.setTimeout(failOrYouTube, 8000)
    })
    return () => {
      cancelled = true
      window.clearTimeout(readyTimer)
      cancelAnimationFrame(rafRef.current)
      window.clearTimeout(stopTimerRef.current)
      window.clearTimeout(replayTimerRef.current)
      playGenRef.current += 1
      audio.removeEventListener('canplay', onReady)
      audio.removeEventListener('loadeddata', onReady)
      audio.removeEventListener('error', onAudioError)
      window.clearInterval(ytVolumeRef.current)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [engine, videoId, start, reloadToken])

  useEffect(() => {
    if (engine !== 'youtube') return
    setReady(true)
    setFailed(false)
    setPlaying(false)
    setElapsed(0)
    return () => {
      cancelAnimationFrame(rafRef.current)
      window.clearTimeout(stopTimerRef.current)
      window.clearTimeout(replayTimerRef.current)
      playGenRef.current += 1
      window.clearInterval(ytVolumeRef.current)
      ytWatchRef.current?.()
      ytWatchRef.current = null
      const frame = ytFrameRef.current
      if (frame) {
        delete frame.dataset.clip
        frame.src = 'about:blank'
      }
    }
  }, [engine, videoId, start, reloadToken])

  useEffect(() => {
    cancelAnimationFrame(rafRef.current)
    window.clearTimeout(stopTimerRef.current)
    window.clearTimeout(replayTimerRef.current)
    playGenRef.current += 1
    window.clearInterval(ytVolumeRef.current)
    ytWatchRef.current?.()
    ytWatchRef.current = null
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    const frame = ytFrameRef.current
    if (frame && engine === 'youtube') {
      commandYouTube(frame, 'pauseVideo')
      delete frame.dataset.clip
      frame.src = 'about:blank'
    }
    setPlaying(false)
    setElapsed(0)
  }, [stage, start, engine])

  useEffect(() => {
    if (!finished) return
    cancelAnimationFrame(rafRef.current)
    window.clearTimeout(stopTimerRef.current)
    window.clearTimeout(replayTimerRef.current)
    playGenRef.current += 1
    window.clearInterval(ytVolumeRef.current)
    ytWatchRef.current?.()
    ytWatchRef.current = null
    audioRef.current?.pause()
    const frame = ytFrameRef.current
    if (frame) {
      commandYouTube(frame, 'pauseVideo')
      delete frame.dataset.clip
      frame.src = 'about:blank'
    }
    setPlaying(false)
  }, [finished])

  function stopPlayback() {
    playGenRef.current += 1
    cancelAnimationFrame(rafRef.current)
    window.clearTimeout(stopTimerRef.current)
    window.clearTimeout(replayTimerRef.current)
    window.clearInterval(ytVolumeRef.current)
    ytWatchRef.current?.()
    ytWatchRef.current = null
    const audio = audioRef.current
    if (audio) {
      if (audioEndedRef.current) {
        audio.removeEventListener('ended', audioEndedRef.current)
        audioEndedRef.current = null
      }
      audio.loop = false
      audio.pause()
      audio.currentTime = 0
    }
    const frame = ytFrameRef.current
    if (frame && engine === 'youtube') {
      commandYouTube(frame, 'pauseVideo')
      commandYouTube(frame, 'seekTo', [start, true])
    }
    setPlaying(false)
  }

  function unlockAudioContext() {
    const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    void ctx.resume()
  }

  function playFromStart() {
    unlockAudioContext()
    const limit = unlockedRef.current
    const gen = playGenRef.current + 1
    playGenRef.current = gen
    cancelAnimationFrame(rafRef.current)
    window.clearTimeout(stopTimerRef.current)
    window.clearTimeout(replayTimerRef.current)
    setElapsed(0)
    setPlaying(true)

    let startedAt = 0

    const finish = () => {
      if (playGenRef.current !== gen) return
      stopPlayback()
      setElapsed(limit)
    }

    const remaining = () => (startedAt ? limit - (performance.now() - startedAt) / 1000 : limit)

    const scheduleReplay = (replay: () => void) => {
      if (!replayShort || playGenRef.current !== gen) return
      if (remaining() <= SHORT_REPLAY_GAP + 0.25) return
      window.clearTimeout(replayTimerRef.current)
      replayTimerRef.current = window.setTimeout(() => {
        if (playGenRef.current !== gen) return
        if (remaining() <= 0.2) return
        replay()
      }, Math.round(SHORT_REPLAY_GAP * 1000))
    }

    const armClock = () => {
      if (playGenRef.current !== gen) return
      if (startedAt) return
      startedAt = performance.now()
      window.clearTimeout(stopTimerRef.current)
      stopTimerRef.current = window.setTimeout(finish, Math.max(40, Math.round(limit * 1000)))
      const tick = () => {
        if (playGenRef.current !== gen) return
        const heard = (performance.now() - startedAt) / 1000
        setElapsed(Math.min(limit, Math.max(0, heard)))
        if (heard >= limit - 0.01) {
          finish()
          return
        }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    if (engine === 'youtube') {
      const frame = ytFrameRef.current
      if (!frame) return
      frame.allow = EMBED_MEDIA_ALLOW
      frame.setAttribute('allow', EMBED_MEDIA_ALLOW)
      const clipKey = `${videoId}:${start}`
      const alreadyLoaded = frame.dataset.clip === clipKey && frame.src.includes(videoId)
      const applyVolume = () => {
        commandYouTube(frame, 'unMute')
        commandYouTube(frame, 'setVolume', [volume])
      }
      window.clearInterval(ytVolumeRef.current)
      ytWatchRef.current?.()
      const stopPlaying = watchYouTubePlaying(
        frame,
        () => {
          applyVolume()
          armClock()
          window.clearInterval(ytVolumeRef.current)
          ytVolumeRef.current = window.setInterval(applyVolume, 200)
        },
        finish,
      )
      const stopEnded = replayShort
        ? watchYouTubeState(frame, (state) => {
            if (state !== 0) return
            scheduleReplay(() => {
              commandYouTube(frame, 'seekTo', [start, true])
              commandYouTube(frame, 'playVideo')
            })
          })
        : () => undefined
      ytWatchRef.current = () => {
        stopPlaying()
        stopEnded()
      }
      if (alreadyLoaded) {
        commandYouTube(frame, 'pauseVideo')
        commandYouTube(frame, 'mute')
        commandYouTube(frame, 'seekTo', [start, true])
        commandYouTube(frame, 'playVideo')
      } else {
        // Assign src in this click so the browser treats it as a user gesture.
        // Stay muted until YouTube reports playing so late "playing" messages
        // cannot leak extra audible time on a 0.5s replay.
        frame.src = youtubeEmbedUrl(videoId, start, true, { duration: limit, mute: true })
        frame.dataset.clip = clipKey
      }
      return
    }

    const audio = audioRef.current
    if (!audio?.src) return
    if (audioEndedRef.current) audio.removeEventListener('ended', audioEndedRef.current)
    const onEnded = () => {
      if (playGenRef.current !== gen) return
      scheduleReplay(() => {
        audio.currentTime = 0
        void audio.play()
      })
    }
    audioEndedRef.current = onEnded
    audio.addEventListener('ended', onEnded)
    audio.muted = false
    audio.volume = Math.min(1, Math.max(0, volume / 100))
    audio.loop = false

    const onPlaying = () => {
      if (playGenRef.current !== gen) return
      armClock()
    }
    audio.addEventListener('playing', onPlaying, { once: true })

    const startFile = () => {
      if (playGenRef.current !== gen) return
      void audio.play().catch(() => {
        if (playGenRef.current !== gen) return
        audio.removeEventListener('playing', onPlaying)
        setPlaying(false)
        setFailed(true)
        onErrorRef.current?.()
      })
    }

    if (audio.currentTime > 0.02) {
      const onSeeked = () => {
        audio.removeEventListener('seeked', onSeeked)
        startFile()
      }
      audio.addEventListener('seeked', onSeeked)
      audio.pause()
      audio.currentTime = 0
    } else {
      audio.currentTime = 0
      startFile()
    }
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
            <iframe
              ref={ytFrameRef}
              title="HearSay clip"
              width={280}
              height={160}
              allow={EMBED_MEDIA_ALLOW}
              referrerPolicy="strict-origin-when-cross-origin"
            />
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
      {embedded && (
        <p className="mt-2 max-w-sm text-center text-[11px] text-muted">
          Wix Editor mutes embeds.{' '}
          <a className="text-cream underline-offset-2 hover:underline" href={window.location.href} target="_blank" rel="noreferrer">
            Open with sound
          </a>
        </p>
      )}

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
