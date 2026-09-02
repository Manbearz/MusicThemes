import { CLIP_TIERS } from '../lib/clips.ts'
import type { GuessDist } from '../types.ts'

type GuessBarsProps = {
  dist: GuessDist
  solvedOn: number
  tone: string
  compact?: boolean
}

export function GuessBars({ dist, solvedOn, tone, compact = false }: GuessBarsProps) {
  const labels = [...CLIP_TIERS.map((seconds) => `${seconds}s`), 'X']
  const peak = Math.max(1, ...dist)

  return (
    <div className={compact ? 'mt-2' : 'mt-5'}>
      <p className="mb-2 text-[11px] tracking-[0.22em] text-muted uppercase">Players</p>
      <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
        {labels.map((label, index) => {
          const count = dist[index] ?? 0
          const yours = solvedOn === 0 ? index === 5 : index === solvedOn - 1
          const width = count === 0 ? 0 : Math.max(8, (count / peak) * 100)
          return (
            <div key={label} className="flex items-center gap-2">
              <span className="w-8 shrink-0 text-right font-mono text-[11px] text-muted">
                {label}
              </span>
              <div className={`min-w-0 flex-1 overflow-hidden rounded-sm bg-ink ${compact ? 'h-2.5' : 'h-3.5'}`}>
                <div
                  className="h-full rounded-sm transition-[width] duration-500"
                  style={{
                    width: `${width}%`,
                    background: yours ? tone : 'rgba(239, 230, 214, 0.28)',
                  }}
                />
              </div>
              <span className="w-8 shrink-0 text-right font-mono text-[11px] text-cream/80">
                {count}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
