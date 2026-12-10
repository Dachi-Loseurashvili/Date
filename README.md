# For Ninutsi

The homepage is an 82-second Canvas film for Ninutsi. **Begin** starts the looping soundtrack and reveals a portrait in colored characters. The camera moves through her brown eye into a violet word-heart. Its words scatter into seeds that grow into a garden. Five flowers open into photographs as the camera moves between them. The last flower’s light becomes a point on Earth as the camera accelerates into space. Two luminous stars spiral around each other before colliding. The scattered stars trace the final line across a dense star field.

Pause, skip, replay, or jump to a scene using the chapter markers. Once started, the soundtrack keeps looping while the homepage is open, including on the final message. Mute controls the volume. Reduced-motion mode presents the same journey as stills, including each photograph.

All five experiences are statically rendered and run in the browser with local assets. No environment configuration is required.

## Somewhere, only us.

An interactive, five-chapter keepsake for Ninutsi, built with Next.js and React. The page is statically rendered and runs entirely in the browser. No backend, database, account, API key, or environment configuration is required.

The experience opens with a personal record player. **Turn the music on** starts the supplied _Always Forever_ by Cults; a second press enters the world. A quieter entrance is also available. Playback continues across chapters, with a prominent sound control in the header.

1. **The invitation:** a floating photo collage and a doorway into the world.
2. **The memory sky:** a rotating photo sphere. Drag it in two dimensions, use the arrow controls, or open any photograph.
3. **A little light:** brush across a faded photograph to develop it. A button provides the same reveal without drawing.
4. **The little things:** handmade objects form a constellation as they are discovered. Trace between them with a mouse, or open each one.
5. **A little closer:** move the two stars together, directly or with the slider. The scene becomes a night sky of photographs, with a keepsake note preserving the original Georgian letter.

The sky responds to the music when Web Audio is available. Audio playback works without visual analysis. Canvas effects are bounded, pause in background tabs, and respect reduced motion; scene transitions have a motion-free fallback. Dialogs support Escape, arrow keys, and focus restoration.

## Past versions

The **Past versions · 4** menu is available throughout the new film. Each archive offers **Back to now**:

- **Flowers**: `/versions/flowers` — `9f5a161e580aebf483009a800e5921eb2f474539`
- **Girlfriend’s day**: `/versions/girlfriends-day` — `ac1af7a4cad362bd47a10180d6c985646fff22c9`
- **Our little story**: `/versions/our-little-story` — `82a91ab6b09078ec638840dd833086b7e84fa048` (`grammar mistake fix`)
- **Somewhere, only us.**: `/versions/somewhere-only-us` — `ac34f91b6181ffcb2cf4fa3cf24d7549f43f8bb2` (`version navigation`)

Each archive has its original design, text, images, and music, plus a **Back to now** link. The original Girlfriend’s day password and puzzle are preserved. The archived Flowers form is a local preview and sends nothing.

The first three snapshots live in `legacy/` with their assets in `public/versions/`. See [archive notes](legacy/README.md) for provenance. The record-player archive uses `components/universe/` and its existing local assets. The version manifest lives in `lib/versions.ts`.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Edit

- `app/(present)/`: the film's page and root document.
- `components/film/timeline.ts` contains the shot times and final message. The star paths and line breaks for the message are in `afterlight/constellation.ts`.
- `components/film/` contains playback, portrait sampling, word placement, and the finale.
- `components/film/garden/` contains the camera route, petal and leaf geometry, and pixel depth buffer.
- `components/film/afterlight/` contains the nebula, photograph reveals, planet compositing, and orbiting stars.
- `tools/film/build_earth.py` renders the local Earth plate. Rebuild with Python 3 and Pillow.
- `public/assets/film/`: locally served WebP portrait and eye plates.
- `tools/film/build_portrait.py`: source landmarks, pose, eyelids, iris artwork, and atlas export. Rebuild from the repo root with Python 3 and Pillow. The original photo and three clips live under `stuff/film-references/`. The script samples the open eyes from `public/assets/universe/garden.webp`, an existing archive photo. The homepage uses the resulting plates.
- `tools/film/track_pupil.py` exports the moving pupil landmark into `components/film/pupil-track.json` using the portrait pose.

- `lib/universe.ts`: photographs, captions, keepsakes, and chapter labels.
- `components/universe/`: scenes, shared artwork, native dialogs, sound, and canvas effects.
- `app/globals.css`: common typography, the invitation, reunion, and dialogs.
- `app/experience.css`: record player, photo sphere, darkroom, constellation, and transitions.
- `lib/surpriseContent.ts`: the original Georgian letter (`FINAL_LETTER`).
- `public/assets/universe/`: local WebP photographs.
- `public/fonts/`: local fonts and licenses.
- `public/audio/always-forever.mp3`: the optional soundtrack.
- `public/audio/coolaudio.mp3` is the homepage soundtrack. The film prepares the loop from this file in the browser.

The originals in the ignored `stuff/` directory are not needed at runtime. All required assets are in `public/`. No runtime third-party requests are used.

## Deploy

Commit and push the project, including the assets in `public/`, to the existing GitHub repository. Vercel uses the existing Next.js configuration and `npm run build`. No hosting changes or additional services are required.

The site requests no search indexing. It has no access control; the site and photographs are visible to anyone with the URL.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
