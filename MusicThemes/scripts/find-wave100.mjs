import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { rejectTitle, rejectAuthor, unofficialHit } from './wave100-filters.mjs'

const OUT = new URL('./found-wave100.json', import.meta.url)
const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}
const queries = (await import('./wave100-queries.mjs')).QUERIES
const catalogSrc = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const catalogIds = new Set([...catalogSrc.matchAll(/youtubeId: ['"]([^'"]+)['"]/g)].map((m) => m[1]))
const catalogTitles = new Set()
{
  const blockRe =
    /\{\s*id:\s*(['"])([^'"]+)\1[\s\S]*?category:\s*(['"])([^'"]+)\3[\s\S]*?title:\s*(['"])((?:\\.|[^\\])*?)\5/g
  let match
  while ((match = blockRe.exec(catalogSrc))) {
    catalogTitles.add(`${match[4]}::${match[6].replace(/\\'/g, "'").toLowerCase()}`)
  }
}

function norm(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function isArtTrack(author, title) {
  if (rejectTitle.test(title) || rejectAuthor.test(author)) return false
  if (/Release - Topic/i.test(author)) return false
  if (/ - Topic$/.test(author)) return true
  if (/Official Audio/i.test(title) && (/VEVO|Records|Music|Official/i.test(author) || / - Topic$/.test(author))) {
    return true
  }
  return false
}

function genericTrack(name) {
  return /^(main title|main theme|theme song|theme|opening credits|opening title|opening|ending|main titles)$/i.test(
    String(name || '').trim(),
  )
}

function titlesMatch(ytTitle, item) {
  const t = norm(ytTitle)
  const track = norm(item.themeName)
  const work = norm(item.title)
  if (item.category === 'music') {
    return Boolean(work && t.includes(work))
  }
  if (item.category === 'jingle') {
    return Boolean(work && (t.includes(work) || norm(item.themeName).length > 6 && t.includes(norm(item.themeName))))
  }
  if (genericTrack(item.themeName)) {
    return Boolean(work && t.includes(work))
  }
  if (track && track.length >= 4 && t.includes(track)) return true
  if (work && work.length >= 5 && t.includes(work)) return true
  return false
}

function artistMatches(author, item) {
  if (item.category !== 'music') return true
  const a = norm(author).replace(/ topic$/, '').replace(/ vevo$/, '')
  const art = norm(item.themeName)
  if (!a || !art) return false
  if (a === art || a.includes(art) || art.includes(a)) return true
  const tokens = art.split(' ').filter((w) => w.length > 2)
  return tokens.length > 0 && tokens.every((tok) => a.includes(tok))
}

function brandChannel(author, brand) {
  const a = norm(author).replace(/ topic$/, '')
  const b = norm(brand)
  if (!a || !b) return false
  if (a === b || a.startsWith(`${b} `) || b.startsWith(a)) return true
  const ac = a.replace(/ /g, '')
  const bc = b.replace(/ /g, '')
  return ac === bc || ac.startsWith(bc) || bc.startsWith(ac)
}

function accept(item, author, title) {
  if (!isArtTrack(author, title)) return false
  if (unofficialHit(author, title, item.category)) return false
  if (!titlesMatch(title, item)) return false
  if (item.category === 'music' && !artistMatches(author, item)) return false
  if (item.category === 'jingle') {
    const branded = brandChannel(author, item.title)
    const official = / - Topic$/.test(author) || /Official Audio/i.test(title)
    if (!branded && !official) return false
  }
  return true
}

async function fetchText(url) {
  let last
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { 'accept-language': 'en-US,en;q=0.9' } })
      if (res.ok) return await res.text()
      last = new Error(`HTTP ${res.status}`)
    } catch (err) {
      last = err
    }
    await new Promise((r) => setTimeout(r, 1600 * (i + 1)))
  }
  throw last
}

async function searchIds(query) {
  const html = await fetchText(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`)
  return [...new Set([...html.matchAll(/watch\?v=([a-zA-Z0-9_-]{11})/g)].map((m) => m[1]))].slice(0, 8)
}

async function oembed(id) {
  try {
    const text = await fetchText(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`)
    return JSON.parse(text)
  } catch {
    return null
  }
}

function usedYoutubeIds() {
  const used = new Set(catalogIds)
  for (const row of Object.values(existing)) {
    if (row?.hit?.youtubeId) used.add(row.hit.youtubeId)
  }
  return used
}

async function findOne(item) {
  const used = usedYoutubeIds()
  for (const id of await searchIds(item.q)) {
    if (used.has(id)) continue
    const info = await oembed(id)
    if (!info) continue
    if (accept(item, info.author_name, info.title)) {
      return { youtubeId: id, title: info.title, author: info.author_name }
    }
  }
  return null
}

async function main() {
  const pending = queries.filter((item) => {
    if (existing[item.key]?.hit) return false
    if (existing[item.key]?.skip === 'existing-title') return false
    if (catalogTitles.has(`${item.category}::${item.title.toLowerCase()}`)) {
      existing[item.key] = { ...item, hit: null, skip: 'existing-title' }
      return false
    }
    return true
  })
  writeFileSync(OUT, JSON.stringify(existing, null, 2))
  console.log(`pending ${pending.length} / ${queries.length}`)
  const queue = [...pending]
  const workers = Array.from({ length: 2 }, async () => {
    while (queue.length) {
      const item = queue.shift()
      if (!item) return
      try {
        const hit = await findOne(item)
        existing[item.key] = { ...item, hit }
        writeFileSync(OUT, JSON.stringify(existing, null, 2))
        console.log(hit ? `OK ${item.category} ${item.key} ${hit.youtubeId} | ${hit.author} | ${hit.title}` : `MISS ${item.category} ${item.key}`)
      } catch (err) {
        console.log(`ERR ${item.key} ${err.message}`)
        await new Promise((r) => setTimeout(r, 2500))
      }
      await new Promise((r) => setTimeout(r, 700))
    }
  })
  await Promise.all(workers)
  const ok = Object.values(existing).filter((row) => row.hit)
  const byCat = {}
  for (const row of ok) byCat[row.category] = (byCat[row.category] || 0) + 1
  console.log('done', { hits: ok.length, ...byCat })
}

main()
