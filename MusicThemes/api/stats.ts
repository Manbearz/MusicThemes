type RequestLike = {
  method?: string
  query: Record<string, string | string[] | undefined>
  body?: unknown
}

type ResponseLike = {
  status: (status: number) => ResponseLike
  setHeader: (name: string, value: string) => void
  send: (body: string) => void
}

export default async function handler(req: RequestLike, res: ResponseLike) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).send('Method not allowed')
  }

  const upstream = process.env.HEARSAY_STATS_URL || process.env.VITE_HEARSAY_STATS_URL
  if (!upstream) return res.status(503).send('Stats service is not configured')

  try {
    const target = new URL(upstream)
    if (target.protocol !== 'https:') return res.status(503).send('Invalid stats service')
    const theme = req.query.theme
    if (typeof theme === 'string') target.searchParams.set('theme', theme)
    const response = await fetch(target, {
      method: req.method,
      headers: { 'content-type': 'application/json' },
      body: req.method === 'POST' ? JSON.stringify(req.body ?? {}) : undefined,
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    })
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    return res.status(response.status).send(await response.text())
  } catch {
    return res.status(502).send('Stats service unavailable')
  }
}
