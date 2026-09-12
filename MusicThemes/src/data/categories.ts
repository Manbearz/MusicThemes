import type { CategoryId, CategoryMeta } from '../types.ts'

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  tv: {
    id: 'tv',
    label: 'TV Shows',
    shortLabel: 'TV Shows',
    blurb: 'Openers, endings, and the songs that play inside the episode.',
    hint: 'Name the specific series',
  },
  anime: {
    id: 'anime',
    label: 'Anime',
    shortLabel: 'Anime',
    blurb: 'Openings, endings, and the cue that hits when the title card drops.',
    hint: 'Name the specific series',
  },
  movie: {
    id: 'movie',
    label: 'Movies',
    shortLabel: 'Movies',
    blurb: 'Main titles, endings, and the songs everyone remembers from the film.',
    hint: 'Name the specific film',
  },
  game: {
    id: 'game',
    label: 'Video Games',
    shortLabel: 'Video Games',
    blurb: 'Title themes, overworlds, boss cues, and the in-game tracks everyone knows.',
    hint: 'Name the specific game',
  },
  jingle: {
    id: 'jingle',
    label: 'Jingles',
    shortLabel: 'Jingles',
    blurb: 'Classic jingles and sound-only logos. Name the brand.',
    hint: 'Name the brand or product',
  },
  music: {
    id: 'music',
    label: 'Music',
    shortLabel: 'Music',
    blurb: 'The songs themselves — hits, deep cuts, and the artists behind them.',
    hint: 'Name the specific song',
  },
}

export const CATEGORY_ORDER: CategoryId[] = ['tv', 'anime', 'movie', 'game', 'jingle', 'music']

/** YouTube/file playback 0–100. Anime openings are mixed hotter than the other catalogs. */
export const CATEGORY_PLAYBACK_VOLUME: Record<CategoryId, number> = {
  tv: 100,
  anime: 70,
  movie: 100,
  game: 100,
  jingle: 100,
  music: 100,
}

export function playbackVolume(category: CategoryId): number {
  return CATEGORY_PLAYBACK_VOLUME[category]
}
