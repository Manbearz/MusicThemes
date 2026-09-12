import { useEffect, useRef } from 'react'
import { EMBED_MEDIA_ALLOW, commandYouTube, youtubeResultEmbedUrl } from '../lib/youtube.ts'

type ResultTrackProps = {
  youtubeId: string
  start: number
  title: string
  volume?: number
}

export function ResultTrack({ youtubeId, start, title, volume = 100 }: ResultTrackProps) {
  const frameRef = useRef<HTMLIFrameElement | null>(null)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const kick = () => {
      try {
        frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), '*')
      } catch {
        /* iframe not ready */
      }
      commandYouTube(frame, 'unMute')
      commandYouTube(frame, 'setVolume', [volume])
      commandYouTube(frame, 'playVideo')
    }
    const timer = window.setInterval(kick, 400)
    const stop = window.setTimeout(() => window.clearInterval(timer), 4000)
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(stop)
    }
  }, [youtubeId, start, volume])

  return (
    <div className="relative mt-4 overflow-hidden rounded-xl border border-line bg-ink">
      <iframe
        ref={frameRef}
        title={`${title} official track`}
        src={youtubeResultEmbedUrl(youtubeId, start)}
        className="aspect-video w-full"
        allow={EMBED_MEDIA_ALLOW}
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  )
}
