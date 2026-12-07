# Delhi Metro scroll cinematic

The isolated `/cinematic` route now follows seven scenes in one persistent R3F
canvas. The homepage and its separate illustration are unchanged. ScrollTrigger
pins a 100svh stage for 900vh of virtual travel, then releases it. Chapter
buttons and the skip/static-view controls work without a second scroll engine.

## Reproducible geometry

The existing [geographic pipeline](README.md) supplies the Delhi boundary and
overview GLB. The new corridor data is acquired separately:

```bash
python3 scripts/delhi/fetch-corridor.py /tmp/opencode/delhi-corridor
PYTHONPATH=/tmp/opencode/delhi-tools/root/usr/lib/python3/dist-packages \
  python3 scripts/delhi/prepare-corridor.py /tmp/opencode/delhi-corridor \
  /tmp/opencode/delhi-osm/blue-line.osm public/media/delhi
```

System Python with Shapely and PyProj also works without that `PYTHONPATH`.
Run from the repository root; the script also updates
`src/content/metro-corridor.json`, the compact railway coordinate module.
`corridor.json` / `.json.gz` retain the derived ODbL geographic database;
`corridor-sources.json` retains URLs, hashes, timestamp and feature counts.
No personal files or external model uploads are part of this pipeline.

Actual geography:

- EPSG:32643 with Rajiv Chowk origin `[77.2184, 28.6328]`; X east, Y up, Z south.
- Blue Line way `43766190`, 2.247 km of directed alignment.
- Supreme Court node `554257824`, Indraprastha node `554257831`.
- Approximately 789 m between station centres on the smoothed metric spline.
- 785 complete building ways, 961 road ways, two Yamuna river/bank segments.
- The mapped Supreme Court station building `351561046` is replaced by the
  walkable station, rather than ground-extruded into an obstructing solid.

Hero assets are generated directly in Three.js, preserving editable source:

| Module under `src/lib/metro-assets/` | Responsibility |
| --- | --- |
| `blueprint.ts` | Merged black occluders, crease outlines, rounded panels, physical sign textures, disposal |
| `geography.ts` | Real building polygons, deterministic floor courses, roads, railways, Yamuna |
| `station.ts` | Entrance, two stair flights, escalator, open gates, concourse, canopy, platform, physical final board |
| `train.ts` | Six separately posed coaches, end cabins, roof equipment/pantographs, bogies, rotating wheelsets, actual sliding leaves, seating, handles and gangways |
| `railway.ts` | Metric curved viaduct batches, pillars, rails, instanced sleepers, overhead catenary |
| `clearance.ts` | QA-only swept camera centreline checks against real asset triangles |

No downloaded hero models, videos or image sequences are used. No new runtime
dependency is added by this Metro extension. Existing QGIS/Blender exports remain
useful for the geographic overview; the editable procedural hero modules do not
require an additional Blender export step.

## State and rendering

`src/lib/metro-cinematic.ts` is the pure master sampler. Camera spline positions,
slerped orientation, FOV, six arc-length coach poses, wheel rotation, door leaves,
environment selection and display activation derive from progress alone.
Windows and doors are actual openings; the exterior transition passes through a
window opening. Train-relative camera coordinates remain relative through arrival.
The final composition holds from 96.5% to 100%.

Static geometry and crease edges are merged; repeated sleepers are instanced;
coach meshes share geometry. Geography is partitioned in 200 m tiles, viaducts
in 160 m batches. Frustum culling, fog, environment visibility and demand rendering
limit work. DPR starts at a maximum 1.25 and can regress to 0.8 under sustained
CPU submission pressure. This is not a GPU-timer-based adaptive-quality system.

Asset failure, unavailable WebGL, context loss, static view, disabled JavaScript
and reduced-motion preferences retain an attributed static map. Dynamic reduced
motion changes remove the canvas and its pinning. Hero resources are disposed on
unmount; cached overview GLB geometry remains loader-managed.

## Verification

See [METRO-VERIFICATION.md](METRO-VERIFICATION.md) for the actual final checks,
software-rendered timings, screenshot review and unresolved quality issues.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

For screenshot QA, start the production server on an unused local port and a
dedicated headless Chrome profile with CDP enabled. Example:

```bash
npm start -- --port 3015
google-chrome --headless=new --no-sandbox --disable-dev-shm-usage \
  --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader \
  --remote-debugging-port=9235 \
  --user-data-dir=/tmp/opencode/metro-journey-chrome about:blank
node scripts/delhi/check-browser.mjs
```

The QA script closes only that dedicated Chrome instance. Configure
`METRO_BASE_URL`, `METRO_CDP_URL` and `METRO_QA_OUTPUT` to use different ports or
an output directory. It captures the 13 requested progress positions at desktop
and mobile sizes, checks persistent canvas identity, reverse scrolling, resize,
900vh pinning and fallback cleanup. It reports draw calls, triangles, CPU render
submission time, rAF interval timing and a QA-only triangle clearance sweep.
CPU submission milliseconds are not GPU frame time or an FPS guarantee.

## Limits, not claims

- Station architecture, access paths, platform dimensions, train styling and
  cabins are plausible reference-based modelling, not surveyed reproductions or
  licensed manufacturer CAD. The model is not an engineering or safety plan.
- Only one directed Blue Line track is modelled; not a complete operational
  two-track corridor, full Metro network, service map or DMRC endorsement.
- Constant estimated 14 m rail elevation and flat terrain; no actual vertical
  alignment, topographical elevation dataset or surveyed stair geometry.
- Building ways only: incomplete and multipolygon buildings are omitted in the
  corridor extraction. Unmapped heights default to 10 m; floor courses are
  modelling approximations, not actual façade/window surveys.
- The overview still has incomplete outer-district road and building coverage;
  Yamuna data covers only the acquired central segment, not its complete length.
- No crowds, traffic simulation, city-wide landmark replicas, sound or bloom.
- Browser software WebGL QA is not a real desktop/mobile GPU performance audit.
  Do not call this AAA, survey-grade or award-ready on the basis of unit tests.
- This is a cinematic study, not a confirmed BSides route or venue. Event date
  and venue remain TBA. Data © OpenStreetMap contributors, ODbL 1.0.
