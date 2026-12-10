# For Ninuci

The homepage is an 82-second Canvas film for Ninuci. **Begin** starts the looping soundtrack and reveals a portrait in colored characters. The camera moves through her brown eye into a violet word-heart. Its words scatter into seeds that grow into a garden. Five flowers open into photographs as the camera moves between them. The last flower’s light becomes a point on Earth as the camera accelerates into space. Two luminous stars spiral around each other before colliding. The scattered stars trace the final line across a dense star field.

Pause, skip, replay, or jump to a scene using the chapter markers. Once started, the soundtrack keeps looping while the homepage is open, including on the final message. Mute controls the volume. Reduced-motion mode presents the same journey as stills, including each photograph.

The home film is public, statically rendered, and runs in the browser with local assets. The four archived versions require a password. After unlock, the browser can load the archives for two hours.

## Somewhere, only us.

An interactive, five-chapter keepsake for Ninuci, built with Next.js and React. It runs in the browser after the server checks archive access.

The experience opens with a personal record player. **Turn the music on** starts the supplied _Always Forever_ by Cults; a second press enters the world. A quieter entrance is also available. Playback continues across chapters, with a prominent sound control in the header.

1. **The invitation:** a floating photo collage and a doorway into the world.
2. **The memory sky:** a rotating photo sphere. Drag it in two dimensions, use the arrow controls, or open any photograph.
3. **A little light:** brush across a faded photograph to develop it. A button provides the same reveal without drawing.
4. **The little things:** handmade objects form a constellation as they are discovered. Trace between them with a mouse, or open each one.
5. **A little closer:** move the two stars together, directly or with the slider. The scene becomes a night sky of photographs, with a keepsake note preserving the original Georgian letter.

The sky responds to the music when Web Audio is available. Audio playback works without visual analysis. Canvas effects are bounded, pause in background tabs, and respect reduced motion; scene transitions have a motion-free fallback. Dialogs support Escape, arrow keys, and focus restoration.

## Archive URLs

Choose **Past Versions** from the header or open an archive URL. A direct visit without a session opens the password prompt on the homepage. Each archive offers **Back to now**.

- **Flowers**: `/versions/flowers` — `9f5a161e580aebf483009a800e5921eb2f474539`
- **Girlfriend’s day**: `/versions/girlfriends-day` — `ac1af7a4cad362bd47a10180d6c985646fff22c9`
- **Our little story**: `/versions/our-little-story` — `82a91ab6b09078ec638840dd833086b7e84fa048` (`grammar mistake fix`)
- **Somewhere, only us.**: `/versions/somewhere-only-us` — `ac34f91b6181ffcb2cf4fa3cf24d7549f43f8bb2` (`version navigation`)

Each archive has its original design, text, images, and music, plus a **Back to now** link. The original Girlfriend’s day password and puzzle are preserved. The archived Flowers form is a local preview and sends nothing.

The first three snapshots live in `legacy/` and the record-player archive uses `components/universe/`. The authenticated media route serves their archive-only files from `archive-media/`. The home film uses five of the record-player photos directly from `public/`. See [archive notes](legacy/README.md) for provenance.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. To unlock the archives locally, copy `.env.example` to `.env.local` and set both values.

## Edit

- `app/(present)/`: the film's page and root document.
- `components/film/timeline.ts` contains the shot times and final message. The star paths and line breaks for the message are in `afterlight/constellation.ts`.
- `components/film/` contains playback, portrait sampling, word placement, and the finale.
- `components/film/garden/` contains the camera route, petal and leaf geometry, and pixel depth buffer.
- `components/film/afterlight/` contains the nebula, photograph reveals, planet compositing, and orbiting stars.
- `tools/film/build_earth.py` renders the local Earth plate. Rebuild with Python 3 and Pillow.
- `public/assets/film/`: locally served WebP portrait and eye plates.
- `tools/film/build_portrait.py` contains source landmarks, poses, eyelids, iris artwork, and atlas export. Rebuild from the repo root with Python 3 and Pillow. The original photo and three clips live under `stuff/film-references/`. The script samples the open eyes from `archive-media/somewhere-only-us/photos/garden.webp`. The homepage uses the resulting plates.
- `tools/film/track_pupil.py` exports the moving pupil landmark into `components/film/pupil-track.json` using the portrait pose.

- `lib/universe.ts`: photographs, captions, keepsakes, and chapter labels.
- `components/universe/`: scenes, shared artwork, native dialogs, sound, and canvas effects.
- `app/globals.css`: common typography, the invitation, reunion, and dialogs.
- `app/experience.css`: record player, photo sphere, darkroom, constellation, and transitions.
- `lib/surpriseContent.ts`: the original Georgian letter (`FINAL_LETTER`).
- `public/assets/universe/` contains the five film photographs.
- `public/fonts/`: local fonts and licenses.
- `archive-media/somewhere-only-us/always-forever.mp3` is the record-player soundtrack.
- `public/audio/coolaudio.mp3` is the homepage soundtrack. The film prepares the loop from this file in the browser.

The originals in the ignored `stuff/` directory are build references. No runtime third-party requests are used.

## Deploy

Use the existing GitHub push workflow. Set the following as Vercel Secret environment variables for Production before the next deployment. For Preview environments, set separate values if the archives should be available there.

- `ARCHIVE_PASSWORD` is a new random password of 16 to 256 characters, or a passphrase of randomly selected words. The original four-digit code is public and still belongs to the historical Girlfriend’s day puzzle.
- `ARCHIVE_SESSION_SECRET` is a separate 64-character hex key generated with `openssl rand -hex 32`. Keep both values out of Git and share only the password with the intended visitor. Changing either setting invalidates existing sessions once the new deployment is live.

Commit and push the code and assets, or redeploy after setting the variables. The archive stays locked if either variable is missing or invalid. Vercel Hobby includes the required functions within its plan limits. [Hobby plan](https://vercel.com/docs/plans/hobby) · [Environment variables](https://vercel.com/docs/environment-variables)

The GitHub repository contains the original pages, letters, and media in its history. Set the repository to private to restrict access there. Existing public forks and downloaded copies can still exist. Review older Vercel deployments that served the archives without authorization. The public film and its assets are accessible by design. [GitHub repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
