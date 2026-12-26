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

The repository includes prepared audio in `MusicThemes/public/game-audio` for 942 playable entries. The production build checks every playable entry has a file. The game selects only entries with prepared audio, including for daily puzzles. The remaining 243 catalog entries stay available as guesses and can be made playable when matching authorized source clips are supplied.

To prepare additional clips, place authorized, already trimmed MP3 files in `MusicThemes/public/clips` using the existing `VIDEOID_START.mp3` naming convention, with decimal points replaced by `p`. Run `node MusicThemes/scripts/prepare-game-audio.mjs` with FFmpeg available. Set `FFMPEG_PATH` to its executable if needed. Commit the generated audio and manifest with the code. The source clips folder remains excluded from Git.

The game displays no video or artwork while guessing. Playback requires the user to press Play. The prepared audio is served from the same origin as the game.

If you choose `MusicThemes` as the Vercel project root instead, its own Vercel configuration and API route support that layout. Set the same environment variable in that project.
