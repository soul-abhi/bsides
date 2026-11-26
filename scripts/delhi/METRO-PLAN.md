# Metro cinematic implementation plan

## Scope

Replace the isolated `/cinematic` atlas with the seven-scene Metro journey.
Preserve the homepage, its earlier illustration and its tests. Existing local
changes are not in Git; no commit, reset, push or deployment is authorized.

## Art direction

World: black `#000000`, occluders `#020304`, secondary steel `#56616b`, architectural
edges `#bfc8d0`, hero edges/signage `#f3f5f7`. Existing JetBrains Mono supplies
transport captions; physical station signs use a restrained sans-serif face.
One immersive image fills the viewport. Small transport-style chapter marks sit
along its lower edge; large marketing headlines disappear during walkthroughs.
The memorable element is the physical information board at the end, not HTML.
No colored materials, bloom, illustrated UI cards or triangle wireframes.

## Geographic evidence

- Existing NCT boundary, city roads and four Metro routes are retained.
- Verify Blue Line Supreme Court → Indraprastha elevated alignment, actual OSM
  station positions, local buildings, roads, river and infrastructure.
- Maintain EPSG:32643 with the existing Rajiv Chowk local origin.
- Metro elevation, station interiors, entrances and train model are explicitly
  reference-based approximations, not surveyed reproductions or a service map.
- All source URLs, attribution and editable derived data remain available.

## Implementation order

1. Fetch bounded public OSM corridor extracts and complete relevant relation data.
2. Derive one directed, metric railway spline with station distances and a shared
   arc-length table; retain real building footprints and river geometry.
3. Implement deterministic state sampling: 0–12 overview; 12–27 descent;
   27–42 walkthrough; 42–55 boarding; 55–75 exterior travel;
   75–90 arrival/exit; 90–100 announcement, with a final reading hold.
4. Generate reusable architectural geometry: openings rather than solid train
   walls; actual door leaves; curved cabin/roof, bogies, seating and handles;
   stairs, escalators, gates, station canopy, viaduct and catenary.
5. Batch static solids/crease edges and instance repetitive components. Keep
   named moving nodes and camera anchors. Generate reproducibly from source.
6. Integrate in the same R3F canvas, with 900vh pinning and demand rendering,
   progressive geography loading, distance fading, adaptive DPR and fallbacks.
7. Test pure state, train spacing and wheel rotation, door/camera clearance,
   forward/reverse equivalence, camera continuity, endpoint framing and resize.
8. Capture 0/12/20/27/35/42/48/55/65/75/84/90/100 percent screenshots. Inspect
   desktop/mobile, measure renderer workload and frame intervals, disclose
   approximations and unresolved problems. Do not claim AAA/production quality
   based solely on passing tests or software-rendered browser screenshots.

## Dependencies

Use installed Three.js, R3F, GSAP and Python GIS tools. Drei is optional, not
needed for the current design. No new runtime package is planned.
