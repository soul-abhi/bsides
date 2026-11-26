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
```

The development and production servers bind to the local computer only. Next.js
telemetry is disabled by the npm scripts. Nothing is deployed automatically.

## Content and design

- `src/content/site.ts`: mission copy, proposed format, event status and rules.
- `src/content/delhi-event-map.json`: static street-map bounds, event marker and attribution.
- `src/components/`: the public homepage sections and interactive explorers.
- `src/app/signal.css`: the original six-color palette, layout and responsive composition.
- `src/app/readability.css`: larger text and controls, with earlier tablet stacking.
- `src/app/delhi-map.css`: static street-map image and event-marker layout.
- `src/lib/cicada-ascii.ts`: original character artwork and deterministic rendering.
- `public/media/preloader-facility.mp4`: the preserved intro, with a Skip intro button.

The site retains Cormorant Garamond, JetBrains Mono, the SVG mission schematic,
GSAP entrances and parallax, and Anime.js specimen and glyph motion. Fonts are
downloaded at build time and self-hosted by Next.js. CSS is browser-native; no
Tailwind runtime/build dependency is needed for this focused page.

## Static Delhi event map

Section 01 progressively enhances a self-hosted dark street-line image with a
six-stop, scroll-controlled metro illustration. The Three.js renderer loads near
the viewport and renders only on demand. Reduced motion, WebGL failure and the
"View static map" action retain the static BSides Delhi event marker and four
landmark dots. The map label stays readable on mobile. Both the city location and
metro journey are illustrative, not a confirmed event route or venue; date and
venue remain TBA.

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
are unchanged. The intro's ten-minute cookie stores only whether it has played.
