import { useState } from 'react'
import { EmbedSoundBanner } from './components/EmbedSoundBanner.tsx'
import { Game } from './components/Game.tsx'
import { Home } from './components/Home.tsx'
import { HowToPlay } from './components/HowToPlay.tsx'
import { getPlayMode, hasSeenHelp, markHelpSeen, setPlayMode } from './lib/storage.ts'
import type { CategoryId, PlayMode } from './types.ts'

export default function App() {
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [help, setHelp] = useState(() => !hasSeenHelp())
  const [mode, setMode] = useState<PlayMode>(() => getPlayMode())

  function closeHelp() {
    markHelpSeen()
    setHelp(false)
  }

  function changeMode(next: PlayMode) {
    setPlayMode(next)
    setMode(next)
  }

  return (
    <div className="min-h-svh">
      <EmbedSoundBanner />
      {category ? (
        <Game
          category={category}
          mode={mode}
          onHome={() => setCategory(null)}
          onHelp={() => setHelp(true)}
        />
      ) : (
        <Home
          mode={mode}
          onModeChange={changeMode}
          onSelect={setCategory}
          onHelp={() => setHelp(true)}
        />
      )}
      {help && <HowToPlay onClose={closeHelp} />}
    </div>
  )
}
