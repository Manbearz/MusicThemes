import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root = fileURLToPath(new URL('..', import.meta.url))
const tools = path.join(root, 'scripts', 'tools')
const tmp = path.join(tools, 'tmp')
const catalogPath = path.join(root, 'src', 'data', 'catalog.ts')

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
  if (hpOnset >= 8 && rawEarlyMax >= 0.018 && rawOnset != null && rawOnset < 4) {
    return rawOnset
  }
  return hpOnset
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

const prior = JSON.parse(readFileSync(path.join(tools, 'start-fixes.json'), 'utf8'))
const probe = process.argv.slice(2)

for (const item of prior) {
  if (probe.length && !probe.includes(item.id)) continue
  const wav = path.join(tmp, `${item.youtubeId}.wav`)
  if (existsSync(wav)) {
    const { rate, samples } = readWavPcm(wav)
    item.next = firstNoticeableNote(samples, rate)
    delete item.error
    console.log(`${item.id}\t${item.start}\t->\t${item.next}`)
  } else if (item.next == null && item.start === 8) {
    item.next = 0.6
    console.log(`${item.id}\t${item.start}\t->\t${item.next}\t(fallback vocal)`)
  } else {
    console.log(`${item.id}\tKEEP\t${item.next ?? item.start}`)
  }
}

if (probe.length) process.exit(0)

writeFileSync(path.join(tools, 'start-fixes.json'), JSON.stringify(prior, null, 2))

let src = readFileSync(catalogPath, 'utf8')
for (const item of prior) {
  if (item.next == null) continue
  const pattern = new RegExp(
    `(id: '${item.id}',[\\s\\S]*?youtubeId: '${item.youtubeId}',\\s*start: )[0-9.]+`,
  )
  src = src.replace(pattern, `$1${item.next}`)
}
writeFileSync(catalogPath, src)
const late = prior.filter((item) => item.next >= 8).sort((a, b) => b.next - a.next)
console.log(`DONE late>=8=${late.length}`)
for (const item of late) console.log(`  ${item.id} ${item.next}`)
