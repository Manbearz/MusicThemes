import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const foundPath = new URL('./found-jingle-music.json', import.meta.url)
if (!existsSync(foundPath)) {
  console.error('missing found-jingle-music.json')
  process.exit(1)
}
const found = JSON.parse(readFileSync(foundPath, 'utf8'))
const catalogSrc = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const existingIds = new Set([...catalogSrc.matchAll(/youtubeId: '([^']+)'/g)].map((m) => m[1]))
const existingKeys = new Set([...catalogSrc.matchAll(/id: '([^']+)'/g)].map((m) => m[1]))

const rejectAuthor =
  /Geek Music|TV Theme|Theme Players|Theme Band|8-Bit Arcade|Video Game Players|Karaoke|Sing King|Party Tyme|Piano Dreamers|Retro Commercials|Vintage Ads|Old Commercials|Adverts of the Past|Classic TV Ads|Various Artists|Release - Topic|SCREENONYMOUS|Bill McDonald|The Commercials|Dominik Hauser|Nielson Lucas/i
const rejectTitle =
  /karaoke|cover version|8-bit|1 hour|10 hours|fan.?made|reupload|nightcore|slowed \+|compilation|top \d+|best jingles|old commercials/i

function norm(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function brandChannel(author, brand) {
  const a = norm(author).replace(/ topic$/, '')
  const b = norm(brand)
  if (!a || !b) return false
  const okRest =
    /^(usa|us|uk|ca|canada|australia|india|malaysia|official|insurance|pizza|soup|gum|hardware|air lines|airlines|light|tv|channel|brand|south africa)$/i
  if (a === b) return true
  if (a.startsWith(`${b} `)) {
    const rest = a.slice(b.length).trim()
    return !rest || okRest.test(rest) || rest.split(' ').length === 1 && okRest.test(rest)
  }
  const ac = a.replace(/ /g, '')
  const bc = b.replace(/ /g, '')
  if (ac === bc) return true
  if (ac.startsWith(bc)) {
    const rest = ac.slice(bc.length)
    return /^(usa|us|uk|ca|canada|official|tv|channel|insurance|pizza)$/i.test(rest)
  }
  return false
}

function officialEnough(item) {
  const { author, title } = item.hit
  if (rejectAuthor.test(author) || rejectTitle.test(title)) return false
  if (item.category === 'music') {
    const artist = norm(item.themeName)
    const a = norm(author).replace(/ vevo$/, '').replace(/ topic$/, '')
    const artistOk = artist && (a === artist || a.includes(artist) || artist.includes(a))
    return (
      /VEVO/i.test(author) ||
      / - Topic$/.test(author) ||
      /Official|Records|Music/i.test(author) ||
      artistOk
    )
  }
  if (brandChannel(author, item.title)) return true
  if (/justintimberlakeVEVO|Weezer|Bob Seger|TomGrennanVEVO|Jake Owen/i.test(author)) return true
  return false
}

function startFor(category, themeName) {
  if (category === 'music') return 0.5
  if (/bong|chimes|ding/i.test(themeName)) return 0
  return 0.5
}

const usedIds = new Set(existingIds)
const entries = []
const skipped = { dup: 0, miss: 0, reject: 0 }
for (const [key, item] of Object.entries(found)) {
  if (!item.hit) {
    skipped.miss++
    continue
  }
  const { youtubeId, author, title: ytTitle } = item.hit
  if (usedIds.has(youtubeId)) {
    skipped.dup++
    continue
  }
  if (!officialEnough(item)) {
    skipped.reject++
    continue
  }
  usedIds.add(youtubeId)
  const id = existingKeys.has(key) ? `${key}-x` : key
  existingKeys.add(id)
  const aliases = JSON.stringify(item.aliases ?? [])
  entries.push(`  {
    id: '${id}',
    category: '${item.category}',
    title: ${JSON.stringify(item.title)},
    themeName: ${JSON.stringify(item.themeName)},
    year: ${item.year},
    aliases: ${aliases},
    youtubeId: '${youtubeId}',
    start: ${startFor(item.category, item.themeName)},
    volume: 92,
  },`)
}

const musicEntries = entries.filter((e) => e.includes("category: 'music'"))
const namedJingles = entries.filter((e) => e.includes("category: 'jingle'") && !e.includes('Official Commercial'))
const extraJingles = entries.filter((e) => e.includes("category: 'jingle'") && e.includes('Official Commercial'))
const jingleEntries = [...namedJingles, ...extraJingles].slice(0, 220)
const finalEntries = [...musicEntries, ...jingleEntries]
writeFileSync(new URL('./generated-jingle-music.ts.txt', import.meta.url), finalEntries.join('\n'))
console.log(
  `wrote ${finalEntries.length} entries music=${musicEntries.length} jingle=${jingleEntries.length} named=${namedJingles.length} skipped=${JSON.stringify(skipped)}`,
)
