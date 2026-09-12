import { writeFileSync, readFileSync, existsSync } from 'node:fs'

const OUT = new URL('./found-jingle-music.json', import.meta.url)
const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}
const musicQueries = JSON.parse(readFileSync(new URL('./music-queries.json', import.meta.url), 'utf8'))
const jingleQueries = JSON.parse(readFileSync(new URL('./jingle-queries.json', import.meta.url), 'utf8'))
const queries = [...musicQueries, ...jingleQueries]

const rejectTitle =
  /karaoke|cover version|8-bit|8 bit|piano only|1 hour|10 hours|fan.?made|reupload|nightcore|slowed \+|reverb|reaction|compilation|top \d+|best jingles|old commercials/i
const rejectAuthor =
  /Geek Music|TV Theme|Theme Players|Theme Band|8-Bit Arcade|Video Game Players|Karaoke|Sing King|Party Tyme|Piano Dreamers|Twinkle Twinkle|Kids Camp|Retro Commercials|Vintage Ads|Old Commercials|Commercial Compilation|Adverts of the Past|Classic TV Ads/i

const musicLabels =
  /VEVO|Atlantic Records|Warner Records|Interscope|Republic Records|Columbia Records|RCA Records|Capitol Records|Def Jam|Motown|Epic Records|Island Records|Geffen|Big Machine|Cash Money|Roc Nation|Polydor|Parlophone|EMI|Sony Music|Universal Music|Warner Music|Sub Pop|XL Recordings|Domino Recording|Nonesuch|Rhino|Legacy Recordings|Motown|Aftermath|Young Money|OVO Sound|Top Dawg|Quality Control|300 Entertainment|Atlantic|Elektra|Sire Records|Reprise|Virgin Records|Jive Records|Arista|A&M Records|Mercury Records|Island Def Jam/i

function norm(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function artistish(author, artist) {
  const a = norm(author)
  const art = norm(artist)
  if (!a || !art) return false
  if (a === art || a.includes(art) || art.includes(a)) return true
  const tokens = art.split(' ').filter((w) => w.length > 2)
  return tokens.length > 0 && tokens.every((tok) => a.includes(tok))
}

function officialMusic(author, title, artist) {
  if (rejectTitle.test(title) || rejectAuthor.test(author)) return false
  if (/VEVO/i.test(author) || / - Topic$/.test(author) || musicLabels.test(author)) return true
  if (/Provided to YouTube/i.test(title)) return true
  if (/Official (Audio|Video|Music Video|Lyric Video)/i.test(title)) {
    return /Official|Records|Music|VEVO/i.test(author) || artistish(author, artist)
  }
  return artistish(author, artist) && /official/i.test(`${author} ${title}`)
}

function brandChannel(author, brand) {
  const a = norm(author).replace(/ topic$/, '')
  const b = norm(brand)
  if (!a || !b) return false
  if (a === b || a.startsWith(`${b} `)) return true
  const ac = a.replace(/ /g, '')
  const bc = b.replace(/ /g, '')
  return ac === bc || ac.startsWith(bc)
}

function workInTitle(ytTitle, item) {
  const t = norm(ytTitle)
  if (t.includes(norm(item.title))) return true
  const names = [item.themeName, ...(item.aliases || [])]
  return names.some((name) => {
    const n = norm(name)
    return n.length > 8 && t.includes(n)
  })
}

function officialJingle(author, title, item) {
  if (rejectTitle.test(title) || rejectAuthor.test(author)) return false
  if (/Release - Topic|SCREENONYMOUS|Various Artists|The Commercials|Bill McDonald|Dominik Hauser/i.test(author)) {
    return false
  }
  if (brandChannel(author, item.title)) return true
  if (/justintimberlakeVEVO|Weezer|Bob Seger|TomGrennanVEVO|Jake Owen/i.test(author) && workInTitle(title, item)) {
    return true
  }
  if (/Weezer/i.test(author) && /good neighbor/i.test(title)) return true
  if (/VEVO/i.test(author) && /lovin.?it|good neighbor|like a rock|best a man can get/i.test(title)) return true
  return false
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
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)))
  }
  throw last
}

async function searchIds(query) {
  const html = await fetchText(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`)
  const ids = [...html.matchAll(/watch\?v=([a-zA-Z0-9_-]{11})/g)].map((m) => m[1])
  return [...new Set(ids)].slice(0, 8)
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
  return new Set(
    Object.values(existing)
      .filter((row) => row?.hit?.youtubeId)
      .map((row) => row.hit.youtubeId),
  )
}

async function findOne(item) {
  const ids = await searchIds(item.q)
  const used = usedYoutubeIds()
  const check =
    item.category === 'music'
      ? (author, title) => officialMusic(author, title, item.themeName)
      : (author, title) => officialJingle(author, title, item)
  for (const id of ids) {
    if (used.has(id)) continue
    const info = await oembed(id)
    if (!info) continue
    if (check(info.author_name, info.title)) {
      return { youtubeId: id, title: info.title, author: info.author_name }
    }
  }
  return null
}

async function main() {
  const pending = queries.filter((item) => !existing[item.key])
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
        console.log(hit ? `OK ${item.key} ${hit.youtubeId} | ${hit.author} | ${hit.title}` : `MISS ${item.key}`)
      } catch (err) {
        console.log(`ERR ${item.key} ${err.message}`)
        await new Promise((r) => setTimeout(r, 2000))
      }
      await new Promise((r) => setTimeout(r, 400))
    }
  })
  await Promise.all(workers)
  const ok = Object.values(existing).filter((row) => row.hit)
  const byCat = { music: 0, jingle: 0 }
  for (const row of ok) byCat[row.category] = (byCat[row.category] || 0) + 1
  console.log(`done hits=${ok.length} music=${byCat.music} jingle=${byCat.jingle}`)
}

main()
