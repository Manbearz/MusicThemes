import { createReadStream, existsSync, statSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { cleanStart, clipDir, clipOnDisk, ensureClip } from './clip-core.mjs'

function cleanId(value) {
  return /^[A-Za-z0-9_-]{11}$/.test(value ?? '') ? value : ''
}

async function handle(req, res) {
  const url = new URL(req.url ?? '/', 'http://local')
  const id = cleanId(url.pathname.replace(/^\/api\/clip\/?/, ''))
  if (!id) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('bad clip id')
    return
  }

  const start = cleanStart(url.searchParams.get('start'))
  if (req.method === 'HEAD') {
    if (clipOnDisk(id, start)) {
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
      })
      res.end()
      return
    }
    res.writeHead(404)
    res.end()
    return
  }

  try {
    const file = await ensureClip(id, start)
    const size = (await stat(file)).size
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(size),
      'Cache-Control': 'public, max-age=86400',
      'Accept-Ranges': 'bytes',
    })
    createReadStream(file).pipe(res)
  } catch (error) {
    console.error(`[hearsay-clip] ${id}:`, error)
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('clip failed')
    } else {
      res.destroy()
    }
  }
}

function missingClip404(req, res, next) {
  const pathName = decodeURIComponent((req.url ?? '').split('?')[0] ?? '')
  if (!pathName.startsWith('/clips/') || !pathName.endsWith('.mp3')) {
    next()
    return
  }
  const name = path.basename(pathName)
  if (!/^[A-Za-z0-9_.-]+\.mp3$/.test(name)) {
    res.writeHead(400)
    res.end()
    return
  }
  const file = path.join(clipDir, name)
  if (existsSync(file) && statSync(file).size > 1000) {
    next()
    return
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('missing clip')
}

export function hearsayClipPlugin() {
  const middleware = (req, res, next) => {
    const pathName = (req.url ?? '').split('?')[0]
    if (!pathName.startsWith('/api/clip/')) {
      next()
      return
    }
    void handle(req, res)
  }

  return {
    name: 'hearsay-clip',
    configureServer(server) {
      server.middlewares.use(missingClip404)
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(missingClip404)
      server.middlewares.use(middleware)
    },
  }
}
