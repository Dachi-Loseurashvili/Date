# Earlier chapters

These are independent source snapshots from the exact commits requested for the archive. The current experience does not import their content or styles.

| Page                         | Original commit       | Source                                     |
| ---------------------------- | --------------------- | ------------------------------------------ |
| `/versions/flowers`          | `flowers`             | `9f5a161e580aebf483009a800e5921eb2f474539` |
| `/versions/girlfriends-day`  | `girlfriend's day`    | `ac1af7a4cad362bd47a10180d6c985646fff22c9` |
| `/versions/our-little-story` | `grammar mistake fix` | `82a91ab6b09078ec638840dd833086b7e84fa048` |

Each snapshot keeps its original text and artwork. Archive-only assets live in `archive-media/<slug>/` and are served by an authenticated route. Historical image copies used only for reference are kept outside `public/` in `legacy/reference-assets/`.

Compatibility changes:

- Imports point to the corresponding snapshot under `legacy/`.
- Next.js images use `unoptimized` to request the authenticated media route directly.
- Flowers validates its date form locally and shows the original confirmation screen. It does not call the former API or send webhooks. The form identifies itself as an archived preview.
- Former analytics code and API routes are not restored.
- A shared archive toolbar provides version navigation and a link back to the current experience.

The App Router uses a separate root layout for the current experience and each archive. Version links use full document navigation so global styles, animation state, and audio do not carry over between designs. Keep this boundary when adding an archive.

All source and assets are committed with the app. The deployment uses the configured archive secrets and serves the archive routes directly. See [deployment setup](../README.md#deploy).
