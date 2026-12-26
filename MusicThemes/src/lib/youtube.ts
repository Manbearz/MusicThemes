let loading: Promise<void> | null = null

function apiReady(): boolean {
  return Boolean(window.YT?.Player)
}

export function loadYouTubeAPI(): Promise<void> {
  if (apiReady()) return Promise.resolve()
  if (loading) return loading

  loading = new Promise((resolve, reject) => {
    const finish = () => {
      window.clearTimeout(timer)
      resolve()
    }

    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      finish()
    }

    if (!document.getElementById('yt-iframe-api')) {
      const script = document.createElement('script')
      script.id = 'yt-iframe-api'
      script.src = 'https://www.youtube.com/iframe_api'
      script.onerror = () => {
        loading = null
        script.remove()
        window.clearTimeout(timer)
        reject(new Error('YouTube API failed to load'))
      }
      document.head.appendChild(script)
    }

    const timer = window.setTimeout(() => {
      if (apiReady()) {
        finish()
        return
      }
      loading = null
      document.getElementById('yt-iframe-api')?.remove()
      reject(new Error('YouTube API timed out'))
    }, 15000)

    if (apiReady()) finish()
  })

  return loading
}

function hostIsIp(hostname: string): boolean {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) || hostname.includes(':')
}

/** YouTube rejects IFrame API embeds when origin is a LAN IP. */
export function youtubePlayerVars(): Record<string, string | number> {
  const vars: Record<string, string | number> = {
    autoplay: 0,
    playsinline: 1,
    enablejsapi: 1,
  }
  if (typeof window === 'undefined' || hostIsIp(window.location.hostname)) return vars
  vars.origin = window.location.origin
  vars.widget_referrer = window.location.href
  return vars
}

export function pageHostIsIp(): boolean {
  return typeof window !== 'undefined' && hostIsIp(window.location.hostname)
}

/** YouTube embeds fail on LAN IPs and machine names. Play a local clip instead. */
export function pageNeedsLocalClip(): boolean {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host !== 'localhost' && host !== '127.0.0.1' && host !== '[::1]'
}

/** Public HTTPS hosts (Vercel, custom domains) can use the official YouTube player. */
export function canUseYouTubeEmbed(): boolean {
  if (typeof window === 'undefined') return false
  return !hostIsIp(window.location.hostname)
}

export function clipSources(videoId: string, start: number): string[] {
  const files = [savedClipUrl(videoId, start)]
  if (import.meta.env.DEV) files.push(localClipUrl(videoId, start))
  return files
}

const clipProbe = new Map<string, Promise<boolean>>()

/** True when the baked MP3 is already on disk / CDN. Cached so Home can warm today's clips. */
export function probeSavedClip(videoId: string, start: number): Promise<boolean> {
  const url = savedClipUrl(videoId, start)
  const existing = clipProbe.get(url)
  if (existing) return existing
  const pending = fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(6000) })
    .then((res) => {
      if (res.ok) return true
      if (res.status === 405 || res.status === 501) {
        return fetch(url, { method: 'GET', headers: { Range: 'bytes=0-1' }, signal: AbortSignal.timeout(6000) }).then((getRes) => getRes.ok)
      }
      return false
    })
    .catch(() => false)
  clipProbe.set(url, pending)
  void pending.then((saved) => {
    if (!saved && clipProbe.get(url) === pending) clipProbe.delete(url)
  })
  return pending
}

/** Bake the clip in the background so the next visit can use the local MP3. */
export function warmLocalClip(videoId: string, start: number): void {
  if (!import.meta.env.DEV) return
  void fetch(localClipUrl(videoId, start)).catch(() => undefined)
}

export function clipFileName(videoId: string, start: number): string {
  const rounded = Math.max(0, Math.min(36000, Math.round(start * 10) / 10))
  return `${videoId}_${String(rounded).replace('.', 'p')}.mp3`
}

export function savedClipUrl(videoId: string, start: number): string {
  const base = (import.meta.env.VITE_CLIP_BASE as string | undefined)?.replace(/\/$/, '')
  const name = clipFileName(videoId, start)
  return base ? `${base}/${name}` : `/clips/${name}`
}

/** Set iframe.src during the play click so autoplay is allowed inside a Wix/site embed. */
/** Parent Wix iframe and our YouTube iframe both need this or the editor stays muted. */
export const EMBED_MEDIA_ALLOW =
  'autoplay; encrypted-media; fullscreen; clipboard-write; microphone; midi'

/** Start the clip clock when YouTube reports playing. Do not fake-start after a delay — that lets audio run long. */
export function watchYouTubePlaying(
  frame: HTMLIFrameElement,
  onPlaying: () => void,
  onGiveUp?: () => void,
): () => void {
  let done = false
  const finish = (fn: () => void) => {
    if (done) return
    done = true
    cleanup()
    fn()
  }

  const onMessage = (event: MessageEvent) => {
    if (done || event.source !== frame.contentWindow) return
    let payload: unknown = event.data
    if (typeof payload === 'string') {
      try {
        payload = JSON.parse(payload) as unknown
      } catch {
        return
      }
    }
    if (!payload || typeof payload !== 'object') return
    const data = payload as { event?: string; info?: unknown }
    const info = data.info
    const state =
      data.event === 'onStateChange' && typeof info === 'number'
        ? info
        : info && typeof info === 'object' && 'playerState' in info
          ? Number((info as { playerState: number }).playerState)
          : Number.NaN
    if (state === 1) finish(onPlaying)
  }

  window.addEventListener('message', onMessage)
  const ping = window.setInterval(() => {
    try {
      frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), '*')
    } catch {
      /* iframe not ready */
    }
  }, 200)
  const giveUp = window.setTimeout(() => finish(() => onGiveUp?.()), 4000)

  function cleanup() {
    window.removeEventListener('message', onMessage)
    window.clearInterval(ping)
    window.clearTimeout(giveUp)
  }

  return () => {
    done = true
    cleanup()
  }
}

export function youtubeEmbedUrl(
  videoId: string,
  start: number,
  autoplay: boolean,
  extra?: { duration?: number; mute?: boolean },
): string {
  const startSec = Math.max(0, Math.floor(start))
  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    mute: extra?.mute ? '1' : '0',
    start: String(startSec),
    playsinline: '1',
    controls: '0',
    rel: '0',
    modestbranding: '1',
    disablekb: '1',
    fs: '0',
    iv_load_policy: '3',
    enablejsapi: '1',
  })
  if (extra?.duration != null && extra.duration > 0) {
    params.set('end', String(Math.max(startSec + 1, Math.ceil(start + extra.duration))))
  }
  if (typeof window !== 'undefined' && !hostIsIp(window.location.hostname)) {
    params.set('origin', window.location.origin)
  }
  return `https://www.youtube.com/embed/${videoId}?${params}`
}

/** Visible result-screen embed: autoplay from the clip start with no end cap. */
export function youtubeResultEmbedUrl(videoId: string, start: number): string {
  const params = new URLSearchParams({
    autoplay: '1',
    mute: '0',
    start: String(Math.max(0, Math.floor(start))),
    playsinline: '1',
    controls: '1',
    rel: '0',
    modestbranding: '1',
    fs: '1',
    iv_load_policy: '3',
    enablejsapi: '1',
  })
  if (typeof window !== 'undefined' && !hostIsIp(window.location.hostname)) {
    params.set('origin', window.location.origin)
  }
  return `https://www.youtube.com/embed/${videoId}?${params}`
}

/** Listen for YouTube player states until cleanup. 0 ended, 1 playing. */
export function watchYouTubeState(
  frame: HTMLIFrameElement,
  onState: (state: number) => void,
): () => void {
  const onMessage = (event: MessageEvent) => {
    if (event.source !== frame.contentWindow) return
    let payload: unknown = event.data
    if (typeof payload === 'string') {
      try {
        payload = JSON.parse(payload) as unknown
      } catch {
        return
      }
    }
    if (!payload || typeof payload !== 'object') return
    const data = payload as { event?: string; info?: unknown }
    const info = data.info
    const state =
      data.event === 'onStateChange' && typeof info === 'number'
        ? info
        : info && typeof info === 'object' && 'playerState' in info
          ? Number((info as { playerState: number }).playerState)
          : Number.NaN
    if (Number.isFinite(state)) onState(state)
  }

  window.addEventListener('message', onMessage)
  const ping = window.setInterval(() => {
    try {
      frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), '*')
    } catch {
      /* iframe not ready */
    }
  }, 400)

  return () => {
    window.removeEventListener('message', onMessage)
    window.clearInterval(ping)
  }
}

export function commandYouTube(frame: HTMLIFrameElement, func: string, args: unknown[] = []) {
  try {
    frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*')
  } catch {
    /* iframe not ready */
  }
}

export function pageIsEmbedded(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}

export function pageInWixShell(): boolean {
  if (typeof window === 'undefined') return false
  const hay = `${document.referrer} ${window.location.ancestorOrigins?.[0] ?? ''}`
  return /wix\.com|wixsite\.com/i.test(hay)
}

export function localClipUrl(videoId: string, start: number): string {
  return `/api/clip/${encodeURIComponent(videoId)}?start=${encodeURIComponent(String(start))}`
}
