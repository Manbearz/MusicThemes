import { addVote, asDist, cleanBucket, cleanThemeId, json } from '../../server/stats-core.mjs'

function reply(out) {
  return new Response(out.status === 204 ? null : out.body, {
    status: out.status,
    headers: out.headers,
  })
}

export async function onRequest(context) {
  const { request, env } = context
  if (request.method === 'OPTIONS') return reply(json({}, 204))

  const store = env.STATS
  if (!store) return reply(json({ error: 'store' }, 500))

  if (request.method === 'GET') {
    const themeId = cleanThemeId(new URL(request.url).searchParams.get('theme'))
    if (!themeId) return reply(json({ error: 'theme' }, 400))
    const raw = await store.get(themeId, { type: 'json' })
    return reply(json({ dist: asDist(raw) }))
  }

  if (request.method === 'POST') {
    let body = {}
    try {
      body = await request.json()
    } catch {
      body = {}
    }
    const themeId = cleanThemeId(body.themeId)
    const bucket = cleanBucket(body.bucket)
    if (!themeId || bucket < 0) return reply(json({ error: 'body' }, 400))
    const raw = await store.get(themeId, { type: 'json' })
    const dist = addVote(raw, bucket)
    await store.put(themeId, JSON.stringify(dist))
    return reply(json({ dist }))
  }

  return reply(json({ error: 'method' }, 405))
}
