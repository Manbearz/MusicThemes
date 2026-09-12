import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const re =
  /\{\s*id:\s*(['"])([^'"]+)\1,\s*category:\s*(['"])([^'"]+)\3,\s*title:\s*(['"])((?:\\.|[^\\])*?)\5,\s*themeName:\s*(['"])((?:\\.|[^\\])*?)\7/g
const byCat = {}
let m
while ((m = re.exec(src))) {
  const cat = m[4]
  if (!byCat[cat]) byCat[cat] = { titles: [], artists: [] }
  byCat[cat].titles.push(m[6])
  byCat[cat].artists.push(m[8])
}
for (const [cat, info] of Object.entries(byCat)) {
  console.log('\n==', cat, info.titles.length)
  console.log([...new Set(info.titles)].sort().join(' | '))
}
