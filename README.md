# HearSay

A daily and unlimited audio guessing game built with React, TypeScript and Vite.

## Local development

```sh
npm ci --prefix MusicThemes
npm run dev --prefix MusicThemes
```

Open http://localhost:5273. Build with `npm run build --prefix MusicThemes` and lint with `npm run lint --prefix MusicThemes`.

## Vercel

Import this repository with the **repository root** as the project root. The root `vercel.json` installs and builds the app in `MusicThemes` and serves `MusicThemes/dist`. The root `api/stats.ts` proxies community scores.

Set `HEARSAY_STATS_URL` to the HTTPS URL of your deployed stats worker. Without it the game still plays, but community scores are unavailable. The worker in `MusicThemes/workers/stats.js` expects a Cloudflare KV binding named `STATS`; see `MusicThemes/wrangler.toml` for the placeholder namespace ID. Configure the binding and deploy the worker before setting the Vercel variable.

The game uses YouTube embeds when no saved clip is available. Embedding can be unavailable for individual videos or browsers. Optional `VITE_CLIP_BASE` points to a host serving authorized MP3 clips named `VIDEOID_START.mp3` (decimal points in START become `p`). The app does not include the clip library in its production build.

If you choose `MusicThemes` as the Vercel project root instead, its own Vercel configuration and API route support that layout. Set the same environment variable in that project.
