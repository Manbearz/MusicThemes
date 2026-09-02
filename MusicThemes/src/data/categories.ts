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
}

export const CATEGORY_ORDER: CategoryId[] = ['tv', 'anime', 'movie', 'game']
