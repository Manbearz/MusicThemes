import { useMemo, useState } from 'react'
import { suggestThemes } from '../lib/match.ts'
import type { CategoryId, Theme } from '../types.ts'

type GuessFormProps = {
  category: CategoryId
  disabled: boolean
  invalid: boolean
  onGuess: (theme: Theme, typed: string) => void
  onUnknown: () => void
  onSkip: () => void
}

export function GuessForm({
  category,
  disabled,
  invalid,
  onGuess,
  onUnknown,
  onSkip,
}: GuessFormProps) {
  const [value, setValue] = useState('')
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)

  const suggestions = useMemo(() => suggestThemes(category, value), [category, value])

  function submit(theme?: Theme) {
    const picked = theme ?? suggestions[active]
    if (picked) {
      onGuess(picked, value)
      setValue('')
      setOpen(false)
      setActive(0)
      return
    }
    if (value.trim()) onUnknown()
  }

  return (
    <div className="w-full">
      <div className={`relative ${invalid ? 'shake' : ''}`}>
        <input
          value={value}
          disabled={disabled}
          role="combobox"
          aria-label={category === 'music' ? 'Song or artist' : category === 'jingle' ? 'Brand name' : 'Title'}
          aria-expanded={open && suggestions.length > 0 && !disabled}
          aria-controls={open && suggestions.length > 0 && !disabled ? 'guess-options' : undefined}
          aria-activedescendant={open && suggestions[active] && !disabled ? `guess-option-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={
            category === 'music'
              ? 'Song or artist…'
              : category === 'jingle'
                ? 'Name the brand…'
                : 'Name the specific title…'
          }
          className="w-full rounded-xl border border-line bg-ink px-4 py-3 text-cream outline-none placeholder:text-muted focus:border-cream/40 disabled:opacity-50"
          onChange={(event) => {
            setValue(event.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={() => setOpen(true)}
          onBlur={(event) => {
            if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setOpen(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setActive((index) => Math.min(index + 1, Math.max(suggestions.length - 1, 0)))
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault()
              setActive((index) => Math.max(index - 1, 0))
            }
            if (event.key === 'Enter') {
              event.preventDefault()
              submit()
            }
            if (event.key === 'Escape') setOpen(false)
          }}
        />

        {open && suggestions.length > 0 && !disabled && (
          <ul id="guess-options" role="listbox" className="absolute inset-x-0 top-[calc(100%+6px)] z-20 max-h-72 overflow-y-auto rounded-xl border border-line bg-panel shadow-2xl">
            {suggestions.map((theme, index) => (
              <li key={theme.id} id={`guess-option-${index}`} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  className={`flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left text-sm ${
                    index === active ? 'bg-white/5' : ''
                  }`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => submit(theme)}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{theme.title}</span>
                    {category === 'music' && (
                      <span className="block truncate text-[11px] text-muted">{theme.themeName}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-[11px] text-muted">{theme.year}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {invalid && (
        <p className="mt-2 text-xs text-anime">Not in this category’s list. Pick a suggestion.</p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => submit()}
          className="flex-1 rounded-xl bg-cream px-4 py-3 text-sm font-semibold text-ink disabled:opacity-40"
        >
          Guess
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setValue('')
            setOpen(false)
            onSkip()
          }}
          className="rounded-xl border border-line px-4 py-3 text-sm text-muted hover:text-cream disabled:opacity-40"
        >
          Skip
        </button>
      </div>
    </div>
  )
}
