import { useEffect, useRef } from 'react'
import { CLIP_TIERS } from '../lib/clips.ts'

type HowToPlayProps = {
  onClose: () => void
}

export function HowToPlay({ onClose }: HowToPlayProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-ink/80 px-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="help-title"
        className="rise max-h-[90svh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-panel p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.28em] text-muted uppercase">How to play</p>
            <h2 id="help-title" className="mt-1 font-display text-2xl font-bold">Hear a sliver. Name the world.</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-full border border-line px-3 py-1 text-sm text-muted hover:text-cream"
          >
            Close
          </button>
        </div>

        <ol className="space-y-3 text-sm leading-relaxed text-cream/90">
          <li>
            <span className="font-semibold text-movie">1.</span> Pick a category — TV Shows, Anime,
            Movies, Video Games, Jingles, or Music.
          </li>
          <li>
            <span className="font-semibold text-movie">2.</span> Hit play. You only get a short
            piece of the theme at first.
          </li>
          <li>
            <span className="font-semibold text-movie">3.</span> Type the specific title — Halo:
            Combat Evolved, not just Halo. Jingles want the brand. Music wants the song — type
            an artist to see every track of theirs. The list will suggest answers as you go.
          </li>
          <li>
            <span className="font-semibold text-movie">4.</span> A miss or a skip plays more from
            the start: 0.5s, then 2s, 5s, 10s, 15s. Five tries. After that, the answer is
            revealed.
          </li>
        </ol>

        <div className="mt-5 flex flex-wrap gap-2">
          {CLIP_TIERS.map((seconds) => (
            <span
              key={seconds}
              className="rounded-full border border-line bg-ink px-2.5 py-1 font-mono text-xs text-cream"
            >
              {seconds}s
            </span>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          Daily is one puzzle per category, with a new track at midnight ET. This computer or
          phone remembers your guesses if you close the tab. A different device is its own game.
          Unlimited randomizes so you can play as much as you want. The answer is the specific
          title of that show, film, game, brand, or song.
        </p>
      </div>
    </div>
  )
}
