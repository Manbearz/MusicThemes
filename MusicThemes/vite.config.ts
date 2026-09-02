import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
// @ts-ignore
import { hearsayClipPlugin } from './server/vite-clip-plugin.mjs'
// @ts-ignore
import { hearsayStatsPlugin } from './server/vite-stats-plugin.mjs'

/** Dedicated HearSay port — not Vite's default 5173, so other local games stay put. */
const HEARSAY_PORT = 5273

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    hearsayStatsPlugin(),
    hearsayClipPlugin(),
  ],
  server: {
    host: true,
    port: HEARSAY_PORT,
    strictPort: true,
    open: false,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: HEARSAY_PORT,
    strictPort: true,
    open: false,
    allowedHosts: true,
  },
})
