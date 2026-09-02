import { readFileSync, writeFileSync } from 'node:fs'

const catalogPath = new URL('../src/data/catalog.ts', import.meta.url)
let catalog = readFileSync(catalogPath, 'utf8')
const generated = readFileSync(new URL('./generated-entries.ts.txt', import.meta.url), 'utf8')

const blocks = generated.split(/\n  \{\n/).slice(1).map((block) => `  {\n${block}`.replace(/\n+$/, ''))
const fresh = []
for (const block of blocks) {
  const id = block.match(/id: '([^']+)'/)?.[1]
  if (id && !catalog.includes(`id: '${id}'`)) fresh.push(block.trimEnd().replace(/,+$/, ','))
}

if (!fresh.length) {
  console.log('nothing new to merge')
  process.exit(0)
}

const marker = '\n]\n\nexport function themesFor'
if (!catalog.includes(marker)) throw new Error('catalog marker not found')
catalog = catalog.replace(marker, `\n${fresh.join('\n')}\n]\n\nexport function themesFor`)
writeFileSync(catalogPath, catalog)
console.log('merged', fresh.length)
