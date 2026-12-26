import { useEffect, useRef } from 'react'
import { savedClipUrl } from '../lib/youtube.ts'
import { playbackGain, useVolume } from '../lib/volume.ts'

type ResultTrackProps = {
  youtubeId: string
  start: number
  title: string
  volume?: number
}

export function ResultTrack({ youtubeId, start, title, volume = 100 }: ResultTrackProps) {
  const ref = useRef<HTMLAudioElement>(null)
  const masterVolume = useVolume()
  useEffect(() => {
    const audio = ref.current
    if (audio) audio.volume = playbackGain(volume, masterVolume)
    return () => { audio?.pause() }
  }, [volume, masterVolume, youtubeId, start])

  return (
    <audio ref={ref} className="mt-4 w-full" controls preload="none"
      aria-label={'Play ' + title} src={savedClipUrl(youtubeId, start)} />
  )
}
