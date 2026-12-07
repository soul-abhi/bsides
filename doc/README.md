# BSides Delhi

A standalone landing page based on `design.md` and the public homepage on the
`besides2027` branch of `/home/abhishek/tech/zerochill` (commit `a05e1f7`).

## Run locally

Requires Node.js 22.6 or newer and npm.

```sh
npm install
npm run dev
```

Open `http://localhost:3000`. For a different port, use `npm run dev -- --port 3001`.

```sh
npm test
npm run lint
npm run typecheck
npm run build
npm start
npm run ascii:build
```

`npm run ascii:build` regenerates the earlier ASCII Studio dataset. See below for
the homepage hero's text artwork and rebuild commands.

The development and production servers bind to the local computer only. Next.js
telemetry is disabled by the npm scripts. Nothing is deployed automatically.

## Content and design

- `src/content/site.ts`: mission copy, proposed format, event status and rules.
- `src/content/delhi-event-map.json`: static street-map bounds, event marker and attribution.
- `src/components/`: the public homepage sections and interactive explorers.
- `src/app/signal.css`: the original six-color palette, layout and responsive composition.
- `src/app/readability.css`: larger text and controls, with earlier tablet stacking.
- `src/app/delhi-map.css`: static street-map image and event-marker layout.
- `src/lib/cicada-ascii.ts`: the earlier specimen artwork and its deterministic renderer.

The site retains Cormorant Garamond and JetBrains Mono, the SVG mission schematic,
GSAP entrances and parallax, and Anime.js specimen and glyph motion. Both fonts are
committed as variable WOFF2 files under `src/fonts/` and self-hosted by
`next/font/local`, so the build makes no Google Fonts request and is unaffected by
TLS-intercepting proxies. CSS is browser-native; no Tailwind runtime/build
dependency is needed for this focused page.

## Full-screen ASCII hero

The homepage renders the supplied `bsides-delhi-ascii-hd.html` as colored DOM
text using its original 240×133 grid, eight colors, and DejaVu Sans Mono.
The navigation and hero fit in one viewport. The poster scales to the available
height or width, preserving its proportions. The falling `HACKER` Morse streams
sit outside the poster and decode on hover, focus, or tap. Reduced motion keeps
the streams still, and the artwork is visible without JavaScript.

To edit the poster, change the source HTML or edit `src/assets/ascii/hero-hd.json`.
Each row contains `[paletteIndex, text]` runs. Leading spaces are literal and
trailing spaces are restored to the grid width. Reimport edited HTML with:

```sh
python3 scripts/import_ascii_hd.py ~/Downloads/bsides-delhi-ascii-hd.html
```

### Motion preview

`/hero-motion` reveals the same HD poster over 3.2 seconds and adds subtle glyph
highlights. The earlier hand-traced artwork and its animation are available at
`/hero-motion/traced`. Its 270×176 master, 172×112 desktop, 138×90 compact
desktop/tablet, and 77×50 mobile grids use self-hosted JetBrains Mono.

1. **Glyphs:** edit `src/assets/ascii/hero-<variant>.txt` directly. Coordinates are
   zero-based `(column, row)`. Replace a glyph in place; inserting a column would
   shift all subsequent coordinates on the row. Trailing spaces are implicit.
2. **Colors:** edit the named palette in `hero-colors.json` or split a row run to
   recolor individual cells. Each run is `[startColumn, length, colorKey]`.
3. **Regions:** `hero-regions.json` uses `[startColumn, length, regionName]` runs.
   A region's `effects` entry controls whether it participates in ambient and
   cursor motion. Intro timings are in `src/components/AsciiHero/asciiAnimation.ts`.
   The Delhi contour reveal follows `boundaryOrder` in `hero-metadata.json`, using
   flat offsets `row * columns + column`. When adding/removing a glyph, update both
   maps and the contour order if the glyph is on the Delhi boundary.
4. **Shared geometry:** edit the reference-space anchors in
   `scripts/extract_contours.py` or the landmark strokes, skull shading, letterforms
   and variant layouts in `scripts/reconstruct_ascii.py`. The generator overwrites
   direct edits to the text and maps; make shared changes in the scripts first.

```sh
python3 scripts/generate_regions.py
python3 scripts/validate_ascii.py
```

To compare the hand-traced contours with the supplied reference locally (Pillow
required for this optional step): `python3 scripts/analyze_reference.py <reference.jpg> --overlay <review.png>`.
The reference and overlay are unnecessary for generation or site rendering.

### Earlier ASCII Studio

In development, open `/ascii-editor` to select, paint, erase, pick, move, recolour,
change opacity/scale/rotation/layer, add/delete characters, filter layers, undo/redo
and export JSON/plain text/ANSI/PNG. Importing JSON restores an edited artwork.
The route returns 404 in production unless `NEXT_PUBLIC_ASCII_EDITOR=1` is set.

To make a Studio edit permanent for its earlier dataset, export the layered JSON
and rebuild its pack. The Studio works with a separate dataset from the homepage:

```sh
node scripts/build-ascii-data.mjs --from ~/Downloads/bsides-ascii-layers.json
```

## Section 01: Delhi Metro journey

The homepage shows a static Delhi map until visitors approach the Metro section.
The 3D renderer and its assets load near the viewport, render on demand, and fall
back to the map if reduced motion is enabled or WebGL is unavailable. Both `/`
and the full `/cinematic` journey are statically generated by the production build.

- `src/lib/metro-assets/train.ts`: coach design, materials, signage and doors.
- `src/lib/metro-cinematic.ts`: camera keyframes, train movement and door timing.
- `src/content/metro-chapters.json`: chapter labels and scroll positions.
- `src/components/sequence/metro-cinematic-section.tsx`: homepage scroll distance and scrub feel.

The mapped corridor is illustrative and does not indicate a confirmed event
route or venue. See [Metro asset notes](scripts/delhi/METRO-README.md) for model
and geographic data details.

`public/media/delhi-street-map.webp` is an original rendering of actual Delhi road
geometry from OpenStreetMap contributors, obtained through the Overpass API. It
uses a Web Mercator crop and muted green-grey road lines. Map data is licensed
under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); attribution is visible
below the image and in the accompanying asset notice. The Shutterstock image is
a style reference only, not a copied or bundled asset. No external map requests
occur at runtime.

Optional rebuild: `python3 scripts/render-delhi-streets.py <overpass-geometry.json>`
(Python/Pillow, already available in the creation environment). Supply highway
ways with `out geom` for the bounds in `src/content/delhi-event-map.json`. The raw
geometry is not bundled with the website, and the renderer adds no npm dependency.
The earlier satellite draft files are retained but are not mounted by the page.

Event dates and exact venue remain TBA. The nine-stage CTF, top-15 qualifier and
four-person team limit are proposed, not confirmed announcements. The geopolitical
mission is fictional and isolated; no intelligence-agency affiliation is claimed.

No visitor tracking, private utilities, credentials, API routes, archived sponsor
data, or unused 3D experiments were copied. The source repository and `design.md`
are unchanged.
