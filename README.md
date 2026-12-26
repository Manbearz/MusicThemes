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

The guessing screen plays audio files only. It never displays video or track artwork. Answers appear after a correct guess or the final attempt.

For production sound, set `VITE_CLIP_BASE` in Vercel to the HTTPS base URL of a host containing audio you are authorized to serve. Rebuild after changing the variable. Files must be named `VIDEOID_START.mp3` with decimal points in START replaced by `p`. Each file should begin at the configured start and contain at least 15 seconds of audio. Allow your site origin to make HEAD requests if you use the clip checks.

Without `VITE_CLIP_BASE`, the app requests `/clips/VIDEOID_START.mp3`. Local files in `MusicThemes/public/clips` are ignored by Git and are not included in a GitHub deployment. Provide authorized files at that path during the build or use the hosted base URL. Missing files show an audio unavailable message.

If you choose `MusicThemes` as the Vercel project root instead, its own Vercel configuration and API route support that layout. Set the same environment variable in that project.
