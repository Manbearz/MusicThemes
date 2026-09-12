import { execFile } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { mkdir, unlink } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { cleanStart, clipFileName, clipFilePath, clipOnDisk, root } from '../server/clip-core.mjs'

const exec = promisify(execFile)
const ffmpeg = path.join(root, 'scripts', 'tools', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
const catalogPath = path.join(root, 'src', 'data', 'catalog.ts')
const wavDir = path.join(root, '.clip-cache', 'music-onset')
const found = JSON.parse(readFileSync(path.join(root, 'scripts', 'found-jingle-music.json'), 'utf8'))

const OVERRIDES = new Map([
  ['sOnqjkJTMaA', 253.3],
  ['U3ASj1L6_sY', 19.5],
  ['fNFzfwLM72c', 15.3],
  ['LBr7kECsjcQ', 17],
  ['nYh-n7EOtMA', 23.2],
])

const MUSIC = 0.028
const MIN_SHIFT = 0.4
const VIDEO_OPEN_START = 15

function parseMusic(src) {
  const themes = []
  for (const raw of src.split(/\n  \{\n/).slice(1)) {
    const id = raw.match(/id: ['"]([^'"]+)['"]/)?.[1]
    const category = raw.match(/category: ['"]([^'"]+)['"]/)?.[1]
    const youtubeId = raw.match(/youtubeId: ['"]([A-Za-z0-9_-]{11})['"]/)?.[1]
    const start = Number(raw.match(/start: ([0-9.]+)/)?.[1])
    const title = raw.match(/title: ["']([^"']+)["']/)?.[1]
    if (id && category === 'music' && youtubeId && Number.isFinite(start)) {
      themes.push({ id, youtubeId, start: cleanStart(start), title })
    }
  }
  return themes
}

function authorFor(youtubeId) {
  for (const item of Object.values(found)) {
    if (item.hit?.youtubeId === youtubeId) return String(item.hit.author ?? '')
  }
  return ''
}

function isTopic(youtubeId) {
  return /Topic/i.test(authorFor(youtubeId))
}

function looksLikeVideoOpen(youtubeId) {
  return !isTopic(youtubeId)
}

function anyClip(youtubeId) {
  const exact = []
  const dir = path.join(root, 'public', 'clips')
  if (!existsSync(dir)) return exact
  for (const file of readdirSync(dir)) {
    if (!file.startsWith(`${youtubeId}_`) || !file.endsWith('.mp3')) continue
    const stamp = file.slice(youtubeId.length + 1, -4)
    const start = Number(stamp.replace('p', '.'))
    if (!Number.isFinite(start)) continue
    exact.push({ start, file: path.join(dir, file) })
  }
  return exact.sort((a, b) => a.start - b.start)
}

function readWavPcm(file) {
  const buf = readFileSync(file)
  const rate = buf.readUInt32LE(24)
  const bits = buf.readUInt16LE(34)
  const channels = buf.readUInt16LE(22)
  let offset = 12
  while (offset < buf.length) {
    const id = buf.toString('ascii', offset, offset + 4)
    const size = buf.readUInt32LE(offset + 4)
    if (id === 'data') {
      offset += 8
      const samples = []
      if (bits === 16) {
        for (let i = offset; i + 2 <= offset + size; i += 2 * channels) {
          samples.push(buf.readInt16LE(i) / 32768)
        }
      } else {
        throw new Error(`unsupported wav bits ${bits}`)
      }
      return { rate, samples }
    }
    offset += 8 + size
  }
  throw new Error('no wav data chunk')
}

function windowRms(samples, rate, startSec, dur = 0.5) {
  const from = Math.max(0, Math.floor(startSec * rate))
  const to = Math.min(samples.length, Math.floor((startSec + dur) * rate))
  if (to <= from) return 0
  let sum = 0
  for (let i = from; i < to; i += 1) sum += samples[i] * samples[i]
  return Math.sqrt(sum / (to - from))
}

function firstMusicOffset(samples, rate) {
  const length = samples.length / rate
  const first = windowRms(samples, rate, 0, 0.5)
  if (first >= MUSIC) return 0
  for (let t = 0.1; t <= Math.min(18, length - 0.5); t += 0.1) {
    if (windowRms(samples, rate, t, 0.5) >= MUSIC) return Number(t.toFixed(1))
  }
  return 0
}

async function decodeWav(mp3, wav) {
  await exec(
    ffmpeg,
    ['-y', '-i', mp3, '-ac', '1', '-ar', '22050', '-t', '20', '-f', 'wav', wav],
    { windowsHide: true, timeout: 20000 },
  )
}

async function recut(fromMp3, offset, dest) {
  const part = `${dest}.part.mp3`
  await exec(
    ffmpeg,
    ['-y', '-i', fromMp3, '-ss', String(offset), '-t', '20', '-vn', '-c:a', 'libmp3lame', '-q:a', '6', part],
    { windowsHide: true, timeout: 20000 },
  )
  if (!existsSync(part)) throw new Error('recut failed')
  writeFileSync(dest, readFileSync(part))
  unlinkSync(part)
}

function escapeReg(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const src = readFileSync(catalogPath, 'utf8')
const themes = parseMusic(src)
await mkdir(wavDir, { recursive: true })

const results = []
let cursor = 0
async function worker() {
  while (cursor < themes.length) {
    const theme = themes[cursor]
    cursor += 1
    const override = OVERRIDES.get(theme.youtubeId)
    if (override != null) {
      results.push({ ...theme, next: override, reason: 'override' })
      continue
    }
    const clips = anyClip(theme.youtubeId)
    const source = clipOnDisk(theme.youtubeId, theme.start) || clips[0]?.file
    const sourceStart = clipOnDisk(theme.youtubeId, theme.start)
      ? theme.start
      : (clips[0]?.start ?? theme.start)
    if (!source) {
      const next =
        looksLikeVideoOpen(theme.youtubeId) && theme.start < VIDEO_OPEN_START
          ? VIDEO_OPEN_START
          : theme.start
      results.push({
        ...theme,
        next,
        reason: next !== theme.start ? 'video-open' : 'no-clip',
      })
      continue
    }
    const wav = path.join(wavDir, `${theme.id}.wav`)
    try {
      await decodeWav(source, wav)
      const { rate, samples } = readWavPcm(wav)
      const offset = firstMusicOffset(samples, rate)
      const measured = cleanStart(sourceStart + offset)
      const next = offset >= MIN_SHIFT && measured > theme.start ? measured : theme.start
      results.push({
        ...theme,
        next,
        offset,
        source,
        sourceStart,
        reason: next !== theme.start ? 'audible' : 'already-loud',
      })
    } catch (error) {
      results.push({ ...theme, next: theme.start, reason: 'error', error: String(error?.message ?? error) })
    } finally {
      await unlink(wav).catch(() => undefined)
    }
  }
}

await Promise.all(Array.from({ length: 6 }, () => worker()))
results.sort((a, b) => themes.findIndex((t) => t.id === a.id) - themes.findIndex((t) => t.id === b.id))

const shifted = results.filter((item) => item.next !== item.start)
const counts = {}
for (const item of results) counts[item.reason] = (counts[item.reason] || 0) + 1
console.log('music', themes.length, counts)
console.log('shift', shifted.length)
for (const item of shifted) {
  console.log(`  ${item.id}\t${item.start}\t->\t${item.next}\t${item.reason}`)
}

let nextSrc = src
for (const item of shifted) {
  const pattern = new RegExp(
    `(youtubeId: ['"]${escapeReg(item.youtubeId)}['"],\\s*start: )${escapeReg(item.start)}`,
  )
  const updated = nextSrc.replace(pattern, `$1${item.next}`)
  if (updated === nextSrc) console.warn(`catalog miss ${item.id}`)
  nextSrc = updated
}
writeFileSync(catalogPath, nextSrc)

for (const item of shifted.filter((row) => row.source && row.next > row.sourceStart)) {
  const dest = clipFilePath(item.youtubeId, item.next)
  const offset = cleanStart(item.next - item.sourceStart)
  try {
    await recut(item.source, offset, dest)
    if (item.source !== dest && existsSync(item.source)) unlinkSync(item.source)
    console.log(`recut ${item.id} ${clipFileName(item.youtubeId, item.next)}`)
  } catch (error) {
    console.warn(`recut fail ${item.id}`, error?.message ?? error)
  }
}

console.log('applied', shifted.length)
