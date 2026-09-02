import type { PlayMode } from '../types.ts'

type ModeSwitchProps = {
  mode: PlayMode
  onChange: (mode: PlayMode) => void
}

export function ModeSwitch({ mode, onChange }: ModeSwitchProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Play mode"
      className="relative grid w-[13.5rem] grid-cols-2 rounded-full border border-line bg-ink p-0.5 text-[11px] tracking-[0.14em] uppercase"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-cream transition-transform duration-200 ease-out"
        style={{ transform: mode === 'unlimited' ? 'translateX(100%)' : 'translateX(0)' }}
      />
      <button
        type="button"
        role="radio"
        aria-checked={mode === 'daily'}
        onClick={() => onChange('daily')}
        className={`relative z-10 rounded-full px-2 py-1.5 transition-colors ${
          mode === 'daily' ? 'text-ink' : 'text-muted hover:text-cream'
        }`}
      >
        Daily
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={mode === 'unlimited'}
        onClick={() => onChange('unlimited')}
        className={`relative z-10 rounded-full px-2 py-1.5 transition-colors ${
          mode === 'unlimited' ? 'text-ink' : 'text-muted hover:text-cream'
        }`}
      >
        Unlimited
      </button>
    </div>
  )
}
