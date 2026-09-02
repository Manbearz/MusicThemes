export const EMPTY = [0, 0, 0, 0, 0, 0]

export function cleanThemeId(value) {
  const id = String(value ?? '').trim()
  return /^[a-z0-9-]{1,64}$/i.test(id) ? id : ''
}

export function cleanBucket(value) {
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 && n <= 5 ? n : -1
}

export function asDist(value) {
  const next = EMPTY.slice()
  if (!Array.isArray(value)) return next
  for (let i = 0; i < next.length; i += 1) {
    const n = Number(value[i])
    next[i] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  }
  return next
}

export function addVote(dist, bucket) {
  const next = asDist(dist)
  next[bucket] += 1
  return next
}

export function json(data, status = 200) {
  return {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type',
    },
    body: JSON.stringify(data),
  }
}
