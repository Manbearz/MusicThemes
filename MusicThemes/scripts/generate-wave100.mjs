import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { unofficialHit } from './wave100-filters.mjs'

const foundPath = new URL('./found-wave100.json', import.meta.url)
if (!existsSync(foundPath)) {
  console.error('missing found-wave100.json')
  process.exit(1)
}

const found = JSON.parse(readFileSync(foundPath, 'utf8'))
const catalogSrc = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const existingIds = new Set([...catalogSrc.matchAll(/youtubeId: ['"]([^'"]+)['"]/g)].map((m) => m[1]))
const existingKeys = new Set([...catalogSrc.matchAll(/^\s*id: ['"]([^'"]+)['"]/gm)].map((m) => m[1]))
const existingTitles = new Set()
{
  const blockRe =
    /\{\s*id:\s*(['"])([^'"]+)\1[\s\S]*?category:\s*(['"])([^'"]+)\3[\s\S]*?title:\s*(['"])((?:\\.|[^\\])*?)\5/g
  let match
  while ((match = blockRe.exec(catalogSrc))) {
    existingTitles.add(`${match[4]}::${match[6].replace(/\\'/g, "'").toLowerCase()}`)
  }
}

function slug(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const usedIds = new Set(existingIds)
const usedKeys = new Set(existingKeys)
const usedTitles = new Set(existingTitles)
const grouped = { tv: [], anime: [], movie: [], game: [], jingle: [], music: [] }
const skipped = { miss: 0, dupId: 0, dupTitle: 0, dupKey: 0 }

for (const [key, item] of Object.entries(found)) {
  if (!item?.hit?.youtubeId || unofficialHit(item.hit.author, item.hit.title, item.category)) {
    skipped.miss++
    continue
  }
  const titleKey = `${item.category}::${String(item.title).toLowerCase()}`
  if (usedTitles.has(titleKey) && item.category !== 'music') {
    skipped.dupTitle++
    continue
  }
  if (item.category === 'music' && usedTitles.has(titleKey)) {
    skipped.dupTitle++
    continue
  }
  if (usedIds.has(item.hit.youtubeId)) {
    skipped.dupId++
    continue
  }
  let id = slug(key)
  if (usedKeys.has(id)) id = slug(`${key}-w3`)
  if (usedKeys.has(id)) {
    skipped.dupKey++
    continue
  }
  usedIds.add(item.hit.youtubeId)
  usedKeys.add(id)
  usedTitles.add(titleKey)
  const aliases = JSON.stringify(item.aliases || [])
  grouped[item.category].push(`  {
    id: '${id}',
    category: '${item.category}',
    title: ${JSON.stringify(item.title)},
    themeName: ${JSON.stringify(item.themeName)},
    year: ${item.year},
    aliases: ${aliases},
    youtubeId: '${item.hit.youtubeId}',
    start: 25,
    volume: 92,
  },`)
}

for (const cat of Object.keys(grouped)) {
  if (grouped[cat].length > 100) grouped[cat] = grouped[cat].slice(0, 100)
}

writeFileSync(
  new URL('./generated-wave100.ts.txt', import.meta.url),
  Object.entries(grouped)
    .map(([cat, list]) => `// —— ${cat} +${list.length} ——\n${list.join('\n')}`)
    .join('\n\n'),
)

console.log(Object.fromEntries(Object.entries(grouped).map(([k, v]) => [k, v.length])))
console.log('skipped', skipped)
