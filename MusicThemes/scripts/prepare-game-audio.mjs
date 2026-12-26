import { execFile } from 'node:child_process'
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const exec = promisify(execFile)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'public', 'clips')
const output = path.join(root, 'public', 'game-audio')
const ffmpeg = process.env.FFMPEG_PATH || path.join(root, 'scripts', 'tools', 'node_modules', 'ffmpeg-static', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg')
const catalog = await readFile(path.join(root, 'src', 'data', 'catalog.ts'), 'utf8')
const entries = [...catalog.matchAll(/\{\s*id: '([^']+)',\s*category: '([^']+)',[\s\S]*?youtubeId: '([A-Za-z0-9_-]{11})',\s*start: ([0-9.]+)/g)]
const available = new Set(await readdir(source))
await mkdir(output, { recursive: true })
const jobs = entries.map(([, id, category, videoId, start]) => ({
  id, category, file: videoId + '_' + String(Number(start)).replace('.', 'p') + '.mp3',
})).filter(({ file }) => available.has(file))

let index = 0
const prepared = []
const failures = []
async function worker() {
  while (index < jobs.length) {
    const job = jobs[index++]
    try {
      const existing = await stat(path.join(output, job.file)).catch(() => null)
      if (!existing || existing.size < 1000) await exec(ffmpeg, ['-nostdin', '-v', 'error', '-y', '-i', path.join(source, job.file),
        '-t', '15.25', '-ac', '1', '-ar', '32000', '-b:a', '48k', '-map_metadata', '-1',
        path.join(output, job.file)], { timeout: 60000, windowsHide: true })
      if ((await stat(path.join(output, job.file))).size < 1000) throw new Error('empty output')
      prepared.push(job.id)
    } catch (error) {
      failures.push(job.id + ': ' + error.message)
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker))
if (failures.length) console.warn('Excluded invalid source clips: ' + failures.join('; '))
prepared.sort()
await writeFile(path.join(root, 'src', 'data', 'playable-audio.ts'),
  '// Generated from existing local clips by scripts/prepare-game-audio.mjs.\n' +
  'export const PLAYABLE_AUDIO_IDS = new Set<string>(' + JSON.stringify(prepared, null, 2) + ')\n')
const ready = new Set(prepared)
const missing = entries.filter(([, id]) => !ready.has(id)).map(([, id, category, videoId, start]) => ({
  id, category, sourceFile: videoId + '_' + String(Number(start)).replace('.', 'p') + '.mp3',
}))
await writeFile(path.join(root, 'scripts', 'missing-game-audio.json'), JSON.stringify(missing, null, 2) + '\n')
console.log('Prepared ' + prepared.length + ' of ' + entries.length + ' catalog entries. ' +
  (entries.length - prepared.length) + ' have no matching local source clip.')
