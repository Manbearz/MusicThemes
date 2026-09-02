import { useEffect, useState, type CSSProperties } from 'react'
import { artworkFor, youtubeArtworkFallback } from '../lib/artwork.ts'
import { MAX_GUESSES } from '../lib/clips.ts'
import { easternDateKey, formatCountdown, nextEasternMidnight } from '../lib/daily.ts'
import { dailyShareText, shareOrCopy } from '../lib/share.ts'
import type { CategoryMeta, GameStats, GuessDist, GuessEntry, Theme } from '../types.ts'
import { GuessBars } from './GuessBars.tsx'

type ResultOverlayProps = {
  theme: Theme
  won: boolean
  guesses: GuessEntry[]
  category: CategoryMeta
  stats: GameStats
  dist: GuessDist
  solvedOn: number
  daily?: boolean
  onAgain: () => void
  onHome: () => void
}

function unlimitedShareText(
  category: CategoryMeta,
  won: boolean,
  guesses: GuessEntry[],
): string {
  const score = won ? `${guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`
  const row = guesses
    .map((guess) => (guess.kind === 'correct' ? '🟩' : guess.kind === 'skip' ? '⬛' : '🟥'))
    .join('')
  return `HearSay · ${category.label}\n${score}\n${row}`
}

export function ResultOverlay({
  theme,
  won,
  guesses,
  category,
  stats,
  dist,
  solvedOn,
  daily = false,
  onAgain,
  onHome,
}: ResultOverlayProps) {
  const [showVideo, setShowVideo] = useState(true)
  const [art, setArt] = useState<string | null>(null)
  const [shareStatus, setShareStatus] = useState<'idle' | 'shared' | 'copied'>('idle')
  const [untilReset, setUntilReset] = useState(() =>
    formatCountdown(nextEasternMidnight().getTime() - Date.now()),
  )

  useEffect(() => {
    if (!daily) return
    const tick = () => setUntilReset(formatCountdown(nextEasternMidnight().getTime() - Date.now()))
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [daily])

  useEffect(() => {
    let cancelled = false
    setArt(null)
    void artworkFor(theme).then((url) => {
      if (!cancelled) setArt(url)
    })
    return () => {
      cancelled = true
    }
  }, [theme])

  async function share() {
    const text = daily
      ? dailyShareText(category, won, guesses, easternDateKey())
      : unlimitedShareText(category, won, guesses)
    try {
      const result = await shareOrCopy(text)
      setShareStatus(result)
    } catch {
      /* user cancelled the share sheet */
    }
  }

  const tone = won ? '#3ee6a0' : '#ff5b9a'
  const wash = won ? 'rgba(62, 230, 160, 0.28)' : 'rgba(255, 91, 154, 0.3)'
  const highlight = (strong = false) =>
    ({
      background: tone,
      boxShadow: strong
        ? `0 0 0 1px ${tone}, 0 10px 28px -8px ${tone}`
        : `0 0 0 1px ${tone}, 0 8px 20px -10px ${tone}`,
    }) as CSSProperties
  const actionClass =
    'rounded-xl px-4 py-3 text-sm font-semibold text-ink transition duration-150 hover:brightness-125 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 active:translate-y-0 active:brightness-95'

  return (
    <div
      className="result-veil fixed inset-0 z-40 grid place-items-center px-4 backdrop-blur-md"
      style={{
        background: `radial-gradient(900px 520px at 50% 40%, ${wash}, rgba(8, 8, 13, 0.94) 62%)`,
      }}
    >
      <div
        className="result-burst pointer-events-none absolute h-72 w-72 rounded-full"
        style={{
          background: `radial-gradient(circle, ${tone} 0%, transparent 70%)`,
        }}
      />
      <div
        className={`${won ? 'result-pop' : 'result-pop-lose'} relative w-full max-w-md rounded-2xl border bg-panel p-6`}
        style={{
          borderColor: tone,
          boxShadow: `0 0 0 1px ${tone}, 0 0 80px -12px ${tone}`,
        } as CSSProperties}
      >
        <p
          className="result-stamp font-display text-4xl font-extrabold tracking-tight sm:text-5xl"
          style={{ color: tone }}
        >
          {won ? 'HEARD IT' : 'MISSED IT'}
        </p>
        <p className="mt-2 text-xs tracking-[0.28em] text-muted uppercase">
          {won ? 'You named the world' : "That's the one"}
        </p>
        <h2 className="mt-3 font-display text-3xl font-bold">{theme.title}</h2>
        <p className="mt-1 text-sm text-muted">
          {theme.themeName} · {theme.year}
        </p>

        {showVideo && (
          <div className="relative mt-4 overflow-hidden rounded-xl border border-line bg-ink">
            <button
              type="button"
              onClick={() => setShowVideo(false)}
              className="absolute top-2 right-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-ink/80 text-cream hover:bg-ink"
              aria-label="Close video"
            >
              ✕
            </button>
            <a
              href={`https://www.youtube.com/watch?v=${theme.youtubeId}&t=${Math.floor(theme.start)}`}
              target="_blank"
              rel="noreferrer"
              className="relative block aspect-video w-full"
            >
              {art && (
                <img
                  src={art}
                  alt={theme.title}
                  className="absolute inset-0 h-full w-full object-cover object-[center_20%]"
                  onError={(event) => {
                    const fallback = youtubeArtworkFallback(theme.youtubeId)
                    if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/10" />
              <span className="absolute inset-x-0 bottom-0 px-3 pb-3 text-center text-sm text-cream underline-offset-4 hover:underline">
                Watch the official clip on YouTube
              </span>
            </a>
          </div>
        )}

        <GuessBars dist={dist} solvedOn={solvedOn} tone={tone} />

        <dl className="mt-5 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl border border-line px-2 py-3">
            <dt className="text-muted">Played</dt>
            <dd className="mt-1 font-display text-lg">{stats.played}</dd>
          </div>
          <div className="rounded-xl border border-line px-2 py-3">
            <dt className="text-muted">Wins</dt>
            <dd className="mt-1 font-display text-lg">{stats.wins}</dd>
          </div>
          <div className="rounded-xl border border-line px-2 py-3">
            <dt className="text-muted">Streak</dt>
            <dd className="mt-1 font-display text-lg">{stats.streak}</dd>
          </div>
        </dl>

        <div className="mt-5 grid grid-cols-2 gap-2">
          {daily ? (
            <div className="rounded-xl border border-line px-4 py-3 text-center text-sm text-muted">
              Next at midnight ET
              <span className="mt-0.5 block font-mono text-xs text-cream/70">{untilReset}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAgain}
              className={actionClass}
              style={{ ...highlight(true), outlineColor: tone }}
            >
              Play another
            </button>
          )}
          <button
            type="button"
            onClick={onHome}
            className={actionClass}
            style={{ ...highlight(), outlineColor: tone }}
          >
            Categories
          </button>
        </div>
        {daily && (
          <p className="mt-4 text-center font-mono text-lg tracking-[0.18em]" aria-hidden>
            {guesses
              .map((guess) => (guess.kind === 'correct' ? '🟩' : guess.kind === 'skip' ? '⬛' : '🟥'))
              .join('')}
          </p>
        )}
        <button
          type="button"
          onClick={() => void share()}
          className={`mt-2 w-full ${actionClass}`}
          style={{ ...highlight(true), outlineColor: tone }}
        >
          {shareStatus === 'shared'
            ? 'Sent'
            : shareStatus === 'copied'
              ? 'Copied — spoiler-free'
              : daily
                ? 'Share results'
                : 'Copy result'}
        </button>
        {daily && shareStatus === 'idle' && (
          <p className="mt-1.5 text-center text-[11px] text-muted">
            No title, no song — just your score
          </p>
        )}
      </div>
    </div>
  )
}
