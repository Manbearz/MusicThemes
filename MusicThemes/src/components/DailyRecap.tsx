import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { CATEGORIES, playbackVolume } from '../data/categories.ts'
import { fetchThemeDist } from '../lib/community.ts'
import { dailyBoardShareText, type DailyBoardRow } from '../lib/daily-board.ts'
import { formatCountdown, formatEasternDate, nextEasternMidnight } from '../lib/daily.ts'
import { shareOrCopy } from '../lib/share.ts'
import type { CategoryId, GuessDist, Theme } from '../types.ts'
import { GuessBars } from './GuessBars.tsx'
import { ResultTrack } from './ResultTrack.tsx'

const TONES: Record<CategoryId, string> = {
  tv: '#5aa7ff',
  anime: '#ff5b9a',
  movie: '#f0c14a',
  game: '#3ee6a0',
  jingle: '#ff8a4c',
  music: '#c084fc',
}

const EMPTY: GuessDist = [0, 0, 0, 0, 0, 0]

type DailyRecapProps = {
  rows: DailyBoardRow[]
  date: string
  onHome: () => void
  playTheme?: Theme
}

export function DailyRecap({ rows, date, onHome, playTheme }: DailyRecapProps) {
  const [dists, setDists] = useState<Partial<Record<CategoryId, GuessDist>>>({})
  const [shareStatus, setShareStatus] = useState<'idle' | 'shared' | 'copied'>('idle')
  const [untilReset, setUntilReset] = useState(() =>
    formatCountdown(nextEasternMidnight().getTime() - Date.now()),
  )

  useEffect(() => {
    const tick = () => setUntilReset(formatCountdown(nextEasternMidnight().getTime() - Date.now()))
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])

  const rowsRef = useRef(rows)
  rowsRef.current = rows
  const boardKey = rows
    .map((row) => `${row.category}:${row.theme.id}:${row.run.guesses.length}:${row.won ? 1 : 0}`)
    .join('|')

  useEffect(() => {
    let cancelled = false
    void Promise.all(
      rowsRef.current.map(async (row) => {
        try {
          const dist = await fetchThemeDist(row.theme.id)
          return [row.category, dist] as const
        } catch {
          return [row.category, EMPTY] as const
        }
      }),
    ).then((entries) => {
      if (cancelled) return
      setDists(Object.fromEntries(entries))
    })
    return () => {
      cancelled = true
    }
  }, [boardKey])

  const heard = rows.filter((row) => row.won).length
  const tone = heard === rows.length ? '#3ee6a0' : heard === 0 ? '#ff5b9a' : '#f0c14a'
  const highlight = (strong = false) =>
    ({
      background: tone,
      boxShadow: strong
        ? `0 0 0 1px ${tone}, 0 10px 28px -8px ${tone}`
        : `0 0 0 1px ${tone}, 0 8px 20px -10px ${tone}`,
    }) as CSSProperties
  const actionClass =
    'rounded-xl px-4 py-3 text-sm font-semibold text-ink transition duration-150 hover:brightness-125 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 active:translate-y-0 active:brightness-95'

  async function share() {
    try {
      const result = await shareOrCopy(dailyBoardShareText(rows, date))
      setShareStatus(result)
    } catch {
      /* cancelled */
    }
  }

  return (
    <div
      className="result-veil fixed inset-0 z-50 grid place-items-center px-4 py-6 backdrop-blur-md"
      style={{
        background: `radial-gradient(900px 520px at 50% 30%, ${tone}33, rgba(8, 8, 13, 0.94) 62%)`,
      }}
    >
      <div
        className="result-pop relative max-h-[min(90svh,52rem)] w-full max-w-md overflow-y-auto rounded-2xl border bg-panel p-6"
        style={{
          borderColor: tone,
          boxShadow: `0 0 0 1px ${tone}, 0 0 80px -12px ${tone}`,
        }}
      >
        <p className="text-[11px] tracking-[0.28em] text-muted uppercase">
          HearSay Daily · {formatEasternDate(date)}
        </p>
        <p className="result-stamp mt-1 font-display text-4xl font-extrabold tracking-tight" style={{ color: tone }}>
          {heard}/{rows.length} HEARD
        </p>
        <p className="mt-1 text-xs text-muted">Next puzzle at midnight ET · {untilReset}</p>

        {playTheme && (
          <ResultTrack
            youtubeId={playTheme.youtubeId}
            start={playTheme.start}
            title={playTheme.title}
            volume={playbackVolume(playTheme.category)}
          />
        )}

        <div className="mt-5 space-y-4">
          {rows.map((row) => {
            const catTone = TONES[row.category]
            const resultTone = row.won ? '#3ee6a0' : '#ff5b9a'
            return (
              <section
                key={row.category}
                className={`cat-${row.category} rounded-xl border border-line bg-ink/50 p-3`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-lg font-bold" style={{ color: catTone }}>
                    {CATEGORIES[row.category].label}
                  </h3>
                  <p className="text-xs font-semibold tracking-[0.16em] uppercase" style={{ color: resultTone }}>
                    {row.won ? `Heard it · turn ${row.solvedOn} · ${row.turnLabel}` : 'Didn’t get it'}
                  </p>
                </div>
                <p className="mt-1 font-display text-xl font-bold leading-tight">{row.theme.title}</p>
                <p className="text-xs text-muted">
                  {row.theme.themeName} · {row.theme.year}
                </p>
                <p className="mt-1 font-mono text-base tracking-[0.16em]">{row.squares}</p>
                <GuessBars
                  compact
                  dist={dists[row.category] ?? EMPTY}
                  solvedOn={row.solvedOn}
                  tone={resultTone}
                />
              </section>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => void share()}
          className={`mt-5 w-full ${actionClass}`}
          style={{ ...highlight(true), outlineColor: tone }}
        >
          {shareStatus === 'shared'
            ? 'Sent'
            : shareStatus === 'copied'
              ? 'Copied — spoiler-free'
              : 'Share results'}
        </button>
        {shareStatus === 'idle' && (
          <p className="mt-1.5 text-center text-[11px] text-muted">
            No titles, no songs — just today’s board
          </p>
        )}
        <button
          type="button"
          onClick={onHome}
          className={`mt-2 w-full ${actionClass}`}
          style={{ ...highlight(), outlineColor: tone }}
        >
          Categories
        </button>
      </div>
    </div>
  )
}
