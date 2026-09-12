import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { unofficialHit } from './wave100-filters.mjs'

const path = new URL('./found-wave100.json', import.meta.url)
if (!existsSync(path)) process.exit(0)
const found = JSON.parse(readFileSync(path, 'utf8'))

let cleared = 0
for (const row of Object.values(found)) {
  const hit = row?.hit
  if (!hit) continue
  if (unofficialHit(hit.author, hit.title, row.category)) {
    row.hit = null
    row.cleared = true
    cleared++
  }
}
writeFileSync(path, JSON.stringify(found, null, 2))
console.log('cleared unofficial hits', cleared)
