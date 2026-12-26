export {}

declare global {
  interface Window {
    YT?: typeof YT
    onYouTubeIframeAPIReady?: () => void
  }

  namespace YT {
    const PlayerState: {
      UNSTARTED: -1
      ENDED: 0
      PLAYING: 1
      PAUSED: 2
      BUFFERING: 3
      CUED: 5
    }

    class Player {
      constructor(element: string | HTMLElement, options: PlayerOptions)
      playVideo(): void
      pauseVideo(): void
      stopVideo(): void
      seekTo(seconds: number, allowSeekAhead: boolean): void
      seekTo(seconds: number, allowSeekAhead: boolean): void
      getCurrentTime(): number
      getPlayerState(): number
      mute(): void
      unMute(): void
      setVolume(volume: number): void
      getVolume(): number
      loadVideoById(opts: {
        videoId: string
        startSeconds?: number
        endSeconds?: number
      }): void
      destroy(): void
      getIframe(): HTMLIFrameElement
    }

    interface PlayerOptions {
      videoId?: string
      width?: string | number
      height?: string | number
      host?: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: (event: { target: Player }) => void
        onStateChange?: (event: { data: number; target: Player }) => void
        onError?: (event: { data: number; target: Player }) => void
      }
    }
  }
}
