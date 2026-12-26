import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const catalog = await readFile(path.join(root, 'src', 'data', 'catalog.ts'), 'utf8')
const manifest = await readFile(path.join(root, 'src', 'data', 'playable-audio.ts'), 'utf8')
const ids = new Set(JSON.parse(manifest.slice(manifest.indexOf('new Set<string>(') + 'new Set<string>('.length, manifest.lastIndexOf(')'))))
const counts = {}
for (const [, id, category, videoId, start] of catalog.matchAll(/\{\s*id: '([^']+)',\s*category: '([^']+)',[\s\S]*?youtubeId: '([A-Za-z0-9_-]{11})',\s*start: ([0-9.]+)/g)) {
  if (!ids.delete(id)) continue
  const file = videoId + '_' + String(Number(start)).replace('.', 'p') + '.mp3'
  const info = await stat(path.join(root, 'public', 'game-audio', file)).catch(() => null)
  if (!info?.isFile() || info.size < 1000) throw new Error('Missing audio for ' + id)
  counts[category] = (counts[category] || 0) + 1
}
if (ids.size) throw new Error('Unknown audio IDs in manifest: ' + [...ids].join(', '))
for (const category of ['tv', 'anime', 'movie', 'game', 'jingle', 'music']) {
  if (!counts[category]) throw new Error('No playable audio in ' + category)
}
console.log('Verified game audio:', counts)
