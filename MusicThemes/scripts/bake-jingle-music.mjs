import { execFile } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { ensureClip, cleanStart, root } from '../server/clip-core.mjs'

const exec = promisify(execFile)
const ffmpeg = path.join(root, 'scripts', 'tools', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
const catalogPath = path.join(root, 'src', 'data', 'catalog.ts')
const generatedPath = new URL('./generated-jingle-music.ts.txt', import.meta.url)

function parseGenerated() {
  const src = readFileSync(generatedPath, 'utf8')
  return src
    .split(/\n  \{\n/)
    .slice(1)
    .map((chunk) => {
      const block = `  {\n${chunk}`.replace(/\n+$/, '').replace(/,+$/, ',')
      return {
        id: block.match(/id: '([^']+)'/)?.[1],
        category: block.match(/category: '(music|jingle)'/)?.[1],
        youtubeId: block.match(/youtubeId: '([A-Za-z0-9_-]{11})'/)?.[1],
        block,
      }
    })
    .filter((item) => item.id && item.category && item.youtubeId)
}

async function meanDb(file, start, duration) {
  try {
    const { stderr } = await exec(
      ffmpeg,
      ['-hide_banner', '-ss', String(start), '-t', String(duration), '-i', file, '-af', 'volumedetect', '-f', 'null', '-'],
      { timeout: 20000, windowsHide: true, maxBuffer: 2 * 1024 * 1024 },
    )
    const match = String(stderr).match(/mean_volume:\s+([-\d.]+)\s+dB/)
    return match ? Number(match[1]) : -90
  } catch {
    return -90
  }
}

async function loudStart(youtubeId, category) {
  if (category === 'music') {
    const probe = await ensureClip(youtubeId, 0)
    for (let t = 0; t <= 19; t += 0.5) {
      const db = await meanDb(probe, t, 0.5)
      if (db > -24) return cleanStart(Math.max(1, t))
    }
    return 1
  }
  const probe = await ensureClip(youtubeId, 0)
  const points = [0, 2, 5, 8, 12, 16]
  let best = { start: 0.5, db: -90 }
  for (const t of points) {
    const db = await meanDb(probe, t, 0.7)
    if (db > best.db) best = { start: Math.max(0.5, t), db }
    if (db > -22) return cleanStart(Math.max(0.5, t))
  }
  if (best.db > -32) return cleanStart(best.start)
  return 0.5
}

function writeStart(youtubeId, start) {
  const src = readFileSync(catalogPath, 'utf8')
  const next = src.replace(
    new RegExp(`(youtubeId: '${youtubeId}',\\s*start: )([0-9.]+)`),
    `$1${start}`,
  )
  if (next !== src) writeFileSync(catalogPath, next)
}

async function main() {
  const clips = parseGenerated()
  console.log(`bake ${clips.length}`)
  const queue = [...clips]
  let ok = 0
  const workers = Array.from({ length: 2 }, async () => {
    while (queue.length) {
      const item = queue.shift()
      if (!item) return
      try {
        const start = await loudStart(item.youtubeId, item.category)
        writeStart(item.youtubeId, start)
        await ensureClip(item.youtubeId, start)
        ok++
        console.log(`OK ${item.id} ${item.youtubeId} @ ${start}`)
      } catch (err) {
        console.log(`FAIL ${item.id} ${item.youtubeId} ${err.message}`)
      }
      await new Promise((r) => setTimeout(r, 1200))
    }
  })
  await Promise.all(workers)
  console.log(`baked ${ok} / ${clips.length}`)
}

main()
