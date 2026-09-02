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

export function clipFileName(videoId: string, start: number): string {
  const rounded = Math.max(0, Math.min(36000, Math.round(start * 10) / 10))
  return `${videoId}_${String(rounded).replace('.', 'p')}.mp3`
}

export function savedClipUrl(videoId: string, start: number): string {
  return `/clips/${clipFileName(videoId, start)}`
}

export function localClipUrl(videoId: string, start: number): string {
  return `/api/clip/${encodeURIComponent(videoId)}?start=${encodeURIComponent(String(start))}`
}
