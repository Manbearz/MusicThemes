/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_HEARSAY_STATS_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
