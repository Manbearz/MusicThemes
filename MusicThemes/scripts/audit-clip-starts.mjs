import { execFile } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { mkdir, unlink } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { cleanStart, clipFileName, clipOnDisk, root } from '../server/clip-core.mjs'

const exec = promisify(execFile)
const ffmpeg = path.join(root, 'scripts', 'tools', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
const catalogPath = path.join(root, 'src', 'data', 'catalog.ts')
const wavDir = path.join(root, '.clip-cache', 'audit-wav')
const apply = process.argv.includes('--apply')
const MIN_SHIFT = 0.4

function parseThemes(src) {
  const themes = []
  const blocks = src.split(/\n  \{\n/).slice(1)
  for (const raw of blocks) {
    const id = raw.match(/id: '([^']+)'/)?.[1]
    const youtubeId = raw.match(/youtubeId: '([^']+)'/)?.[1]
    const start = Number(raw.match(/start: ([0-9.]+)/)?.[1])
    const title = raw.match(/title: ("(?:\\.|[^"])*"|'(?:\\.|[^'])*')/)?.[1]
    const themeName = raw.match(/themeName: ("(?:\\.|[^"])*"|'(?:\\.|[^'])*')/)?.[1]
    if (id && youtubeId && Number.isFinite(start)) {
      themes.push({ id, youtubeId, start: cleanStart(start), title, themeName })
    }
  }
  return themes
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

function rmsWindows(samples, win) {
  const rms = []
  for (let i = 0; i < samples.length; i += win) {
    let sum = 0
    const end = Math.min(samples.length, i + win)
    for (let j = i; j < end; j++) sum += samples[j] * samples[j]
    rms.push(Math.sqrt(sum / Math.max(1, end - i)))
  }
  return rms
}

function maxIn(rms, from, to) {
  let peak = 0
  for (let i = from; i < to; i++) peak = Math.max(peak, rms[i] || 0)
  return peak
}

function firstMusicalOnset(samples, rate) {
  const hop = 0.025
  const win = Math.max(1, Math.floor(rate * hop))
  const raw = rmsWindows(samples, win)
  const half = Math.ceil(0.5 / hop)

  // Quiet themes (choir, celesta, strings) already count as music.
  if (maxIn(raw, 0, half) >= 0.008) return 0

  let i = 0
  while (i < raw.length && raw[i] < 0.01) i += 1
  if (i >= raw.length) return 0

  const after = i
  const twoSec = Math.ceil(2 / hop)
  const fourSec = Math.ceil(4 / hop)
  const near = maxIn(raw, after, Math.min(raw.length, after + twoSec))
  const gentle = maxIn(raw, after, Math.min(raw.length, after + fourSec))
  if (near >= 0.016 || (gentle >= 0.012 && gentle < 0.024)) {
    return Number((after * hop).toFixed(1))
  }

  // Speech or pad after silence — skip to the first real musical hit.
  const hitAt = raw.findIndex((value, index) => index >= after && value >= 0.024)
  if (hitAt >= 0 && hitAt * hop <= 12) {
    let hit = hitAt
    while (hit > after && raw[hit - 1] >= 0.014) hit -= 1
    return Number((hit * hop).toFixed(1))
  }

  return Number((after * hop).toFixed(1))
}

async function decodeWav(mp3, wav) {
  await exec(
    ffmpeg,
    ['-y', '-i', mp3, '-ac', '1', '-ar', '22050', '-t', '16', '-f', 'wav', wav],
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

const src = readFileSync(catalogPath, 'utf8')
const themes = parseThemes(src)
await mkdir(wavDir, { recursive: true })

const results = []
let index = 0
const workers = 6

async function worker() {
  while (index < themes.length) {
    const theme = themes[index]
    index += 1
    const mp3 = clipOnDisk(theme.youtubeId, theme.start)
    if (!mp3) {
      results.push({ ...theme, onset: null, next: theme.start, missing: true })
      continue
    }
    const wav = path.join(wavDir, `${theme.id}.wav`)
    try {
      await decodeWav(mp3, wav)
      const { rate, samples } = readWavPcm(wav)
      const onset = firstMusicalOnset(samples, rate)
      const shift = onset >= MIN_SHIFT ? onset : 0
      const next = cleanStart(theme.start + shift)
      results.push({ ...theme, onset, next, mp3 })
    } catch (error) {
      results.push({ ...theme, onset: null, next: theme.start, error: String(error?.message ?? error) })
    } finally {
      await unlink(wav).catch(() => undefined)
    }
  }
}

await Promise.all(Array.from({ length: workers }, () => worker()))
results.sort((a, b) => themes.findIndex((t) => t.id === a.id) - themes.findIndex((t) => t.id === b.id))

const missing = results.filter((item) => item.missing)
const failed = results.filter((item) => item.error)
const shifted = results.filter((item) => !item.missing && !item.error && item.next !== item.start)
const ok = results.length - missing.length - failed.length - shifted.length

console.log(`[audit] ${results.length} themes  keep=${ok}  shift=${shifted.length}  missing=${missing.length}  error=${failed.length}`)
for (const item of shifted.sort((a, b) => b.onset - a.onset).slice(0, 40)) {
  console.log(`  ${item.id}\t${item.start}\t+${item.onset}\t->\t${item.next}`)
}
if (shifted.length > 40) console.log(`  … ${shifted.length - 40} more`)
for (const item of missing) console.log(`[missing] ${item.id}`)
for (const item of failed) console.log(`[error] ${item.id} ${item.error}`)

if (!apply) {
  console.log('[audit] dry run. Re-run with --apply to write catalog and recut clips.')
  process.exit(0)
}

let nextSrc = src
for (const item of shifted) {
  const pattern = new RegExp(
    `(id: '${item.id}',[\\s\\S]*?youtubeId: '${item.youtubeId}',\\s*start: )${String(item.start).replace('.', '\\.')}`,
  )
  const updated = nextSrc.replace(pattern, `$1${item.next}`)
  if (updated === nextSrc) console.warn(`[audit] catalog miss ${item.id}`)
  nextSrc = updated
}
writeFileSync(catalogPath, nextSrc)

for (const item of shifted) {
  const dest = path.join(root, 'public', 'clips', clipFileName(item.youtubeId, item.next))
  try {
    await recut(item.mp3, item.onset, dest)
    if (item.mp3 !== dest && existsSync(item.mp3)) unlinkSync(item.mp3)
    console.log(`[recut] ${item.id} ${clipFileName(item.youtubeId, item.next)}`)
  } catch (error) {
    console.warn(`[recut fail] ${item.id}`, error?.message ?? error)
  }
}

console.log('[audit] applied')
