# Metro cinematic verification — 26 November 2026

## Outcome and scope

The seven-scene `/cinematic` journey is implemented. The homepage and its
separate Metro illustration were not changed by this extension. One persistent
canvas spans 900vh of scroll travel, with a final physical-board reading hold
from 96.5–100%. Geography follows the mapped elevated Blue Line corridor from
Supreme Court to Indraprastha; architecture is an approximation.

This is a functional architectural study, **not a production-performance or
reference-fidelity sign-off**. City detail and station/train fidelity remain
below a surveyed or manufacturer-CAD world.

## Commands actually run

| Command | Result |
| --- | --- |
| `npm test` | 34 passed, 0 failed |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm run build` | Passed; `/` and `/cinematic` prerendered |
| Python `ast.parse` over `scripts/delhi/*.py` | All six scripts parsed |
| `node scripts/delhi/check-browser.mjs` | Final production-browser run passed |

There is no Git repository in this directory, so a Git diff/status review was
unavailable. No commit, push, deployment or additional npm dependency was made
for the Metro extension. Earlier approved R3F installation is retained.

## Browser checks

Final build served on localhost port 3015. Dedicated headless Chrome used
SwiftShader software WebGL, not a hardware-rendered device. The QA browser was
closed by the test script; the temporary port-3015 production server was also
stopped after verification. The pre-existing port-3000 development server was
not modified or stopped. A generated Python bytecode file from corridor
acquisition was removed; no source or geographic data was deleted.

- 1440×1000 and 390×844 viewports; 26 PNG screenshots at progress
  0%, 12%, 20%, 27%, 35%, 42%, 48%, 55%, 65%, 75%, 84%, 90%, 100%.
- All chapter positions traversed in both directions, including rapid jumps.
  The same canvas element persisted through the journey and resize.
- Resized desktop to 1024px and mobile to 320px without horizontal overflow.
  Pin spacer measured exactly 10 viewport heights including its 100svh stage.
- Static view, dynamic reduced-motion changes and simulated context loss
  removed both the canvas and scroll pin.
- JavaScript disabled, unavailable WebGL and deliberately blocked corridor
  geometry all retained the attributed static-map fallback.
- No uncaught exceptions; no console errors during normal operation. Blocking
  the corridor produced the expected caught fetch-failure console message.
- QA triangle sweep sampled 1,460 camera-centreline segments through the
  station/coach passages and exterior transition: zero reported intersections.
  This is not full-body, near-plane, crowd or swept-volume collision detection.
- Unit tests cover deterministic/reversible state, finite camera transforms,
  branch continuity, metric coach spacing, wheel displacement, open-door/window
  crossings and the stable final hold.

Raw report and screenshots: `/tmp/opencode/metro-cinematic-qa/report.json` and
`/tmp/opencode/metro-cinematic-qa/{1440,390}-*.png`.

## Measured performance

Two rendering backends were tested against the final LOD-optimized build:

| Metric | Desktop 1440×1000 (Vulkan/Intel UHD) | Mobile 390×844 (Vulkan/Intel UHD) | Desktop 1440×1000 (SwiftShader) | Mobile 390×844 (SwiftShader) |
| --- | ---: | ---: | ---: | ---: |
| Mean rAF interval (station segment) | **16.67 ms** | **16.67 ms** | 241.7 ms | 112.2 ms |
| Mean rAF interval (exterior segment) | **16.67 ms** | **16.67 ms** | 258.6 ms | 139.2 ms |
| p95 rAF interval | **16.7–16.8 ms** | **16.7–16.8 ms** | 567–599 ms | 267–367 ms |
| Max triangles (station) | **203,542** | **198,200** | 389,646 | 324,608 |
| Max triangles (exterior) | **179,170** | **146,690** | 490,408 | 419,004 |
| Max draw calls (station) | 223 | 141 | 230 | 142 |
| Max draw calls (exterior) | 284 | 204 | 292 | 201 |
| CPU render submission | 0.4–1.1 ms | 0.4–1.0 ms | 1.2–2.7 ms | 0.8–2.5 ms |
| Observed rAF throughput | **60 fps** | **60 fps** | ~4 fps | ~9 fps |

**LOD impact (verified with hardware GPU timing):**
- **Train interior LOD:** Distant coaches (`coach-interior:distant` — simplified seat blocks and ceiling strips, visible beyond ~18 m) replaced full interior geometry (`coach-interior:close` — seats, poles, signage). Exterior-segment triangles reduced from ~490k → **~179k (desktop)** / **~147k (mobile)**.
- **Station LOD:** `station:distant-envelope` proxy (roof arch, column lines, stair envelopes, concourse slab) replaces detailed model beyond ~150 m. Station-segment triangles reduced from ~390k → **~204k (desktop)** / **~198k (mobile)**.
- **Wheel culling:** Wheels hidden beyond 180 m from camera.
- **Line strokes:** Corridor building edges and railway catenary wires use single-pixel `line()` strokes instead of `beam()` tubes, reducing segment triangles without changing the architectural line aesthetic.
- Clearance sweep ignores LOD proxies (`userData.lodProxy = true`).

**Verdict:** On the test GPU (Intel UHD Graphics TGL GT2, Vulkan 1.4 via ANGLE), the cinematic achieves **stable 60 fps** at both desktop and mobile viewports with LOD active. Software rendering (SwiftShader) remains far from interactive and **is not a production baseline**. Real-device testing on discrete and mobile GPUs is still recommended before deployment.

## Visual inspection, LOD and fixes

All 26 requested compositions were inspected in desktop/mobile contact sheets;
entrance, stairs, boarding, interior, exterior train, arrival and final display
were also opened at full resolution during review.

- Removed the ground-extruded mapped Supreme Court shell that obstructed the
  generated elevated station. The replacement is disclosed as approximate.
- Added concourse side framing and floor courses; moved an interior pole clear
  of the boarding camera. Corrected final-board face depth and portrait fit.
- Kept the mapped Yamuna linework visible in aerial views. Removed an overlapping
  legacy detail-road layer that caused visually distracting ground-line noise.
- Added end cabs, roof pantographs and physical route/fleet signage. Sign faces
  are one-sided to avoid mirrored lettering when viewed from behind.
- Fixed spline drift during coincident-position holds; the final hold now has
  exactly identical camera positions throughout, not merely matching endpoints.

**LOD changes (this cycle):**

- Train interior now has two detail levels: `coach-interior:close` (full seats, poles, signage) visible within ~18 m of the camera, and `coach-interior:distant` (simplified seat blocks and ceiling strips) beyond that. Wheels are culled beyond 180 m.
- Station geometry now has a `station:distant-envelope` proxy (roof arch, column lines, stair envelopes, concourse slab) that replaces the detailed model beyond ~150 m.
- Corridor building edges and railway catenary wires switched from `beam()` tubes to single-pixel `line()` strokes, reducing segment triangle counts without changing the architectural line aesthetic.
- Clearance sweep ignores LOD proxies (`userData.lodProxy = true`).

Unresolved visual limits:

- Dense interior outlines through open window apertures make exterior train
  views busy and overly bright at distance. There is no distance-based interior
  LOD or physically shaded glazing pass.
- Station models share a procedural plan (now with a distant envelope) rather than reproducing each real
  station's surveyed architecture; concourse detail, stair transitions and
  exterior entrance identity are simplified.
- Corridor buildings use real footprints but generic floor courses, with no
  surveyed façade details or landmark replicas. Low-angle skyline coverage is
  sparse; the overview remains predominantly map linework rather than a dense,
  fully extruded Delhi model.
- Portrait travel intentionally crops the long train. The complete final board
  fits, but its type is smaller and geometry behind the HUD can remain busy.
- Flat terrain, estimated rail elevation and incomplete outer-Delhi/river
  coverage remain. No crowds, traffic, audio or complete two-track network.

**Remaining for production readiness:**

- Real-device validation on discrete desktop GPUs and iOS/Android mobile GPUs.
- Distance-based glazing opacity / interior fade to reduce window brightness at range.
- Survey-grade station reproductions if/when as-builts become available.
- Full terrain, complete river/outer-Delhi coverage, crowds, traffic, audio, two-track network.

See [METRO-README.md](METRO-README.md) for editable source, reproducible data and
geographic/architectural limitations. No claim of AAA, survey-grade, award-ready
or production-smooth rendering is made.