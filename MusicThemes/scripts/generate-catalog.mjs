import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const found = {
  ...JSON.parse(readFileSync(new URL('./found-official.json', import.meta.url), 'utf8')),
  ...(existsSync(new URL('./found-wave2.json', import.meta.url))
    ? JSON.parse(readFileSync(new URL('./found-wave2.json', import.meta.url), 'utf8'))
    : {}),
}
const catalogSrc = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const existingIds = new Set(
  [...catalogSrc.matchAll(/youtubeId: '([^']+)'/g)].map((m) => m[1]),
)

const rejectAuthor =
  /Geek Music|TV Theme|Theme Players|Theme Band|Miura Jam|Studio Yuraki|London Film Score|8-Bit Arcade|Video Game Players|Vmak Music|Olive Marigold|Miyazaki Castle|Orchestre Philharmonique|The Breeders/i
const rejectTitle =
  /remix|karaoke|cover|8-bit|hour |fan.?made|instrumental|from "konosuba"|bear in the big|cinder ella|zoltraak|black catcher|main title \(from game of thrones\)|crystal method|4 hero|hyperbeat|kento nakajima|break and cross|2020 version|album mix|english version|tokyodome|sphery|cute aggression/i

const skipKeys = new Set([
  'the-bear',
  'hotd',
  'buffy',
  'black-clover',
  'digimon',
  'howl-ost',
  'grave',
  'suzume',
  'dark-knight',
  'bebop-ost',
  'frieren-ost',
  'bohemian',
  'rocketman',
  'almost-famous',
  'guardians-2',
  'ff15',
  'royal-tenenbaums',
  'footloose',
  'doom-2',
  'gotg-hooked',
  'cars',
  'big-hero',
  'mgs3-way',
])

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function startFor(themeName, title) {
  const vocal = /theme song|opening|ending|!|\?|song|waltz|lullaby/i.test(
    `${themeName} ${title}`,
  )
  return vocal ? 8 : 0.5
}

const entries = []
for (const [key, item] of Object.entries(found)) {
  if (!item.hit || skipKeys.has(key)) continue
  const { youtubeId, author, title: ytTitle } = item.hit
  if (existingIds.has(youtubeId)) continue
  if (rejectAuthor.test(author) || rejectTitle.test(ytTitle)) continue
  if (rejectTitle.test(item.themeName)) continue
  existingIds.add(youtubeId)
  const id = slug(key)
  const aliases = JSON.stringify(item.aliases)
  entries.push({
    category: item.category,
    ts: `  {
    id: '${id}',
    category: '${item.category}',
    title: ${JSON.stringify(item.title)},
    themeName: ${JSON.stringify(item.themeName)},
    year: ${item.year},
    aliases: ${aliases},
    youtubeId: '${youtubeId}',
    start: ${startFor(item.themeName, ytTitle)},
    volume: 92,
  },`,
  })
}

const grouped = { tv: [], anime: [], movie: [], game: [] }
for (const entry of entries) grouped[entry.category].push(entry.ts)

writeFileSync(
  new URL('./generated-entries.ts.txt', import.meta.url),
  Object.entries(grouped)
    .map(([cat, list]) => `// —— ${cat} +${list.length} ——\n${list.join('\n')}`)
    .join('\n\n'),
)

console.log(
  Object.fromEntries(Object.entries(grouped).map(([k, v]) => [k, v.length])),
)
console.log('total new', entries.length)
