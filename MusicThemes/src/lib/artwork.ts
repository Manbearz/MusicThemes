import type { Theme } from '../types.ts'

const memory = new Map<string, string | null>()
const ART_CACHE = 'hearsay:art:v2:'

/** Official store / box art when Wikipedia has no lead image (or a person photo). */
const ARTWORK_OVERRIDES: Record<string, string> = {
  'game:undertale': 'https://cdn.akamai.steamstatic.com/steam/apps/391540/capsule_616x353.jpg',
}

function cacheKey(theme: Theme): string {
  return `${theme.category}:${theme.title}:${theme.year}`
}

function overrideFor(theme: Theme): string | null {
  return ARTWORK_OVERRIDES[`${theme.category}:${normalize(bareTitle(theme.title))}`] ?? null
}

function stored(key: string): string | null | undefined {
  try {
    const raw = sessionStorage.getItem(`${ART_CACHE}${key}`)
    if (raw === null) return undefined
    return raw || null
  } catch {
    return undefined
  }
}

function persist(key: string, url: string | null) {
  memory.set(key, url)
  try {
    sessionStorage.setItem(`${ART_CACHE}${key}`, url ?? '')
  } catch {
    /* private mode */
  }
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '')
}

function bareTitle(title: string): string {
  return title.replace(/\s+\(\d{4}\)\s*$/, '').trim()
}

function youtubeThumb(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
}

async function json<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Api-User-Agent': 'HearSay/1.0 (https://github.com/lunarent/hearsay)',
      },
    })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

type TvMazeHit = {
  score: number
  show: {
    name: string
    premiered?: string | null
    image?: { medium?: string; original?: string } | null
  }
}

async function fromTvMaze(title: string, year: number): Promise<string | null> {
  const hits = await json<TvMazeHit[]>(
    `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(bareTitle(title))}`,
  )
  if (!hits?.length) return null

  const want = normalize(bareTitle(title))
  const ranked = hits
    .map((hit) => {
      const name = normalize(hit.show.name)
      let score = hit.score
      if (name === want) score += 12
      else if (name.startsWith(want) || want.startsWith(name)) score += 4
      const premiered = hit.show.premiered?.slice(0, 4)
      if (premiered && Math.abs(Number(premiered) - year) <= 1) score += 8
      if (hit.show.image) score += 1
      return { score, image: hit.show.image?.original ?? hit.show.image?.medium ?? null }
    })
    .sort((a, b) => b.score - a.score)

  return ranked[0]?.image ?? null
}

type WikiSummary = {
  type?: string
  title?: string
  description?: string
  thumbnail?: { source?: string }
  originalimage?: { source?: string }
}

function wikiPath(title: string): string {
  return encodeURIComponent(title.replace(/ /g, '_'))
}

function wikiImage(summary: WikiSummary | null): string | null {
  if (!summary || summary.type === 'disambiguation') return null
  const description = summary.description ?? ''
  if (/\b(born \d{4}|developer and composer|video game developer)\b/i.test(description)) {
    return null
  }
  return summary.originalimage?.source ?? summary.thumbnail?.source ?? null
}

function wikiTitleMatches(pageTitle: string, theme: Theme): boolean {
  const page = normalize(bareTitle(pageTitle))
  const work = normalize(bareTitle(theme.title))
  if (!page || !work) return false
  return page === work || page.startsWith(work) || work.startsWith(page)
}

function wikiQueries(theme: Theme): string[] {
  const title = theme.title
  const clean = bareTitle(title)
  const year = theme.year
  const specific =
    theme.category === 'movie'
      ? [`${clean} (${year} film)`, `${clean} (film)`]
      : theme.category === 'game'
        ? [`${clean} (video game)`]
        : theme.category === 'anime'
          ? [`${clean} (anime)`, `${clean} (TV series)`]
          : theme.category === 'music'
            ? [`${clean} (song)`]
            : theme.category === 'jingle'
              ? [clean, `${clean} (company)`]
              : [`${clean} (TV series)`]

  return [...new Set([...specific, title, clean])].filter(Boolean)
}

async function fromWikipedia(theme: Theme): Promise<string | null> {
  for (const query of wikiQueries(theme)) {
    const summary = await json<WikiSummary>(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${wikiPath(query)}`,
    )
    if (summary?.title && !wikiTitleMatches(summary.title, theme)) continue
    const image = wikiImage(summary)
    if (image) return image
  }

  const hint =
    theme.category === 'movie'
      ? 'film'
      : theme.category === 'game'
        ? 'video game'
        : theme.category === 'anime'
          ? 'anime'
          : theme.category === 'music'
            ? 'song'
            : theme.category === 'jingle'
              ? 'advertising'
              : 'TV series'
  const search = await json<{
    query?: { search?: { title: string }[] }
  }>(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      `${bareTitle(theme.title)} ${hint}`,
    )}&srlimit=3&format=json&origin=*`,
  )

  for (const page of search?.query?.search ?? []) {
    if (!wikiTitleMatches(page.title, theme)) continue
    const summary = await json<WikiSummary>(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${wikiPath(page.title)}`,
    )
    const image = wikiImage(summary)
    if (image) return image
  }

  return null
}

export async function artworkFor(theme: Theme): Promise<string> {
  const key = cacheKey(theme)
  const pinned = overrideFor(theme)
  if (pinned) return pinned
  if (memory.has(key)) return memory.get(key) ?? youtubeThumb(theme.youtubeId)
  const remembered = stored(key)
  if (remembered !== undefined) {
    memory.set(key, remembered)
    return remembered ?? youtubeThumb(theme.youtubeId)
  }

  let url: string | null = null
  if (theme.category === 'tv' || theme.category === 'anime') {
    url = (await fromTvMaze(theme.title, theme.year)) ?? (await fromWikipedia(theme))
  } else {
    url = (await fromWikipedia(theme)) ?? (await fromTvMaze(theme.title, theme.year))
  }

  persist(key, url)
  return url ?? youtubeThumb(theme.youtubeId)
}

export function youtubeArtworkFallback(youtubeId: string): string {
  return youtubeThumb(youtubeId)
}
