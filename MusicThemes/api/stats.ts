import { json } from '../server/stats-core.mjs'

const UPSTREAM = process.env.HEARSAY_STATS_URL || process.env.VITE_HEARSAY_STATS_URL

function reply(out: { status: number; headers: Record<string, string>; body: string }) {
  return new Response(out.status === 204 ? null : out.body, {
    status: out.status,
    headers: out.headers,
  })
}

async function proxy(request: Request) {
  if (!UPSTREAM) return reply(json({ error: 'store' }, 501))
  const incoming = new URL(request.url)
  const target = new URL(UPSTREAM)
  incoming.searchParams.forEach((value, key) => {
    target.searchParams.set(key, value)
  })
  return fetch(target, {
    method: request.method,
    headers: { 'content-type': 'application/json' },
    body: request.method === 'POST' ? await request.text() : undefined,
  })
}

export function OPTIONS() {
  return reply(json({}, 204))
}

export function GET(request: Request) {
  return proxy(request)
}

export function POST(request: Request) {
  return proxy(request)
}
