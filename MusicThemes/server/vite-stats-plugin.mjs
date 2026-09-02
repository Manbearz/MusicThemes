import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { addVote, asDist, cleanBucket, cleanThemeId, json } from './stats-core.mjs'

const FILE = path.resolve('data/stats.json')

async function loadAll() {
  try {
    return JSON.parse(await readFile(FILE, 'utf8'))
  } catch {
    return {}
  }
}

async function saveAll(all) {
  await mkdir(path.dirname(FILE), { recursive: true })
  await writeFile(FILE, JSON.stringify(all))
}

async function handle(req, res) {
  if (req.method === 'OPTIONS') {
    const out = json({})
    res.writeHead(204, out.headers)
    res.end()
    return
  }

  const url = new URL(req.url, 'http://local')
  if (req.method === 'GET') {
    const themeId = cleanThemeId(url.searchParams.get('theme'))
    if (!themeId) {
      const out = json({ error: 'theme' }, 400)
      res.writeHead(out.status, out.headers)
      res.end(out.body)
      return
    }
    const all = await loadAll()
    const out = json({ dist: asDist(all[themeId]) })
    res.writeHead(out.status, out.headers)
    res.end(out.body)
    return
  }

  if (req.method === 'POST') {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    let body = {}
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
    } catch {
      body = {}
    }
    const themeId = cleanThemeId(body.themeId)
    const bucket = cleanBucket(body.bucket)
    if (!themeId || bucket < 0) {
      const out = json({ error: 'body' }, 400)
      res.writeHead(out.status, out.headers)
      res.end(out.body)
      return
    }
    const all = await loadAll()
    const dist = addVote(all[themeId], bucket)
    all[themeId] = dist
    await saveAll(all)
    const out = json({ dist })
    res.writeHead(out.status, out.headers)
    res.end(out.body)
    return
  }

  res.writeHead(405)
  res.end()
}

export function hearsayStatsPlugin() {
  return {
    name: 'hearsay-stats',
    configureServer(server) {
      server.middlewares.use('/api/stats', (req, res) => {
        void handle(req, res)
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/stats', (req, res) => {
        void handle(req, res)
      })
    },
  }
}
