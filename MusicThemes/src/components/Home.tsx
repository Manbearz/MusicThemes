import { useEffect, useState } from 'react'
import { CATEGORIES, CATEGORY_ORDER } from '../data/categories.ts'
import { themesFor } from '../data/catalog.ts'
import { CLIP_TIERS } from '../lib/clips.ts'
import { dailyTheme, easternDateKey, formatCountdown, nextEasternMidnight, themeById } from '../lib/daily.ts'
import { getDailyBoard } from '../lib/daily-board.ts'
import { getDailyRun } from '../lib/storage.ts'
import { probeSavedClip } from '../lib/youtube.ts'
import type { CategoryId, PlayMode } from '../types.ts'
import { DailyRecap } from './DailyRecap.tsx'
import { ModeSwitch } from './ModeSwitch.tsx'

type HomeProps = {
  mode: PlayMode
  onModeChange: (mode: PlayMode) => void
  onSelect: (category: CategoryId) => void
  onHelp: () => void
}

const ICONS: Record<CategoryId, string> = {
  tv: 'TV',
  anime: 'AN',
  movie: 'MV',
  game: 'VG',
  jingle: 'JG',
  music: 'MU',
}

export function Home({ mode, onModeChange, onSelect, onHelp }: HomeProps) {
  const [now, setNow] = useState(() => Date.now())
  const [showRecap, setShowRecap] = useState(false)

  const dateKey = easternDateKey(new Date(now))
  const untilReset = formatCountdown(nextEasternMidnight(new Date(now)).getTime() - now)
  const dailyBoard = mode === 'daily' ? getDailyBoard(dateKey) : null

  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = window.setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  useEffect(() => {
    if (mode !== 'daily') return
    for (const id of CATEGORY_ORDER) {
      const run = getDailyRun(id, dateKey)
      const theme = (run && themeById(id, run.themeId)) ?? dailyTheme(id, dateKey)
      void probeSavedClip(theme.youtubeId, theme.start)
    }
  }, [mode, dateKey])

  return (
    <div className="relative mx-auto flex min-h-svh w-full max-w-5xl flex-col px-5 py-8 sm:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">Lunar Ent</p>
          <h1 className="mt-1 font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
            HearSay
          </h1>
          <p className="mt-3 max-w-md text-sm text-muted">
            Hear a sliver of a title, ending, or a song from inside the work — then name the
            specific show, film, or game.
          </p>
        </div>
        <div className="mt-1 flex shrink-0 flex-col items-end gap-2">
          <ModeSwitch mode={mode} onChange={onModeChange} />
          <button
            type="button"
            onClick={onHelp}
            className="rounded-full border border-line px-3 py-1.5 text-xs tracking-wide text-muted uppercase hover:border-cream/40 hover:text-cream"
          >
            How to play
          </button>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {CLIP_TIERS.map((seconds, index) => (
          <span
            key={seconds}
            className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-cream/80"
          >
            {index === 0 ? 'start' : 'then'} {seconds}s
          </span>
        ))}
        {mode === 'daily' && (
          <span className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted">
            New tracks at midnight ET
          </span>
        )}
      </div>

      {dailyBoard && (
        <button
          type="button"
          onClick={() => setShowRecap(true)}
          className="mt-6 w-full rounded-2xl border border-game/50 bg-panel px-5 py-4 text-left transition hover:-translate-y-0.5 hover:border-game"
        >
          <p className="text-[11px] tracking-[0.28em] text-muted uppercase">Daily complete</p>
          <p className="mt-1 font-display text-2xl font-bold text-game">
            {dailyBoard.filter((row) => row.won).length}/{dailyBoard.length} heard
          </p>
          <p className="mt-1 text-sm text-muted">See today’s board, graphs, and share →</p>
        </button>
      )}

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORY_ORDER.map((id, index) => {
          const meta = CATEGORIES[id]
          const count = themesFor(id).length
          const run = mode === 'daily' ? getDailyRun(id, dateKey) : null
          const status = run?.finished ? 'played' : run ? 'continue' : 'fresh'
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`cat-${id} rise group relative overflow-hidden rounded-2xl border border-line bg-panel p-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--cat)]`}
              style={{ animationDelay: `${index * 70}ms` }}
            >
              <div
                className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full opacity-20 blur-2xl"
                style={{ background: 'var(--cat)' }}
              />
              <div className="flex items-center justify-between">
                <span
                  className="font-display text-xs tracking-[0.24em]"
                  style={{ color: 'var(--cat)' }}
                >
                  {ICONS[id]}
                </span>
                <span className="text-[11px] text-muted">
                  {mode === 'daily'
                    ? status === 'played'
                      ? 'Played today'
                      : `Resets in ${untilReset}`
                    : `${count} themes`}
                </span>
              </div>
              <h2 className="mt-6 font-display text-3xl font-bold">{meta.label}</h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{meta.blurb}</p>
              <p className="mt-6 text-xs tracking-[0.2em] text-cream/70 uppercase group-hover:text-cream">
                {mode === 'daily'
                  ? status === 'played'
                    ? 'See result →'
                    : status === 'continue'
                      ? 'Continue →'
                      : "Play today's puzzle →"
                  : 'Play category →'}
              </p>
            </button>
          )
        })}
      </section>

      <footer className="mt-8 text-xs text-muted">
        {mode === 'daily'
          ? 'Same daily puzzle for everyone. This device keeps your guesses. Your phone is a separate game.'
          : 'Five tries. Skip if you want the next length. The earlier you hear it, the better the board looks.'}
      </footer>

      {showRecap && dailyBoard && (
        <DailyRecap rows={dailyBoard} date={dateKey} onHome={() => setShowRecap(false)} />
      )}
    </div>
  )
}