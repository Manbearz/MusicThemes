import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const genPath = new URL('./generated-wave100.ts.txt', import.meta.url)
if (!existsSync(genPath)) {
  console.error('run generate-wave100.mjs first')
  process.exit(1)
}

const generated = readFileSync(genPath, 'utf8').trim()
if (!generated) {
  console.error('generated file empty')
  process.exit(1)
}

const catalogPath = new URL('../src/data/catalog.ts', import.meta.url)
const src = readFileSync(catalogPath, 'utf8')
const marker = ']\n\nexport function themesFor'
if (!src.includes(marker)) {
  console.error('catalog marker not found')
  process.exit(1)
}
const existingIds = new Set([...src.matchAll(/^\s*id: ['"]([^'"]+)['"]/gm)].map((m) => m[1]))
const blocks = [...generated.matchAll(/\{\s*id: '([^']+)'[\s\S]*?\n  \},/g)]
const fresh = []
for (const match of blocks) {
  if (!existingIds.has(match[1])) fresh.push(match[0])
}
if (fresh.length === 0) {
  console.log('no new entries to append')
  process.exit(0)
}

const next = src.replace(marker, `${fresh.join('\n')}\n${marker}`)
writeFileSync(catalogPath, next)
console.log(`appended ${fresh.length} wave100 entries to catalog.ts`)
