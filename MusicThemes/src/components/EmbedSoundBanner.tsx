import { pageInWixShell, pageIsEmbedded } from '../lib/youtube.ts'

export function EmbedSoundBanner() {
  if (typeof window === 'undefined' || !pageIsEmbedded()) return null
  const wix = pageInWixShell()
  return (
    <div className="border-b border-line bg-panel px-4 py-3 text-center">
      <p className="text-sm text-cream">
        {wix
          ? 'Sound only starts after you hit Play. In Wix, use Embed Code with allow="autoplay; encrypted-media" — or open HearSay in a new tab.'
          : 'Sound only starts after you hit Play. This embed needs allow="autoplay; encrypted-media", or open HearSay in a new tab.'}
      </p>
      <a
        href={window.location.href}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-block rounded-full border border-cream/40 px-4 py-1.5 text-xs tracking-wide text-cream uppercase hover:border-cream"
      >
        Open with sound
      </a>
    </div>
  )
}
