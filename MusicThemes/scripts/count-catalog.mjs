import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const blocks = [...src.matchAll(/category: '(tv|anime|movie|game|jingle|music)',\s*title: ("(?:\\.|[^"])*"|'(?:\\.|[^'])*')/g)]
const byCat = { tv: [], anime: [], movie: [], game: [], jingle: [], music: [] }
for (const match of blocks) {
  const raw = match[2]
  const title = raw.startsWith('"') ? JSON.parse(raw) : raw.slice(1, -1).replace(/\\'/g, "'")
  byCat[match[1]].push(title)
}
for (const [cat, titles] of Object.entries(byCat)) {
  console.log(`${cat}: ${titles.length} tracks, ${new Set(titles).size} titles`)
}
