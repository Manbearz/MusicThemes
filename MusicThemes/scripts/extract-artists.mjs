import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const re =
  /\{\s*id:\s*(['"])([^'"]+)\1[\s\S]*?category:\s*(['"])([^'"]+)\3[\s\S]*?title:\s*(['"])((?:\\.|[^\\])*?)\5[\s\S]*?themeName:\s*(['"])((?:\\.|[^\\])*?)\7[\s\S]*?youtubeId:\s*(['"])([^'"]+)\9/g
const artists = new Set()
const ids = new Set()
let m
while ((m = re.exec(src))) {
  if (m[4] === 'music') artists.add(m[8])
  ids.add(m[10])
}
console.log('music artists', [...artists].sort().join(' | '))
console.log('youtube ids', ids.size)
