import { clipOnDisk, ensureClip, parseCatalogClips } from '../server/clip-core.mjs'

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const CONCURRENCY = 2
const GAP_MS = 1200

function isBotCheck(error) {
  return /not a bot|Sign in to confirm/i.test(String(error?.message ?? error ?? ''))
}

async function saveOne(clip) {
  try {
    await ensureClip(clip.id, clip.start)
    return 'ok'
  } catch (error) {
    if (isBotCheck(error)) {
      console.warn(`[bake-wave100] bot-check on ${clip.id}, waiting 20s`)
      await pause(20000)
      await ensureClip(clip.id, clip.start)
      return 'ok'
    }
    throw error
  }
}

const clips = parseCatalogClips().filter((clip) => clip.start === 25)
const pending = clips.filter((clip) => !clipOnDisk(clip.id, clip.start))
console.log(`[bake-wave100] ${clips.length - pending.length} saved, ${pending.length} to download`)

let done = clips.length - pending.length
let skipped = 0
let index = 0

async function worker() {
  while (index < pending.length) {
    const clip = pending[index]
    index += 1
    try {
      await saveOne(clip)
      done += 1
      console.log(`[bake-wave100] ${done}/${clips.length} ${clip.id}`)
    } catch (error) {
      skipped += 1
      console.warn(`[bake-wave100] skip ${clip.id}:`, error?.message ?? error)
    }
    await pause(GAP_MS)
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
console.log(`[bake-wave100] done. ${done} saved, ${skipped} skipped`)
