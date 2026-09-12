import { clipOnDisk, ensureClip } from '../server/clip-core.mjs'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const re =
  /\{\s*id:\s*(['"])([^'"]+)\1,\s*category:\s*(['"])([^'"]+)\3[\s\S]*?youtubeId:\s*(['"])([A-Za-z0-9_-]{11})\5,\s*start:\s*([0-9.]+)/g
const pending = []
let m
while ((m = re.exec(src))) {
  if (m[4] !== 'music') continue
  const id = m[6]
  const start = Number(m[7])
  if (start === 0.1 && !clipOnDisk(id, start)) pending.push({ id, start })
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
console.log(`[bake-music] ${pending.length} clips to bake`)
let done = 0
for (const clip of pending) {
  try {
    await ensureClip(clip.id, clip.start)
    done += 1
    console.log(`[bake-music] ${done}/${pending.length} ${clip.id}`)
  } catch (error) {
    console.warn(`[bake-music] skip ${clip.id}:`, error?.message ?? error)
  }
  await pause(800)
}
console.log(`[bake-music] done ${done}/${pending.length}`)
