import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, playbackVolume } from '../data/categories.ts'
import { CLIP_TIERS, MAX_GUESSES, guessBucket } from '../lib/clips.ts'
import { bumpDist, fetchThemeDist, recordThemeGuess } from '../lib/community.ts'
import { getDailyBoard } from '../lib/daily-board.ts'
import { dailyTheme, easternDateKey, themeById } from '../lib/daily.ts'
import { isSameWork, pickTheme } from '../lib/match.ts'
import { deviceId, getDailyRun, getSeen, getStats, markSeen, recordResult, saveDailyRun } from '../lib/storage.ts'
import type { CategoryId, GameStats, GuessDist, GuessEntry, PlayMode, Theme } from '../types.ts'
import { ClipPlayer } from './ClipPlayer.tsx'
import { GuessForm } from './GuessForm.tsx'
import { DailyRecap } from './DailyRecap.tsx'
import { ResultOverlay } from './ResultOverlay.tsx'

type GameProps = {
  category: CategoryId
  mode: PlayMode
  onHome: () => void
  onHelp: () => void
}

export function Game({ category, mode, onHome, onHelp }: GameProps) {
  const meta = CATEGORIES[category]
  const [round, setRound] = useState(0)
  const [theme, setTheme] = useState<Theme | null>(null)
  const [guesses, setGuesses] = useState<GuessEntry[]>([])
  const [invalid, setInvalid] = useState(false)
  const [stats, setStats] = useState<GameStats>(() => getStats(category))
  const [dist, setDist] = useState<GuessDist>([0, 0, 0, 0, 0, 0])
  const [recorded, setRecorded] = useState(false)
  const recordedRound = useRef<number | null>(null)
  const [clipFailed, setClipFailed] = useState(false)
  const [dailyDate, setDailyDate] = useState<string | null>(null)

  useEffect(() => {
    if (mode === 'daily') {
      const date = easternDateKey()
      const existing = getDailyRun(category, date)
      const validRun = existing && themeById(category, existing.themeId) ? existing : null
      const next = (validRun && themeById(category, validRun.themeId)) ?? dailyTheme(category, date)
      setDailyDate(date)
      setTheme(next)
      setGuesses(validRun?.guesses ?? [])
      setInvalid(false)
      setRecorded(Boolean(validRun?.finished))
      setClipFailed(false)
      setStats(getStats(category))
      setDist([0, 0, 0, 0, 0, 0])
      if (!validRun) {
        markSeen(category, next.id)
        saveDailyRun(category, { date, themeId: next.id, guesses: [], finished: false })
      } else if (validRun.finished) {
        void fetchThemeDist(next.id).then(setDist).catch(() => undefined)
      }
      return
    }

    const next = pickTheme(category, getSeen(category))
    setDailyDate(null)
    setTheme(next)
    markSeen(category, next.id)
    setGuesses([])
    setInvalid(false)
    setRecorded(false)
    setClipFailed(false)
    setStats(getStats(category))
    setDist([0, 0, 0, 0, 0, 0])
  }, [category, round, mode])

  const stage = Math.min(guesses.length, MAX_GUESSES - 1)
  const won = guesses.some((guess) => guess.kind === 'correct')
  const lost = !won && guesses.length >= MAX_GUESSES
  const finished = won || lost
  const dailyBoard =
    mode === 'daily' && finished && dailyDate
      ? getDailyBoard(dailyDate, {
          category,
          run: {
            date: dailyDate,
            themeId: theme?.id ?? '',
            guesses,
            finished: true,
          },
        })
      : null

  useEffect(() => {
    if (mode !== 'daily' || !theme || !dailyDate) return
    saveDailyRun(category, {
      date: dailyDate,
      themeId: theme.id,
      guesses,
      finished,
    })
  }, [mode, category, theme, guesses, finished, dailyDate])

  useEffect(() => {
    if (!finished || recorded || !theme) return
    const voteKey = `hearsay:vote:${deviceId()}:${theme.id}:${dailyDate ?? easternDateKey()}`
    if (recordedRound.current === round || (mode === 'daily' && localStorage.getItem(voteKey))) {
      setRecorded(true)
      return
    }
    recordedRound.current = round
    if (mode === 'daily') localStorage.setItem(voteKey, '1')

    const next = recordResult(category, won, guesses.length)
    setStats(next.stats)
    setRecorded(true)

    const bucket = guessBucket(won, guesses.length)
    void recordThemeGuess(theme.id, bucket)
      .then(setDist)
      .catch(() => setDist(bumpDist([0, 0, 0, 0, 0, 0], bucket)))
  }, [category, finished, recorded, won, guesses.length, theme, round, mode, dailyDate])

  function pushGuess(entry: GuessEntry) {
    if (finished) return
    const next = [...guesses, entry]
    const nextFinished =
      entry.kind === 'correct' || next.length >= MAX_GUESSES
    setGuesses(next)
    setInvalid(false)
    if (mode === 'daily' && theme && dailyDate) {
      saveDailyRun(category, {
        date: dailyDate,
        themeId: theme.id,
        guesses: next,
        finished: nextFinished,
      })
    }
  }

  if (!theme) {
    return (
      <div className="grid min-h-svh place-items-center text-muted">Dealing a theme…</div>
    )
  }

  return (
    <div className={`cat-${category} relative z-10 mx-auto flex min-h-svh w-full max-w-xl flex-col px-5 py-6`}>
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onHome}
          className="text-sm text-muted hover:text-cream"
        >
          ← Categories
        </button>
        <div className="text-center">
          <p className="font-display text-xs tracking-[0.16em] uppercase sm:tracking-[0.28em]" style={{ color: 'var(--cat)' }}>
            {meta.label}
          </p>
          <p className="text-[11px] text-muted">
            {mode === 'daily' ? `Daily · ${meta.hint}` : meta.hint}
          </p>
        </div>
        <button
          type="button"
          onClick={onHelp}
          className="text-sm text-muted hover:text-cream"
        >
          Help
        </button>
      </header>

      <div className="mt-10">
        <ClipPlayer
          videoId={theme.youtubeId}
          start={theme.start}
          volume={playbackVolume(category)}
          stage={stage}
          finished={finished}
          accentClass={category}
          replayShort={category === 'jingle'}
          onError={() => setClipFailed(true)}
        />
        {clipFailed && mode === 'unlimited' && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setRound((value) => value + 1)}
              className="rounded-full border border-line px-4 py-2 text-xs text-muted hover:text-cream"
            >
              Clip failed — deal another
            </button>
          </div>
        )}
        {clipFailed && mode === 'daily' && (
          <p className="mt-4 text-center text-xs text-muted">This clip could not load. Try again later.</p>
        )}
      </div>

      <div className="mt-8">
        <GuessForm
          category={category}
          disabled={finished}
          invalid={invalid}
          onGuess={(picked) => {
            if (isSameWork(theme, picked)) {
              pushGuess({ kind: 'correct', label: picked.title })
              return
            }
            pushGuess({ kind: 'wrong', label: picked.title })
          }}
          onUnknown={() => setInvalid(true)}
          onSkip={() => pushGuess({ kind: 'skip', label: 'Skipped' })}
        />
      </div>

      <ol className="mt-4 space-y-2">
        {Array.from({ length: MAX_GUESSES }, (_, index) => {
          const guess = guesses[index]
          return (
            <li
              key={index}
              className={`flex h-11 items-center rounded-xl border px-3 text-sm ${
                guess?.kind === 'wrong'
                  ? 'border-red-200/50 bg-[#c47878] text-ink'
                  : guess?.kind === 'skip'
                    ? 'border-zinc-200/40 bg-[#b4b1b8] text-ink'
                    : 'border-line bg-panel'
              }`}
            >
              {guess ? (
                <span
                  className={
                    guess.kind === 'correct'
                      ? 'text-game'
                      : guess.kind === 'skip' || guess.kind === 'wrong'
                        ? 'text-ink'
                        : 'text-cream'
                  }
                >
                  {guess.kind === 'skip' ? 'Skipped' : guess.label}
                </span>
              ) : (
                <span className="text-muted/40">{CLIP_TIERS[index]}s</span>
              )}
            </li>
          )
        })}
      </ol>

      {finished && dailyBoard && dailyDate && (
        <DailyRecap rows={dailyBoard} date={dailyDate} onHome={onHome} playTheme={theme} />
      )}
      {finished && !dailyBoard && (
        <ResultOverlay
          theme={theme}
          won={won}
          guesses={guesses}
          category={meta}
          stats={stats}
          dist={dist}
          solvedOn={won ? guesses.length : 0}
          daily={mode === 'daily'}
          onAgain={() => setRound((value) => value + 1)}
          onHome={onHome}
        />
      )}
    </div>
  )
}
