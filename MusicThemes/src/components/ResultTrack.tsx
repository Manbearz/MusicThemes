import { useEffect, useRef } from 'react'
import { savedClipUrl } from '../lib/youtube.ts'

type ResultTrackProps = {
  youtubeId: string
  start: number
  title: string
  volume?: number
}

export function ResultTrack({ youtubeId, start, title, volume = 100 }: ResultTrackProps) {
  const ref = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    const audio = ref.current
    if (audio) audio.volume = Math.min(1, Math.max(0, volume / 100))
    return () => { audio?.pause() }
  }, [volume, youtubeId, start])

  return (
    <audio ref={ref} className="mt-4 w-full" controls preload="none"
      aria-label={'Play ' + title} src={savedClipUrl(youtubeId, start)} />
  )
}
