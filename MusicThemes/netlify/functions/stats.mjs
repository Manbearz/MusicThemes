import { getStore } from '@netlify/blobs'
import { addVote, asDist, cleanBucket, cleanThemeId, json } from '../../server/stats-core.mjs'

function reply(out) {
  return {
    statusCode: out.status,
    headers: out.headers,
    body: out.body,
  }
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return reply(json({}, 204))

  try {
    const store = getStore('hearsay-stats')

    if (event.httpMethod === 'GET') {
      const themeId = cleanThemeId(event.queryStringParameters?.theme)
      if (!themeId) return reply(json({ error: 'theme' }, 400))
      const raw = await store.get(themeId, { type: 'json' })
      return reply(json({ dist: asDist(raw) }))
    }

    if (event.httpMethod === 'POST') {
      let body = {}
      try {
        body = JSON.parse(event.body || '{}')
      } catch {
        body = {}
      }
      const themeId = cleanThemeId(body.themeId)
      const bucket = cleanBucket(body.bucket)
      if (!themeId || bucket < 0) return reply(json({ error: 'body' }, 400))
      const raw = await store.get(themeId, { type: 'json' })
      const dist = addVote(raw, bucket)
      await store.setJSON(themeId, dist)
      return reply(json({ dist }))
    }
  } catch {
    return reply(json({ error: 'store' }, 500))
  }

  return reply(json({ error: 'method' }, 405))
}
