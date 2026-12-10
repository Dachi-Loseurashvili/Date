# Animated homepage implementation plan

**Status:** Approved implementation specification. Original reference paths below record where the files were supplied. The local copies now live under `stuff/film-references/`.

## 1. What the new homepage will do

The homepage will be a short, continuous animation against an almost black background. After one **Begin** press, Ninutsi appears in the pose from the supplied portrait, rendered from the first visible frame as tiny colored characters. She lowers her chin, then opens both eyes wider. The camera moves into one of her brown eyes, lets the iris grow across the character grid, and keeps going until the pupil fills the viewport and the artwork goes completely dark.

Flowers grow out of that darkness and disappear. Whole love-related words then gather into a large heart. Every visible mark that makes up the heart is part of a word. A cool moon arrives from the left and a warm sun from the right. They merge and send a starburst across the scene. The light resolves into **“I love you more than you could ever imagine”**, using the same discrete marks as the rest of the animation. The message stays on screen until she chooses to replay or leave.

The current record-player homepage, **Somewhere, only us.**, becomes the fourth entry in **Past versions**. Its five chapters, soundtrack, photographs, and note remain available from the new opening screen. The project keeps its existing GitHub-to-Vercel deployment and all scene assets are served locally by the site.

## 2. Source review

I inspected the full duration of all three clips through timestamped frames sampled four times per second, then extracted closer crops and finer samples around the opening eyelid motion in `eye.mp4`. All three clips are vertical screen recordings at 590 × 1280. The timing below is approximate and refers to the files as supplied. Where the underlying rendering method is unknown, the notes describe what the decoded images show. The filmed monitor angle, editor chrome, social overlay, and status bar are outside the artwork reference.

### `public/assets/pixelated/eye.mp4` · 16.06 seconds

| Reference time | What is visible | What to carry forward |
| --- | --- | --- |
| 0–1.5 s | The clip shows editor content, then a dark output window. A few dim lines become visible in the output. | Start the artwork from dark with a few coherent traces. Begin on the portrait for this site. |
| 1.5–2.15 s | Warm horizontal rows reveal the skin above and below a broad dark eyelid shape. The opening and the first tiny highlights emerge inside that shape. | Let the lashes and lids reveal the eye. Preserve the surrounding skin and its lighting as the lids move. |
| 2.15–2.75 s | Pale sclera appears on either side, with a brown/copper iris, a dark pupil, and an offset pale reflection. The eye is readable before the camera approaches. | Give the widened gaze a short hold. Use dark brown as the base, less saturated copper for lit fibers, and one restrained highlight. |
| 2.75–5.5 s | The eye remains recognizable at fairly close scale. There is a brief change in the opening around 3.1–3.4 s. The iris grows slowly and the center drifts a little. | Favor a deliberate approach and a stable gaze. The new story requires a distinct chin movement and eye opening before this phase. |
| 5.5–8.5 s | The iris begins to dominate. The sclera and surrounding skin recede toward the sides. Bright characters stay in narrow horizontal rows throughout the move. Small star-like marks become visible within the pupil. | Sample a tighter view through a screen-space character grid. Keep the cell pitch nearly fixed. Make the main reflection travel consistently with the iris while contrast shifts deeper into the pupil. |
| 8.5–11.5 s | The orange-brown ring is pushed outward and the pupil takes over most of the output. The ring and dark center overlap in-frame for long enough to read as one continuous move. White specks and cross-shaped glints become easier to see as the brown recedes. | Keep the pupil as the camera target. Give the ring time to leave the corners. Fade the last reflected marks to black as the pupil takes over. |
| 11.5–15.2 s | A dark field takes over. A small rose-colored heart made from rows of characters sits in it and grows amid sparse glints. The clip then returns to the editor. | Carry over the sense of traveling into an interior space. For this story, insert a true blackout and then flowers. Save the heart for after the flowers and build it from readable words. |

The eye shot is closest to colored character art. There are visible letters and punctuation, small dark gaps around them, and recognizable local color. The narrow rows remain visually fine while the subject underneath expands. The site will recreate that perceptual progression with a fixed-pitch grid and a camera sampling increasingly small regions of the artwork. Scaling up a finished character bitmap would visibly enlarge the characters and lose the reference’s effect.

### `public/assets/pixelated/video_2026-12-10_01-55-20.mp4` · 7.88 seconds

| Reference time | What is visible | What to carry forward |
| --- | --- | --- |
| 0–1.0 s | A low band of grey dots grounds a drooped bloom. The flower head is muted violet and hangs to one side. | Give the growing stems a visible origin. Keep the first marks near the base and most of the scene dark. |
| 1.0–2.25 s | The stem straightens and brightens blue. Leaves and petals gain brighter blue into violet. The bloom opens from a compact profile into a wider, layered shape. A thin dotted halo grows behind it. | Build the contour first, then fill in petal planes, a warmer inner core, and a few orbiting points. Offset the growth of each flower so the rise travels across the group. |
| 2.25–4.4 s | The open flower holds with bright, layered petals. The stem and leaves stay legible through the stipple. Fine sparks and the faint orbital trace imply movement without taking over. | Let the completed bouquet hold. Keep one leading flower and two smaller stems. Set their depth through size, density, and brightness. |
| 4.4–7.88 s | The outer petals pull inward. The head becomes a smaller closed bud, the orbital radius shrinks, and a short stem remains as the clip ends. | Let the bouquet fold inward and then let its last points lose light. This homepage adds a complete disappearance before the heart forms. |

This material reads as colored points and short dashes, with dense clusters around the plant and generous dark space. Use the same mark sizes and quantized brightness as the portrait, with a looser arrangement than the eye grid. The opening bouquet will start below the frame’s central area and grow upwards into full view.

### `public/assets/pixelated/video_2026-12-10_01-55-30.mp4` · 13.30 seconds

| Reference time | What is visible | What to carry forward |
| --- | --- | --- |
| 0–0.45 s | A finished pink heart previews its silhouette. The border, central axis, and point are bright against black. | Use this as a target for how quickly the finished silhouette reads. Reveal the site’s heart only after the flowers disappear. |
| 0.5–4.75 s | The image resets to sparse red and pink dashes. Marks collect around a narrow vertical seam and the two sides start to take shape. | Give the word gathering a visible direction: collect around the seam, then spread into the lobes and tip. Individual words arrive as whole units. |
| 4.75–10.5 s | Density grows across both lobes and around the central line. A pronounced center and stronger lower point give the field depth. | Vary the brightness and packing of the words across the heart. Use shorter words in narrow areas and brighter whole words near the rim and seam. |
| 10.5–13.3 s | The lobes, notch, and pointed bottom become sharply defined as the pink perimeter brightens. The finished heart still has visible dark space inside. | Build a strong contour through word placement. Small gaps between words are part of the look. Make the shape clear even at phone width. |

The reference uses abstract streaks. For this site those trajectories belong to actual words such as `love`, `adore`, `cherish`, `beloved`, `devotion`, `forever`, `darling`, `tenderness`, and `affection`. The heart's internal shape mask is used for layout only. An outline stroke, interior fill, emoji, or free particles would break the words-only requirement. Once the heart leaves, separate points can return for the moon, sun, and explosion.

### `public/assets/gorgeousgf/image.png` · 543 × 977

- The source is a close portrait from below. Her chin is raised, her head is rolled diagonally, and both eyes are partly closed under defined lashes. The initial hold should preserve that pose, including the asymmetry between the two eyelids.
- The strongest likeness cues are the cheek and jaw contour, the exact tilt and mouth shape, the dark burgundy curls around the face, the hoop earring on image right, and the leather jacket highlights below. Keep the warm skin tones, wine-red hair, and recognizable dark silhouettes in the simplification. The tiled surroundings can fall into black.
- The single photo provides the original 2D pose. A true forward rotation exposes detail that the source does not show. Author a modest downward chin motion and small roll correction on a local 2.5D rig. Preserve the source contours and keep the mouth relaxed. Use separate lid movement to reveal both brown irises rather than exaggerating the rotation to show the eyes.
- Default zoom target: her eye on **image right** as viewed in the original, using the opened pose's tracked center. Test the match against the source lashes and catchlight placement. Keep the opposite eye visible through the widening beat before the camera leaves it behind.

## 3. Visual and timing specification

Time is measured from **Begin**, after the opening frames are ready. The final cut can shift a beat by a few tenths during review. The order, the eyes-open pause, the pupil blackout, the flowers disappearing before the heart, and the lasting final sentence are required.

| Target time | Beat | What should be on screen |
| --- | --- | --- |
| Ready screen | A faint trace of the portrait | Near-black edge to edge. A few portrait-colored marks suggest a silhouette. `Begin` is centered below the art. **Past versions · 4** sits in a clear header position and works immediately. |
| 0.0–1.4 s | Portrait appears | Coherent tapered patches of characters lock in around her cheek and eye line, then the curls and jacket. Hold the original tilted composition long enough to recognize her. |
| 1.4–3.3 s | Chin lowers | The face pitches gently forward. The cheek and hairline move in concert with the neck. The eyelids stay close to their starting position during most of the tilt. |
| 3.3–4.6 s | Both eyes widen | The upper lids lift and expose more of the brown irises within the lash line. Hold the new expression briefly. No camera push during the main lid motion. |
| 4.6–6.1 s | Approach one eye | The framing passes from the face to a recognizable eye close-up. Pan toward the tracked pupil as the camera tightens. Preserve skin texture, lid edges, and the reflection through the transition. |
| 6.1–8.2 s | Enter the iris | Iris growth starts slowly. White of the eye remains at the sides at first. By the end the brown ring dominates. A few reflection marks become readable within the pupil. |
| 8.2–11.5 s | Enter the pupil | Increase magnification continuously through the ring. Let the pupil cover the longest viewport radius and let the final brown characters and reflection leave the image. The grid keeps the same apparent density the whole way in. |
| 11.5–11.8 s | Full blackout | The artwork is uniformly dark for a short beat. Keep navigation and keyboard controls available outside the artwork. |
| 11.8–16.5 s | Flowers rise and open | A low line of points appears, then three stems rise in a stagger. The leading flower opens in blue, indigo, and violet with a periwinkle core. Two quieter blooms create depth. A few dotted orbits sit behind the blooms. The bouquet holds open briefly. |
| 16.5–17.25 s | Flowers disappear | Petals close and loosen into fading cells. Stems, grounding points, and orbits fade to the background. Complete this before the first word enters. |
| 17.25–21.15 s | A heart written in words | Whole words arrive along shallow curves, beginning near the central seam and moving toward the rim. The final rose-colored heart has two distinct lobes, a notch, and a pointed bottom. Give the stable, legible arrangement at least 1.2 seconds. |
| 21.15–23.35 s | Moon and sun approach | The heart departs in whole words. From opposite sides, a cool silver-blue moon and a copper-gold sun travel into the newly cleared space. A crescent rim and shaded lunar face distinguish the moon from the sun's warm radial filaments. Their arcs meet in the same spot at the same time. |
| 23.35–25.05 s | Collision and starburst | The bodies overlap into one warm-white core, then throw out radial fronts of short points, tiny crosses, and fragments of both colors. Use a single localized pulse and directional movement. The spreading light reaches the edges while black still shapes the frame. |
| 25.05–27.4 s | Light writes the message | Some of the outgoing points bend back and settle into sampled letter shapes, left to right in readable groups. A last low-amplitude change in brightness travels across the letters and settles. The exact sentence is legible before motion stops. |
| 27.4 s onward | Final hold | The sentence stays readable until she acts. **Replay** starts the sequence from the opening pose. Provide a direct link to **Somewhere, only us.** as well as access to all four past versions. |

Use a near-black base such as `#050407`. At rest, the portrait carries warm garnet and bronze, the eye carries copper over brown, flowers move into blue-violet, the heart warms to rose, and the collision brings cool silver and gold together. Lit marks may vary in brightness. The main artwork keeps crisp gaps between cells and the text transition uses the same crisp surface. On portrait phones favor taller framing, and on wide screens preserve portrait scale with black on the sides. The iris and pupil use the full drawing area regardless of aspect ratio.

## 4. Implementation design

### 4.1 Author the likeness first

1. Use the provided photograph directly as the source texture. Mark the eye corners, lid curves, brows, nose bridge and tip, mouth corners, jaw, chin, hairline, and hoop. Separate the background, face and neck, front curls, rear hair, jacket, and eye areas with hand-corrected masks. Save the landmark and camera data in a locally reproducible format.
2. Author three key poses: exact source pose, chin lowered with the initial lid opening, and chin lowered with both eyes wider. Use a small mesh warp around the face and neck and composite the front curls and lashes separately so the jaw, hoop earring, and hair don’t stretch. Keep the source chin and facial proportions in the first frame. Set the pitch range by comparing the key poses with the portrait.
3. Mask the widened eyes with upper and lower lid curves. Keep the limbal rings dark and use brown shading with fine amber fibers. Retouch just enough newly exposed sclera and lid skin for the chosen pose. Track both pupils in normalized coordinates and mark the final target. Check that the gaze remains level with the lowered face and the lashes move with the lids.
4. Export a still match pose and short opaque or precomposited portrait plates with matching coordinates. Start with 32–38 frames at 12 fps and about 288 × 520, split into small locally served WebP atlases. Implement fades and pauses in the renderer. Prepare a higher-resolution, open-eye close-up plate separately, registered to the final portrait pose, for the camera's approach. Render a short review of the first 8–12 seconds over the intended glyph grid before building the rest. A generic face, a rotating flat photograph, or stretching an eyelid until it looks wide fails this check.
5. If the physical pose needs more hand-painting around the exposed lids or jaw, refine those patches and shorten the pitch range while keeping a distinct downward motion. A single-photo reconstruction can approximate the motion closely, but it cannot recover exact unseen detail. Start with local compositing so the portrait does not need to be sent to a generation service. Re-evaluate the technique if the manually authored version fails the likeness check.

### 4.2 Render the portrait and reproduce the eye camera

- Use one Canvas 2D renderer as the baseline. It receives the timeline time, media data, and bounds. React owns controls and coarse playback state. It does not update state for every animation frame.
- For each portrait frame sample the camera crop on a low-resolution grid. Map luminance to a small density ramp, from space and punctuation to denser alphanumeric glyphs. Preserve local hue through a quantized palette. Use stable seeded variation or ordered dithering. Resize the sampling grid with the layout and keep the on-screen cell pitch close to fixed during the zoom. Start around 3–5 CSS px wide depending on screen and assess at 100% zoom. Use crisp cached glyph masks and subpixel-free positions; tune line pitch separately so row structure is clear without covering facial details.
- Construct one camera track with eased center coordinates and magnification keyed in log space. The initial move centers the chosen pupil by degrees. Once the eye fills the frame, move toward the tracked pupil with an anchored center. Match the reference visually through successive frames: intact eye with visible sclera, iris with only sclera slivers, brown ring cut by all borders, then all pupil. Use coordinates and coverage checkpoints rather than an identical raw scale factor across aspect ratios.
- Register the detailed eye plate to the stabilized pose at the corners, lid boundaries, iris, pupil, and highlight. Blend the pixel sources during the approach before sampling the glyphs, so there is one grid, with one reflection and one set of lids. Continue into a high-detail brown iris plate or locally textured iris field as needed. Retain small asymmetric detail, preserve eye color, and size the final dark pupil to clear even the corners of a landscape viewport.
- Ramp down the reflected glints toward the end. Let the iris exit the view before the last marks go dark. Compare samples of the new transition to the reference at approximately 5.5, 8.5, 10.5, and 12.5 seconds. The comparison is about where structures leave the frame, how fast they grow, and how the character grid behaves.

| Eye shot review point | Composition target |
| --- | --- |
| Establish the eye, around 6.1 s | Both corners or clear sclera on both sides, a recognizable lash contour, and a readable iris. The gaze is the anchor. |
| Iris expansion, around 8.2 s | Brown ring dominates the center, most skin is outside the frame, and the viewer can still place the pupil inside the iris. Match the gradual acceleration in the reference. |
| Deep pupil, around 10.2 s | The iris rim is clipped and the dark center occupies most of the artwork. A few small glints make it feel like the depth inside the eye. Their pitch still matches earlier characters. |
| Blackout, around 11.5 s | All four corners clear the iris. The reflections have disappeared. The first flower marks arrive only after a short fully dark hold. |

### 4.3 Build the flowers, word heart, and collision

- **Flowers.** Define curved stem guides, petal and leaf regions, and a thin ground line in normalized coordinates. Sample the guides with seeded points and little dashes ahead of time. Reveal stem points by distance from the root, then unfold each petal on a predetermined curve. Use clustered points on facing edges and lighter density in the interior to show volume. Pin the ground and move the tips for the sway. Stagger the smaller blooms behind the main one and use a restrained orbit in the negative space, similar to the flower clip.
- **Word heart.** Define a heart silhouette in normalized space and intersect it with horizontal lines to get safe row intervals, including the split at the notch. Measure full words at the chosen mono font size. Fit them inside the intervals with minimum gaps and reserve the shorter words for the tight rows near the top and point. Do a separate mobile layout with fewer words and larger minimum sizes. Seed the choice, position, and brightness so on replay every word has the same destination. Start around 11–13 CSS px on phones with enough contrast to read several words at arm's length. On desktop increase word count and scale the overall silhouette. Clip placement by box containment during layout so the renderer never slices a word at the silhouette edge. During formation or exit, translate and fade full words. At rest, luminosity is carried by word glyphs only.
- **Moon and sun.** Create two distinct point masks with controlled outer edges and inner detail. Moon: cool edge with a crescent highlight and a faint shaded disc. Sun: warm radial core and short uneven filaments. Each follows an arc from beyond the edge of frame to a common center. Keep them recognizable apart for most of the approach. Interpolate their lit sectors into the collision core while overlapping and allow momentum to carry into the outgoing starburst.
- **Starburst.** Seed a bounded stack of radial trajectories with a bright central star, a narrow wave of marks, and a longer spread of fading debris. Combine pale gold and blue-white, with white reserved for the local core. One light wave passes over the scene. Avoid flashing or a full-frame pure-white fill. Choose a subset of marks and pair them to destination glyph cells before the shot plays so they have continuous paths into the final sentence.
- **Final message.** Rasterize the actual text once at each layout breakpoint to make a mask for destination cells. Sample it into the same small marks and show it as a stable typographic shape at rest. Fit the words without truncation, aiming for two lines on wide screens and three on narrow screens. A mobile candidate is “I love you more” / “than you could” / “ever imagine”. Keep the letters large and the cell spacing tight enough that counters and fine stems survive. Start the calm reading hold only after the text reaches full legibility.

## 5. Browser behavior and routing

### Playback

- Start from one explicit `Begin` press, with the photo pose suggested by the ready screen. This gives the opening a reliable start even on slower phones. Default to silence for the new film. The archive keeps its existing opt-in soundtrack.
- A small controls row appears during playback with `Pause` or `Resume` and `Skip to message`. The final state exposes `Replay`. There is no automatic looping. Defer offscreen work when the tab is hidden and hold elapsed time until the page is active again. Opening the archive popup during playback pauses the film and gives the user a clear way to resume.
- Drive the scene from one monotonic elapsed clock and named scene boundaries. Use deterministic positions at a given time and explicit state transitions for ready, playing, paused, and finished. A skip renders the finished state and moves focus to the message. Replay resets the clock and control state before restarting. Resizing recomputes composition and caches without changing the clock. Cancel scheduled work on unmount.
- Respect `prefers-reduced-motion` from the first render. Offer the same content through a static sequence of portrait, flowers, word heart, and final message with deliberate advance, beginning at `Begin`. If the canvas is unavailable or an essential image fails, show the final sentence immediately in readable DOM text and keep archive access. The final sentence has a DOM equivalent for screen readers in regular playback too. Keep focus visible, tab order predictable, and buttons large enough on phones.
- Preload the still and first atlas before enabling playback. Fetch the next needed plate locally while the ready screen is visible. If a necessary decode is still pending when needed, hold at a coherent still and offer `Skip to message`. Keep the button and menu usable during loading. Show the final text or fallback if the asset fails instead of leaving a dark canvas indefinitely.

### Route changes

| URL | Planned change |
| --- | --- |
| `/` | Create the new film in the present root layout with its own scoped styling and dark viewport theme. Reuse the clearly labelled version menu. Use noindex metadata consistent with the current site. |
| `/versions/somewhere-only-us` | Move the existing record-player page and its document layout here. Keep its own stylesheet imports, font preloads, metadata, theme behavior, and `Universe` component. Mark its archive menu entry current and expose a `Back to now` link within the existing masthead. |
| `/versions/flowers`, `/versions/girlfriends-day`, `/versions/our-little-story` | Keep all three URLs and page content. Their shared archive menu picks up the fourth entry, and `Back to now` returns to the new `/`. |

- Append the fourth entry in `lib/versions.ts` so the legacy layouts that currently read the first three indices retain their mappings. Record the current revision `ac34f91b6181ffcb2cf4fa3cf24d7549f43f8bb2` (29 October 2026, `version navigation`) as the archived source. Keep the existing older commit references.
- Reuse the native `VersionMenu` disclosure and plain document links to preserve keyboard use and isolate layout styles and audio between versions. Pass the archived version to the moved experience’s existing header to avoid duplicating sticky bars.
- Keep the film in its own component and scene modules, for example `components/film/Film.tsx`, `components/film/film.module.css`, and scene/timeline modules placed alongside the renderer. Keep reusable archive data in `lib/versions.ts` and committed runtime derivatives under `public/assets/film/`. Update the README to explain the new main and archive routes and where to edit the film.
- Treat the three reference MP4s as local production references. They contain captured social and editor UI and are currently untracked. Before staging the final site, move the sources into a clearly named reference folder under the existing ignored `stuff/` directory. Preserve the originals and record the new location in the production notes. The original portrait can live there for revisions once the deployed still and texture plates exist. Keep the current site assets required by the archive.

## 6. Performance and validation targets

- Use a downsampled color buffer for glyph selection and cache glyph/word masks. Reuse particle and geometry buffers. Bound the drawing resolution and device pixel ratio; aim for 30 fps for scene updates on a representative phone, with the intended 12 fps character animation cadence for the authored portrait. Avoid per-frame font measurement and full-resolution photo reads. Reduce cell count and secondary particles on slow devices before changing timing or the readable word and message sizes.
- Use approximately 2,000–4,000 visible sample cells for the full portrait on a phone as an initial profiling range, with a capped desktop tier as needed. Keep decoded moving portrait atlases around 25 MiB or lower and release them after the eye handoff when profiling shows a need. Target an initial still plus first atlas below 1 MB transferred and the complete new authored media below 3 MB, then measure against the quality needed for likeness. Existing archives load on navigation and remain outside the new homepage's asset requests.
- At reduced motion, on resize/orientation changes, and in background tabs, ensure there is no timeline jump, repeated flash, or accumulating animation loop. The only planned high-brightness event is the single softly bounded starburst.
- Compare visual checkpoints at 320 × 667, 390 × 844, 768 × 1024, and 1440 × 900, plus landscape. Check in Chromium and WebKit or Safari when available. For the largest risk, review contact sheets and playing motion side by side: source pose, chin lowered, both eyes wide, early eye, iris at borders, pupil at corners, and uniform blackout.
- At the hold for each object, verify the flower stems and blooms are distinct, the flowers and their particles are gone before the heart, the heart reads from silhouette alone, each of its marks belongs to a readable word, the two celestial bodies enter from opposite sides and fuse, and the animation resolves into the exact final sentence. Test letter wrapping and final contrast at the smallest width.
- Exercise Begin, pause/resume, tab hide/show, skip, replay, reduced motion, failed portrait asset, and keyboard navigation. The visible archive menu must be usable before the film begins, during playback, and after the reveal. Visit all four archives, return to the new opening, and exercise the moved page’s soundtrack and note in a production build.
- Run lint, type checking, and a production Next.js build. Confirm all five public experience URLs are generated as static pages and that first load and playback work with site-local requests. Vercel continues to build the existing Next.js project using the version pushed to GitHub.

## 7. Order of work after approval

1. **Likeness and eye motion.** Lay out source-to-pose contact sheets, tune the glyph renderer against the still, and complete the opening through blackout. This is the main visual risk. Compare the zoom silently at full speed and on a phone-sized frame before committing to later art.
2. **Full end-to-end timing.** Implement the scene clock and rough versions of flowers, word silhouette, convergence, and message. Verify the specified order and pauses from a single start through the final hold. Set responsive framing early so the word heart and message are designed for phones as well as wide screens.
3. **Finish transitions.** Layer the petals and dotted orbital traces, lay out the readable words, distinguish the two celestial bodies, tune the collision, and route the marks into the final sentence. Rework any transition that looks like an abrupt swap of unrelated effects.
4. **Integrate the archive.** Move the current root to the fourth route, install the new experience on `/`, and verify the four menu links and return links against the production build. Finish the reduced motion, keyboard, and failure behavior.
5. **Verify and hand over.** Review the complete scene sequence at phone and desktop sizes, run the checks above, and document the finished routes and media. Leave the result ready for the existing commit-and-push workflow.

The approved defaults are the **Begin** opening, a silent film, zoom into the eye on image right, and a final hold on **“I love you more than you could ever imagine”**.
