import { execFile } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from 'node:fs'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const exec = promisify(execFile)
const root = fileURLToPath(new URL('..', import.meta.url))
const tools = path.join(root, 'scripts', 'tools')
const ytdlp = path.join(tools, 'yt-dlp.exe')
const ffmpeg = path.join(tools, 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
const tmp = path.join(tools, 'tmp')
const catalogPath = path.join(root, 'src', 'data', 'catalog.ts')

mkdirSync(tmp, { recursive: true })

function parseThemes(src) {
  const themes = []
  const blocks = src.split(/\n  \{\n/).slice(1)
  for (const raw of blocks) {
    const id = raw.match(/id: '([^']+)'/)?.[1]
    const youtubeId = raw.match(/youtubeId: '([^']+)'/)?.[1]
    const start = Number(raw.match(/start: ([0-9.]+)/)?.[1])
    const themeName = raw.match(/themeName: ("(?:\\.|[^"])*"|'(?:\\.|[^'])*')/)?.[1]
    if (id && youtubeId && Number.isFinite(start)) {
      themes.push({ id, youtubeId, start, themeName })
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
      } else if (bits === 32) {
        for (let i = offset; i + 4 <= offset + size; i += 4 * channels) {
          samples.push(buf.readFloatLE(i))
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

function highPass(samples, rate, freq = 300) {
  const a = 1 / (1 + (2 * Math.PI * freq) / rate)
  let prevX = 0
  let prevY = 0
  const out = new Array(samples.length)
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i]
    const y = a * (prevY + x - prevX)
    prevX = x
    prevY = y
    out[i] = y
  }
  return out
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

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] || 0
}

function firstSustained(rms, hop, threshold, holdSec, skipSec = 0.1) {
  const skip = Math.ceil(skipSec / hop)
  const need = Math.max(2, Math.round(holdSec / hop))
  for (let i = skip; i <= rms.length - need; i++) {
    let ok = true
    for (let j = 0; j < need; j++) {
      if (rms[i + j] < (j === 0 ? threshold : threshold * 0.75)) {
        ok = false
        break
      }
    }
    if (ok) {
      let hit = i
      while (hit > skip && rms[hit - 1] >= threshold * 0.45) hit -= 1
      return Math.max(0, Number((hit * hop - 0.05).toFixed(1)))
    }
  }
  return null
}

function firstNoticeableNote(samples, rate) {
  const hop = 0.05
  const win = Math.max(1, Math.floor(rate * hop))
  const raw = rmsWindows(samples, win)
  const hp = rmsWindows(highPass(samples, rate), win)
  const hpOnset =
    firstSustained(
      hp,
      hop,
      Math.max(0.017, Math.min(0.024, percentile(hp, 0.9) * 0.33)),
      0.15,
    ) ?? 0.4
  const rawOnset = firstSustained(
    raw,
    hop,
    Math.max(0.01, Math.min(0.018, percentile(raw, 0.9) * 0.14)),
    0.35,
  )
  const earlyUntil = Math.min(raw.length, Math.ceil(3 / hop))
  let rawEarlyMax = 0
  for (let i = Math.ceil(0.15 / hop); i < earlyUntil; i++) rawEarlyMax = Math.max(rawEarlyMax, raw[i] || 0)
  // Quiet piano/guitar already playing should not wait for a later swell.
  if (hpOnset >= 8 && rawEarlyMax >= 0.018 && rawOnset != null && rawOnset < 4) {
    return rawOnset
  }
  return hpOnset
}

async function fetchClip(youtubeId) {
  const wav = path.join(tmp, `${youtubeId}.wav`)
  if (!existsSync(wav)) {
    const media = path.join(tmp, youtubeId)
    await exec(
      ytdlp,
      [
        '-f',
        'bestaudio[ext=m4a]/bestaudio/worstaudio',
        '--no-playlist',
        '--no-warnings',
        '--ffmpeg-location',
        path.dirname(ffmpeg),
        '--download-sections',
        '*0-24',
        '-o',
        `${media}.%(ext)s`,
        `https://www.youtube.com/watch?v=${youtubeId}`,
      ],
      { windowsHide: true, timeout: 90000 },
    )
    const actual = readdirSync(tmp)
      .filter((name) => name.startsWith(youtubeId) && !name.endsWith('.wav'))
      .map((name) => path.join(tmp, name))[0]
    if (!actual) throw new Error('download missing')
    await exec(ffmpeg, ['-y', '-i', actual, '-ac', '1', '-ar', '22050', '-t', '22', wav], {
      windowsHide: true,
      timeout: 30000,
    })
    try {
      rmSync(actual)
    } catch {
      /* keep going */
    }
  }
  const { rate, samples } = readWavPcm(wav)
  return firstNoticeableNote(samples, rate)
}

const only = process.argv.slice(2)
const src = readFileSync(catalogPath, 'utf8')
const themes = parseThemes(src)
const split = themes.findIndex((theme) => theme.id === '24')
const targets = (split >= 0 ? themes.slice(split) : themes).filter((theme) =>
  only.length ? only.includes(theme.id) : true,
)
const outFile = path.join(tools, 'start-fixes.json')
const prior = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : []
const priorById = new Map(prior.map((item) => [item.id, item]))

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const results = []

async function measure(theme) {
  const cached = priorById.get(theme.id)
  if (cached && (cached.next != null || cached.error)) {
    results.push(cached)
    console.log(`${theme.id}\tSKIP\t${cached.next ?? cached.error}`)
    return
  }
  try {
    const start = await fetchClip(theme.youtubeId)
    results.push({ ...theme, next: start })
    console.log(`${theme.id}\t${theme.start}\t->\t${start}`)
  } catch (error) {
    const message = String(error?.stderr || error?.message || error)
      .trim()
      .split('\n')
      .at(-1)
    results.push({ ...theme, next: null, error: message })
    console.log(`${theme.id}\tERR\t${message}`)
  }
  writeFileSync(outFile, JSON.stringify([...prior.filter((item) => !results.some((r) => r.id === item.id)), ...results], null, 2))
  await sleep(250)
}

for (const theme of targets) {
  await measure(theme)
}

writeFileSync(outFile, JSON.stringify(results, null, 2))
const ok = results.filter((item) => item.next != null).length
const failed = results.length - ok
console.log(`DONE measured=${ok} failed=${failed}`)

if (!only.length) {
  let next = src
  for (const item of results) {
    if (item.next == null || item.next === item.start) continue
    const pattern = new RegExp(
      `(id: '${item.id}',[\\s\\S]*?youtubeId: '${item.youtubeId}',\\s*start: )${String(item.start).replace('.', '\\.')}`,
    )
    next = next.replace(pattern, `$1${item.next}`)
  }
  writeFileSync(catalogPath, next)
}
