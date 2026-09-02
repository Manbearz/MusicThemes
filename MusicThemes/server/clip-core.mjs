import { execFile } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { mkdir, rename, stat, unlink } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const exec = promisify(execFile)
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ytdlp = path.join(root, 'scripts', 'tools', 'yt-dlp.exe')
const ffmpeg = path.join(root, 'scripts', 'tools', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
const rawDir = path.join(root, '.clip-cache', 'raw')
export const clipDir = path.join(root, 'public', 'clips')
const inflight = new Map()
const execOpts = { timeout: 60000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 }

let cookieArgs = undefined

export function cleanStart(value) {
  const start = Number(value)
  if (!Number.isFinite(start)) return 0
  return Math.max(0, Math.min(36000, Math.round(start * 10) / 10))
}

export function clipFileName(id, start) {
  return `${id}_${String(cleanStart(start)).replace('.', 'p')}.mp3`
}

export function clipFilePath(id, start) {
  return path.join(clipDir, clipFileName(id, start))
}

export function clipOnDisk(id, start) {
  const file = clipFilePath(id, start)
  if (existsSync(file) && statSync(file).size > 1000) return file
  const old = path.join(root, '.clip-cache', 'clips', clipFileName(id, start))
  if (existsSync(old) && statSync(old).size > 1000) {
    mkdirSync(clipDir, { recursive: true })
    copyFileSync(old, file)
    return file
  }
  return ''
}

async function resolveCookies() {
  if (cookieArgs !== undefined) return cookieArgs
  for (const browser of ['edge', 'chrome', 'firefox']) {
    try {
      await exec(
        ytdlp,
        [
          '--cookies-from-browser',
          browser,
          '-f',
          'bestaudio[abr<=128]/ba',
          '-g',
          '--no-warnings',
          '--no-playlist',
          'https://www.youtube.com/watch?v=eCemS3f-LDU',
        ],
        { ...execOpts, timeout: 40000 },
      )
      cookieArgs = ['--cookies-from-browser', browser]
      console.log(`[hearsay-clip] using ${browser} cookies`)
      return cookieArgs
    } catch {
      /* try the next browser */
    }
  }
  cookieArgs = []
  console.warn('[hearsay-clip] no browser cookies; YouTube may block downloads')
  return cookieArgs
}

async function ytdlpArgs(extra) {
  return [...(await resolveCookies()), ...extra]
}

function findRaw(id) {
  if (!existsSync(rawDir)) return ''
  const name = readdirSync(rawDir).find((file) => file.startsWith(`${id}.`))
  return name ? path.join(rawDir, name) : ''
}

async function mediaUrl(id) {
  const { stdout } = await exec(
    ytdlp,
    await ytdlpArgs([
      '-f',
      'bestaudio[abr<=128]/ba',
      '-g',
      '--no-warnings',
      '--no-playlist',
      `https://www.youtube.com/watch?v=${id}`,
    ]),
    execOpts,
  )
  const url = stdout
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .at(-1)
  if (!url) throw new Error('no media url')
  return url
}

async function encodeClip(input, start, part) {
  await exec(
    ffmpeg,
    ['-y', '-ss', String(start), '-t', '20', '-i', input, '-vn', '-c:a', 'libmp3lame', '-q:a', '6', '-f', 'mp3', part],
    { ...execOpts, timeout: 30000, maxBuffer: 2 * 1024 * 1024 },
  )
}

async function ensureRaw(id) {
  const existing = findRaw(id)
  if (existing && (await stat(existing)).size > 1000) return existing
  if (!existsSync(ytdlp)) throw new Error('yt-dlp is missing')
  await mkdir(rawDir, { recursive: true })
  await exec(
    ytdlp,
    await ytdlpArgs([
      '-f',
      'bestaudio[abr<=128]/ba/b',
      '-o',
      path.join(rawDir, `${id}.%(ext)s`),
      '--no-playlist',
      '--no-warnings',
      '--newline',
      `https://www.youtube.com/watch?v=${id}`,
    ]),
    { ...execOpts, timeout: 120000 },
  )
  const found = findRaw(id)
  if (!found) throw new Error('yt-dlp produced no audio')
  return found
}

export async function ensureClip(id, start) {
  start = cleanStart(start)
  const clipFile = clipFilePath(id, start)
  const cached = clipOnDisk(id, start)
  if (cached) return cached

  const key = clipFile
  if (!inflight.has(key)) {
    inflight.set(
      key,
      (async () => {
        if (!existsSync(ffmpeg)) throw new Error('ffmpeg is missing')
        await mkdir(clipDir, { recursive: true })
        const part = `${clipFile}.part.mp3`
        try {
          try {
            await encodeClip(await mediaUrl(id), start, part)
          } catch (error) {
            console.warn(`[hearsay-clip] ${id}: range clip failed, downloading`, error?.message ?? error)
            await encodeClip(await ensureRaw(id), start, part)
          }
          await rename(part, clipFile)
        } catch (error) {
          await unlink(part).catch(() => undefined)
          throw error
        }
      })().finally(() => inflight.delete(key)),
    )
  }

  await inflight.get(key)
  if (!existsSync(clipFile)) throw new Error('clip encode failed')
  return clipFile
}

export function parseCatalogClips() {
  const src = readFileSync(path.join(root, 'src', 'data', 'catalog.ts'), 'utf8')
  const clips = []
  const seen = new Set()
  const re = /youtubeId: '([A-Za-z0-9_-]{11})',\s*start: ([0-9.]+)/g
  for (const match of src.matchAll(re)) {
    const id = match[1]
    const start = cleanStart(match[2])
    const key = `${id}:${start}`
    if (seen.has(key)) continue
    seen.add(key)
    clips.push({ id, start })
  }
  return clips
}
