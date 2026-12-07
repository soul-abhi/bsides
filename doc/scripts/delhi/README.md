# Delhi blueprint pipeline

The route has been extended into the seven-scene Metro journey. See
[METRO-README.md](METRO-README.md) for the active runtime and corridor pipeline;
the six-viewport atlas description below documents the original geographic asset
pipeline, not the current Metro scroll duration.

The `/cinematic` route is isolated from `/`. It uses one React Three Fiber canvas,
one normalized progress ref and a GSAP ScrollTrigger pin lasting six viewport
heights. A pure sampler drives camera position, target, FOV and chapter selection
in either scroll direction. The canvas renders on demand at at most 1.5 DPR.
Buildings are batched into 800 m GLB tiles with distance/frustum culling. Outlines
are explicit perimeter/vertical edges, never a triangulated wireframe material.

## Geographic contract

- Source CRS: WGS84 / EPSG:4326. Processing: QGIS EPSG:32643 (UTM 43N).
- Origin: 77.2184°E, 28.6328°N, near Rajiv Chowk.
- Blender uses local east/north/up metres. GLB/Three.js uses east/up/south.
- The OSM Delhi boundary is relation 1942586, approximately 1,482.43 km².
- Central building extract: 77.200–77.230°E, 28.615–28.643°N. Ways crossing
  the request rectangles can extend beyond those rectangles. Incomplete/open
  buildings are skipped, not closed with invented geometry. Courtyards remain holes.
- 2,547 footprints: 14 OSM heights, 284 heights estimated at 3.2 m per mapped
  floor, 2,249 default 10 m heights. These are extruded footprints, not surveyed
  façades, detailed landmarks, or an accurate skyline.
- Metro: one direction each of Blue, Yellow, Violet and Airport Express.
  Actual OSM route members are used; surface elevation is schematic. This is
  deliberately **not** a complete Delhi Metro network or a service map.
- Overview roads reuse the existing public OSM extract, clipped to Delhi.
  Its rectangular source bounds do not cover every outer district.
- Terrain is a flat datum; no elevation dataset has been acquired.
- Final camera position follows a mapped Janpath carriageway. This is a
  geographic destination, **not** a confirmed event venue.

## Rebuild

Required tools: Python 3, QGIS Python bindings, Shapely 2.1+ with GEOS 3.10+,
Blender 4.3+, and optional BlenderGIS 2.2.14. No npm GIS dependency is required.
The tested environment uses Debian QGIS 3.40.6, Blender 4.3.2 and Shapely 2.1.

```bash
python3 scripts/delhi/fetch-osm.py /tmp/opencode/delhi-osm
QT_QPA_PLATFORM=offscreen python3 scripts/delhi/prepare.py \
  /tmp/opencode/delhi-osm /tmp/opencode/delhi-streets.json \
  /tmp/opencode/delhi-prepared
blender --offline-mode --background --factory-startup --python-exit-code 1 \
  --python scripts/delhi/export-blender.py -- \
  /tmp/opencode/delhi-prepared/geometry.json public/media/delhi
python3 scripts/delhi/package-sources.py /tmp/opencode/delhi-osm \
  /tmp/opencode/delhi-prepared /tmp/opencode/delhi-streets.json public/media/delhi
```

For a user-local Debian extraction, add its `usr/lib` and
`usr/lib/x86_64-linux-gnu` directories to `LD_LIBRARY_PATH`, and its
`usr/share/qgis/python` and `usr/lib/python3/dist-packages` to `PYTHONPATH`.
Pass `--qgis-prefix <extraction>/usr` to `prepare.py`. Blender needs
`BLENDER_SYSTEM_RESOURCES=<extraction>/usr/share/blender` and
`--python-packages <extraction>/usr/lib/python3/dist-packages` plus
`--python-packages /usr/lib/python3/dist-packages` for the export script.
To set BlenderGIS scene georeferencing, also pass
`--gis-addons <directory-containing-BlenderGIS-master>`.

The current tools were extracted under `/tmp/opencode/delhi-tools` because
passwordless sudo was unavailable. This is temporary tooling, not a system-wide
installation; clearing `/tmp` removes it. No root access or OS package changes
were performed. BlenderGIS was enabled successfully in a temporary background
Blender session; no personal Blender preferences were saved.

`prepare.py` also emits inspectable GeoJSON layers and `delhi.qgz` outside the
website. `export-blender.py` emits a manifest with byte sizes and SHA-256 hashes.
No Draco decoder is required: 27 untextured GLBs total 7,254,700 bytes.
The public `source-geometry.json.gz` is the gzip-compressed `geometry.json`;
`sources.json` records download URLs/hashes, retrieval date, tool versions and
coverage. `package-sources.py` refreshes both files; update its version labels if
rebuilding with different GIS tools.

## Licensing

Geographic data © OpenStreetMap contributors, available under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
The page provides attribution, source links, and a downloadable copy of the
derived geographic database at `/media/delhi/source-geometry.json.gz`.
Do not remove attribution when redistributing these assets.

## Checks

`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.
Tests cover bounded/reversible camera sampling, portrait framing, chapter
boundaries, GLB container lengths, geographic counts and the total asset budget.
Browser QA must additionally check persistent canvas identity across chapters,
forward/reverse scrolling, reduced motion, failed WebGL/assets, mobile overflow
and pin cleanup. A real-device GPU/performance audit remains separate.
