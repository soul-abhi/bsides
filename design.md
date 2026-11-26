# BSides Delhi — Website Design and Animation Specification

## Source and scope

| Item | Value |
| --- | --- |
| Source repository | `/home/abhishek/tech/zerochill` |
| Requested and inspected branch | `besides2027` |
| Inspected commit | `a05e1f70996eaf6c79754001e671f04c69d474aa` |
| Inspection date | 24 November 2026 |
| Public website | BSides Delhi security-community landing page at `/` |
| Deliverable | `/home/abhishek/tech/besides/design.md` only |

This document records the design actually implemented on the inspected branch, including its exact colors, typography, page structure, interactive components, responsive rules, assets, and animation settings. It is a source-based reconstruction guide, not a new website implementation. No website code was copied into this folder and the source repository was not modified.

**Important:** `besides2027` is the branch name, not a confirmed event year. The public content does not announce a date, year, or exact venue. The CTF programme is explicitly proposed, and its mission scenario is fictional.

The values below were checked against source files and the lockfile. Browser appearance, interaction testing, and a complete accessibility audit were not performed for this documentation task. Recommendations and remaining checks are identified separately from implemented behavior.

## 1. Design intent

**A quiet, near-black security transmission: pale-green ASCII artwork and terminal-like details contrasted with large, elegant serif typography.**

- Brand: **BSides Delhi**; independently organised, community-run security events.
- Mood: restrained, technical, mysterious, editorial, and research-led.
- Main motif: an outstretched **ASCII cicada**, not a raster illustration or a live 3D model.
- Visual language: numbered sections, uppercase metadata, geographical coordinates, dotted maps, network routes, fine rules, and directional arrows.
- Composition: a centered hero followed by spacious editorial sections and interactive schematics.
- Surfaces: flat, predominantly square-edged; separation comes from lines and spacing rather than elevated cards.
- Motion: subtle entrances and slow specimen movement, with explicit interaction feedback.
- The implemented public site has **one dark palette and no theme-switch control**.

### Preserve when reproducing

The recreation must keep the contrast between expressive serif headings and precise monospaced utility text. It must retain the centered, borderless hero specimen, the green-on-black palette, the numbered narrative, and the distinction between confirmed chapter information and proposed CTF content.

## 2. Technology and active composition

### Packages used by the public design

Versions are from `package-lock.json`, not merely the version ranges in `package.json`.

| Technology | Locked version | Role |
| --- | --- | --- |
| Next.js | `16.3.6` | App Router, root layout, metadata, fonts, routing |
| React / React DOM | `19.2.8` | Components and interactive state |
| TypeScript | Used throughout | Typed content, components, motion helpers |
| Tailwind CSS | `4.3.3` | Utilities and theme aliases |
| GSAP | `3.15.0` | Intro handoff, hero entrance/parallax, section entrances, mission-detail entrance |
| `@gsap/react` | `2.1.2` | Scoped GSAP lifecycle and cleanup |
| Anime.js | `4.5.0` | ASCII animation, pointer response, packet travel, tactile action glyphs |
| CSS animations/transitions | Browser-native | Cursor blink, community link drawing/pulse, color and state changes |
| SVG | Browser-native | ASCII text viewport, chapter schematic, mission topology, favicon |
| HTML video | Browser-native | Prerendered facility-construction intro |

Three.js `0.186.1`, OGL `1.0.11`, and vgpu `0.5.0` are also in the lockfile, but are **not used by the mounted public homepage design**. They belong to retained experiments or other components. They must not be described as the engine behind the current cicada or maps.

### Homepage composition

```text
RootLayout
  Fonts + globals.css + signal.css + metadata
  Home
    TactileActions (main wrapper)
      VoidLanding
        Preloader
        SiteNav
        Ingress / hero
        CommunityNetwork
        Statement / fictional mission briefing
      MissionRoute
      Timeline / proposed two-round format
      Operation / event status
      Protocol / proposed rules
      SiteFooter
```

The layout also mounts an existing visitor utility. That is not a visual-design dependency and is outside this document's replication scope; it should not be copied merely to recreate the appearance.

## 3. Color theme

### Core palette: six solid brand/UI colors

| Semantic role | Existing CSS token | Exact value | Usage |
| --- | --- | --- | --- |
| Signal / accent | `--signal` | `#C7EFBF` | Wordmark, selected states, CTA fill, cicada, highlighted text, routes, focus outline |
| Page background | `--signal-bg` | `#060906` | Near-black, green-tinted page canvas; dark text on filled buttons |
| Secondary surface | `--signal-surface` | `#0A100B` | Footer background and selected mission-row background |
| Primary text | `--signal-text` | `#E1EDDD` | Large headings and important content |
| Body text | `--signal-body` | `#B3BFAE` | Paragraphs, inactive navigation, default mission rows |
| Muted text | `--signal-muted` | `#91A18D` | Metadata, indices, coordinates, captions, supporting labels |

**Additional intro color:** `#000000` is the true-black preloader background. It is also used in CSS masks, which are transparency controls rather than additional brand colors.

`#18231A` remains as the legacy Tailwind utility `--color-iron-600`. It is not a seventh core `--signal-*` color.

### Rules, texture, and glow

| Effect | Value | Usage |
| --- | --- | --- |
| Standard divider | `rgb(199 239 191 / 16%)` | Section borders, internal separators, unselected outlines |
| Strong divider | `rgb(199 239 191 / 36%)` | CTA outlines, selected-route base, prominent separators |
| Hero texture | Accent at `3%` opacity | Very faint vertical repeating lines |
| Mission grid | Accent at `2%` opacity | Horizontal and vertical drafting grid |
| ASCII glow color | Accent at `22%` opacity | Local SVG-text drop shadow; not a global UI shadow |
| Community land | Accent, element opacity `0.42` | Dotted continent silhouettes |
| Chapter connection | Accent, opacity `0.65` | Thin curved line from Delhi to selected chapter |
| Reached mission segments | Accent, opacity `0.65` | Drawn route up to the selected stage |
| Footer specimen | Element opacity `0.5` | Secondary, static cicada |

There are no colorful gradient panels. The gradients in the active CSS produce subtle line textures and fades/masks.

### Exact reusable token block

```css
:root {
  --signal: #c7efbf;
  --signal-bg: #060906;
  --signal-surface: #0a100b;
  --signal-text: #e1eddd;
  --signal-body: #b3bfae;
  --signal-muted: #91a18d;
  --signal-rule: rgb(199 239 191 / 16%);
  --signal-rule-strong: rgb(199 239 191 / 36%);
  --signal-serif: var(--font-cormorant), "Times New Roman", serif;
  --signal-mono: var(--font-jetbrains-mono), ui-monospace, monospace;
}
```

### Tailwind compatibility aliases

- `vermilion`, `tangerine`, `amber`, `cream`, and `rose` all map to `#C7EFBF` in the default utility palette. Their names do **not** imply orange, cream, or pink in the current design.
- `iron-950` maps to page background; `iron-900` to surface.
- `bone` maps to primary text; `ink-300` to body; `ink-400` to muted.
- The older warm `--rule` and `--rule-strong` variables are not the active `--signal-rule` tokens.
- Legacy `data-theme="deep"` and `data-theme="light"` CSS remains in `globals.css`; the public homepage does not mount the old theme toggle.

### Contrast calculations

Calculated using the WCAG relative-luminance formula for **opaque solid colors**, before element opacity or compositing.

| Foreground | On page `#060906` | On surface `#0A100B` |
| --- | --- | --- |
| Accent `#C7EFBF` | `15.75:1` | `15.14:1` |
| Primary text `#E1EDDD` | `16.54:1` | `15.90:1` |
| Body `#B3BFAE` | `10.46:1` | `10.06:1` |
| Muted `#91A18D` | `7.32:1` | `7.04:1` |

These solid text pairings exceed AA text-contrast thresholds. This is not a claim of complete WCAG compliance: translucent rules, faded artwork, tiny labels, interactive states, and actual rendered output need separate review.

## 4. Typography

### Font families

| Role | Font | Implementation |
| --- | --- | --- |
| Display and brand | **Cormorant Garamond** | `next/font/google`; weights `300`, `400`, `500`; normal and italic; Latin subset |
| Body, controls, metadata, ASCII | **JetBrains Mono** | `next/font/google`; Latin subset |
| Serif fallback | `"Times New Roman", serif` | Used if the display font is unavailable |
| Mono fallback | `ui-monospace, monospace` | Used if the mono font is unavailable |

The inherited body base is `16px` / `1.7`. Individual content blocks override this, commonly to `11–14px` with generous leading.

### Implemented desktop scale

| Element | Size / line height | Weight and treatment |
| --- | --- | --- |
| Navigation wordmark | `30px / 1` | Serif; tracking `0.045em` |
| Wordmark chapter suffix | `10px` | Mono; tracking `0.12em` |
| Hero title | `clamp(80px, 9.2vw, 134px) / 0.86` | Serif `300`; tracking `-0.045em`; Delhi italic |
| Hero transmission | `24px / 1.2` | Serif italic `400` |
| Hero message heading | `clamp(26px, 2.65vw, 38px) / 1.12` | Serif `400`; tracking `-0.02em` |
| Hero paragraph | `12px / 1.85` | Mono; maximum width `590px` |
| Main section heading | `clamp(44px, 5.1vw, 74px) / 0.98` | Serif `400`; tracking `-0.035em`; balanced wrapping |
| Emphasised heading words | Inherit heading size | Italic, accent, weight `300` |
| Editorial prose | `14px / 1.95` | Mono |
| Facts: 09 / 15 / 24h | `68px / 1` | Serif `300`; tracking `-0.04em`; h suffix `40px` |
| Mission title in detail | `36px / 1.1` | Serif `400`; tracking `-0.025em` |
| Chapter detail title | `38px / 1.15` | Serif `400`; tracking `-0.03em` |
| Round title | `clamp(34px, 3.5vw, 50px) / 1` | Serif `400`; tracking `-0.03em` |
| Round number | `60px / 1` | Serif `300`; muted at `0.6` opacity |
| Schedule item title | `29px / 1.1` | Serif `400` |
| Rule title | `27px / 1.15` | Serif `400` |
| Footer invitation | `clamp(60px, 7.7vw, 108px) / 1` | Serif `300`; tracking `-0.04em` |
| Buttons and text links | Usually `11px` | Mono; button tracking `0.06em` |
| Section labels / eyebrows | Usually `9px` | Mono, uppercase; tracking about `0.09–0.1em` |
| Supporting labels | Usually `8–10px` | Mono, muted |

### Text behavior

- Main section headings preserve explicit line breaks via `white-space: pre-line`.
- Hero paragraphs use `text-wrap: pretty`; section headings use `text-wrap: balance`.
- Titles use tight negative tracking; metadata uses positive tracking.
- Italic serif emphasis is a signature feature, not a separate font family.
- ASCII uses `16px` SVG text, `17.6` units between rows, `9.6` units per character, no ligatures, and no added letter spacing. The SVG then scales as a complete illustration.

## 5. Layout, spacing, and surfaces

### Containers and grids

| Area | Implemented geometry |
| --- | --- |
| Navigation inner wrapper | Maximum width `1440px`; centered; desktop padding `22px 48px` |
| Sections / readout / footer inner | Maximum width `1344px`; centered |
| Desktop section spacing | `clamp(70px, 8.8vw, 128px)` top and bottom |
| Editorial layout | Two equal columns with `9%` gap |
| Mission explorer | `0.85fr / 1.25fr` columns with `8%` gap |
| Community explorer | `1.5fr / 1fr` columns with `7%` gap |
| Two-round format | Equal columns; shared top/bottom rules; central divider |
| Infrastructure summary | `1fr / 2fr` with `8%` gap; list internally two columns |
| Hero readout | Three columns with vertical separators |
| Footer | Large invitation left; compact cicada right; utility row below |

### Spacing language

The existing CSS uses explicit component values, not a complete named spacing-token system. Common values include `8`, `12`, `16`, `20`, `22`, `24`, `28`, `30`, `32`, `35`, `38`, `42`, `48`, `56`, `60`, `66`, `68`, and `128px`, plus fluid percentage gaps.

- Desktop outer gutter: `48px` at viewport widths up to `1440px`.
- Intermediate gutter: `32px` at widths up to `1100px`.
- Mobile gutter: `22px` at widths up to `640px`.
- Section-label bottom margin: `48px` desktop, `35px` mobile.
- Section intro bottom margin: `56px` desktop, `35px` mobile.
- Prose paragraph separation: `23px` desktop, `20px` mobile.
- Borders: generally `1px`, using standard or strong signal rules.
- Public controls, panels, and rows have no designed rounded-card treatment.
- General cards do not use drop shadows; glow is reserved for the ASCII specimen.
- The favicon is an exception: its `48 × 48` background has an `8`-unit corner radius.

### Hero composition

1. Absolute-positioned navigation at the top; it is **not fixed or sticky**.
2. Tiny transmission metadata at the two upper corners.
3. Centered BSides Delhi title.
4. Italic transmission line with blinking rectangular cursor.
5. Monospaced coordinate/status line.
6. Borderless ASCII cicada and its controls.
7. Community headline and supporting paragraph.
8. Filled primary CTA and understated secondary text link.
9. Date/venue/proposed-programme scope note.
10. Ruled information readout beneath the main hero.

Desktop hero core: `min-height: min(920px, 100svh)`; padding `151px 28px 45px`, with breakpoint adjustments. Default specimen width is `min(560px, 70vw)`.

The hero texture is a very faint vertical repeat with a bottom fade. The coordinate line is decorative and hidden from assistive technology.

## 6. Page sections and content

| Order | Section / anchor | Main content and design |
| --- | --- | --- |
| Before page | Intro overlay | White wireframe facility construction on true black; video, then dissolve |
| Hero | `#main-content` | BSides Delhi identity; “New Delhi. Independent by design.”; “Talks. Workshops. Capture the flag.”; cicada; Event updates / Explore the CTF |
| `01` | Community / `#community` | “Local people. A global conversation.”; four programme categories; interactive chapter schematic |
| `02` | Mission concept / `#about` | “A fictional war. A real cyber-range.”; editorial briefing, scope note, proposed-programme disclaimer; `09`, `15`, `24h` facts |
| `03` | Network route / `#mission` | “The route to the control room.”; nine stage selectors, schematic, selected objective, Previous / Next |
| `04` | Proposed format / `#timeline` | “Two rounds. One final objective.”; Online Jeopardy / Attack-Defence; physical-range infrastructure |
| `05` | Event status / `#root-protocol` | “Delhi is the place. The date is next.”; five status entries and official-announcement link |
| `06` | Proposed rules / `#rules` | “Rules of engagement.”; four numbered boundaries |
| Footer | End of transmission | “Keep the channel open.”; Follow the chapter; static cicada; official links; scope and affiliation disclaimers |

### Community explorer

- Five chapters: **Delhi, Bangalore, Mumbai, London, Las Vegas**.
- Programme strip: Research talks, Hands-on workshops, Security villages, Capture the flag.
- Default selection: Delhi.
- SVG viewBox: `0 0 720 320`; approximate continent outlines, not geographic boundary/travel data.
- Dot pattern: `8 × 8` units, circles of radius `1.2`.
- Connection: quadratic curve from Delhi to selected chapter; redrawn when selection changes.
- Active point radius: `4`; inactive points: `2.5`; active pulse circle: radius `10` before animation.
- Selection updates the chapter name, country, description, coordinates, destination label, and official website link.
- City selectors are buttons with `aria-pressed`; the detail region announces updates politely.
- Links represent independently organised chapters, not extra venues for the Delhi event.

### Mission explorer

| Stage | Name | Area |
| --- | --- | --- |
| `01` | Mission Briefing | Operations |
| `02` | External Perimeter | External network |
| `03` | DMZ Breach | Demilitarised zone |
| `04` | Government Network | Government services |
| `05` | Corporate Network | Enterprise IT |
| `06` | Identity Core | Identity infrastructure |
| `07` | Security Gateway | IT / OT boundary |
| `08` | Industrial Network | SCADA / OT |
| `09` | Final Control Room | Final objective |

- Default selection: stage `01`.
- Each detail contains an area/number eyebrow, title, objective, description, and three system labels.
- SVG viewBox: `0 0 510 260`.
- Nine node centers form a serpentine route:

```text
(65,38)  → (255,38) → (445,38)
                         ↓
(65,123) ← (255,123) ← (445,123)
   ↓
(65,208) → (255,208) → (445,208)
```

- Node boxes: `28 × 28` units, centered on each point.
- Base route: `1`-unit stroke, dash pattern `3 6`.
- Selected node: accent-filled with dark number; earlier nodes: accent outlines.
- Selected-route segments draw up to the chosen index; packet radius is `3.2`.
- Previous is disabled at stage `01`; Next is disabled at stage `09`.
- Clicking a stage on mobile scrolls its workspace into view.
- This is **an explorable design**, not real challenge completion, unlocks, scoring, or live telemetry. “Reached” visual classes indicate the selection index only.

### Proposed competition format and rules

- Online Jeopardy: proposed `24-hour` qualifier; top `15` teams advance.
- Attack-Defence: proposed `24-hour`, in-person final on an isolated network.
- Infrastructure list: connected networks/VLANs; routers, switches, firewalls; Windows/Linux; corporate and identity services; monitoring; simulated SCADA/OT devices.
- Status entries: BSides Delhi date, Delhi/NCR venue, CTF registration, online qualifier, Attack-Defence final.
- Four rules: maximum four team members; remain in scope; keep findings within the team; respect organisers and participants.
- Dates remain pending and registration is not presented as open.

### Routing and links

- Top navigation: Community, Mission stages, Schedule, Rules, plus an Updates CTA.
- Main Updates destination: `https://bsidesdelhi.com/`.
- Footer destinations: official chapter, public organiser contact, rules, global BSides community, and chapter Instagram.
- External links generally use `target="_blank"` and `rel="noopener noreferrer"`.
- `/sponsor` currently redirects to `/`. Sponsor content is not mounted on the public homepage.

## 7. Component rules and states

### Buttons and text links

| Variant / state | Implemented behavior |
| --- | --- |
| Outline button | Accent text, transparent background, strong 1px border; minimum height `48px`; padding `12px 24px`; `30px` content gap |
| Filled button | Accent background/border with page-background text |
| Small button | Minimum height `38px`; padding `8px 16px`; `10px` text; `24px` gap |
| Text link | Accent text; bottom strong rule; `12px` vertical padding; `24px` content gap |
| Outline hover | Accent-filled; dark text; accent border |
| Filled hover | Primary-text color `#E1EDDD` replaces the accent fill and border |
| Link hover | Underline/bottom rule becomes full accent |
| Focus-visible | Global `2px` accent outline, offset `5px` |
| Active / press | Anime.js scales the action glyph/label to `0.88`; the hit target itself is not scaled |
| Disabled | Used for mission boundaries and pulse while paused; muted or reduced opacity, no enabled tactile response |
| Loading / error | No asynchronous loading/error variants implemented for these controls |

Default hover transitions: `180ms ease`. Reproduction must use semantic tokens rather than introducing unrelated colors for these states.

### Navigation and mobile drawer

- Desktop: horizontal wordmark, four links, Updates action.
- At `900px` and below: desktop link row hides; a plus/minus toggle opens an in-flow dropdown beneath the navigation.
- Toggle exposes `aria-expanded`, `aria-controls`, and changing Open/Close navigation labels.
- Escape closes the drawer and returns focus to the toggle.
- Outside pointer interaction and selecting a drawer link also close it.
- Opening/closing the drawer is a conditional render, **not a sliding-panel or height animation**.
- There is CSS for `aria-current` link styling, but no implemented scroll-position tracking for section links.
- Loading, disabled, and error states are not defined for the drawer.

### Mission stage row and detail

- Default row: body text, muted number, dim arrow, `57px` minimum desktop height, bottom rule.
- Selected row: surface background, accent text/number/arrow, `16px` left inset.
- Hover: accent text; color/background/padding transitions run for `200ms ease`.
- Native buttons support pointer, touch, Tab, Enter, and Space.
- Detail uses `aria-live="polite"` and `aria-atomic="true"`; it remains readable during entrance motion.
- Loading/error/empty states are not implemented because the nine stages are static local content.
- Long descriptions should wrap within the workspace; adding more content must not rely on the current minimum height to prevent overlap.

### Chapter selector and detail

- Default city buttons: body text and a small plus glyph.
- Selected city: accent text and filled-dot glyph; `aria-pressed="true"`.
- Minimum city-button height: `44px`.
- Selection is local state, not an API request; no loading/error states are implemented.
- The selected description reserves `85px` minimum height on larger screens, removed on mobile.
- Official link text remains visible without depending on map interpretation.

### ASCII controls

- Send pulse: momentary specimen highlight/wing response; disabled while paused.
- `Aa` / `01`: toggles ordinary shading characters and binary-like characters; uses `aria-pressed`.
- Pause / Play: suspends or resumes the specimen's Anime.js motion and its sparse transmissions.
- Compact footer specimen: no controls, no background transmissions, no ongoing specimen animation.
- Desktop controls are small; mobile uses `44 × 44px` minimum targets.

### Overflow and empty-content guidance

The current design uses static populated content; it has no general empty-state system. A recreation should preserve wrapping paragraphs, flexible list gaps, and narrow-screen stacking. It must not convert labels to unreadable clipped text to accommodate longer copy. Any future remote-data loading/error treatment would be a new feature, not part of the copied design.

## 8. Animation specification

**Summary:** GSAP handles page choreography; Anime.js handles the living ASCII specimen and interaction-driven motion; CSS handles small visual effects; the intro's construction animation is an existing video.

GSAP duration values below are expressed in **seconds**; Anime.js values in the source are **milliseconds**.

### 8.1 Facility-construction preloader — video + GSAP

Source: `src/components/preloader.tsx`, `src/components/void-landing.tsx`, root layout, and `.pre*` rules in `globals.css`.

- Asset: `public/media/preloader-facility.mp4`, served as `/media/preloader-facility.mp4`.
- Verified media metadata: `1920 × 1080`, `16:9`, `20fps`, `10.000s`, `4,979,210 bytes` (about `4.75 MiB`).
- Appearance is described by existing source comments as a white wireframe facility constructing itself on true black; the video was not visually reviewed here.
- Playback rate: `1.35×`, so an uninterrupted clip plays in approximately `7.41s`.
- Full-screen fixed overlay: `z-index: 60`; page scroll is temporarily locked.
- Centered plate width: `min(100vw, calc(100svh * 16 / 9))`; it preserves the complete 16:9 frame with black surrounding space.
- Video is muted, inline, and automatically played through JavaScript.
- On reveal: GSAP scales the plate to `1.09` over `0.95s`, `power2.in`, while dissolving the overlay using `autoAlpha: 0` over `0.95s`, `power2.inOut`.
- Hero opening and fade-out overlap; the reveal is triggered by the video's end, not by an arbitrary normal-motion timer.
- Video error, rejected playback, or a `13,000ms` guard also release the page.
- A `void-intro` cookie skips repeat intros for `600s` (10 minutes); the layout reads the flag before paint to prevent a flash.
- Reduced motion: no video source is selected; hold for `900ms`, then fade for `0.5s`, without plate scaling. **No still/poster image is mounted**, despite an older comment referring to an assembled still; the implemented hold is black.
- Without JavaScript, the preloader is hidden through a `noscript` style.

The facility motion is **prerendered footage**, not a Three.js scene rendered by the page.

### 8.2 Hero entrance — GSAP stagger

Source: `src/components/sequence/ingress.tsx`.

- Trigger: preloader `onOpen` changes the hero's `opened` state.
- Targets: elements with `.signal-hero__reveal` — title, transmission, specimen wrapper, message block, actions.
- Entrance: from `y: 18px` to the resting position.
- Duration: `1.1s`; stagger: `0.1s`; easing: `power3.out`.
- This is a **translation-only entrance**, not an opacity fade, text scramble, typewriter effect, or per-letter animation.
- Disabled for reduced-motion visitors.

### 8.3 Hero specimen parallax — GSAP ScrollTrigger

- Target: `.signal-hero__sigil` wrapper.
- Move: `y: -38px` as the hero scrolls out.
- Start: `top top`; end: `bottom top`; scrub: `1`; easing: `none`.
- This is a small scroll-linked translation, not a pinned cinematic or continuous 3D fly-through.
- Disabled for reduced motion.
- The specimen Pause button controls its internal Anime.js animation; it does not disable this separate scroll parallax.

### 8.4 Section entrances — GSAP ScrollTrigger

Source: `src/components/section-reveal.tsx`.

- Targets: each `[data-reveal]` inside a section.
- Entrance: from `y: 22px`; duration `0.9s`; easing `power3.out`.
- Trigger: each element reaches `top 94%` of the viewport.
- Plays once per trigger; there is no shared section stagger configured.
- Important copy is **not opacity-hidden** before its reveal.
- Reduced motion bypasses the animation.

### 8.5 Living ASCII cicada — Anime.js timeline + SVG text

Sources: `src/components/cicada-sigil.tsx`, `src/lib/cicada-ascii.ts`.

**Rendering**

- Uses the supplied character artwork, preserving its spaces and line structure.
- Padded character grid: **101 columns × 22 rows**.
- SVG artwork viewBox: **`0 0 969.6 387.2`**.
- Separate SVG `<text>` layers: body, left wing, right wing. Only the two outer wings rotate.
- Rows use `textLength` and `lengthAdjust="spacingAndGlyphs"` so the entire composition fits even with browser minimum-font preferences.
- Static original artwork is present in the initial render; no raster image or canvas is necessary.

**Slow life cycle**

- Anime.js `createTimeline`: looping, initially paused, `24fps` target, default `inOutSine` easing.
- Clock: `0 → 20` over `20,000ms`, linear, driving character shimmer.
- Vertical lift sequence: `-2.1 → 0.7 → -1.6 → 0px`, over `4800 / 5400 / 4600 / 5200ms`.
- Left-wing angle sequence: `-1.1, -0.4, -0.95, -0.25, 0.85, 0.2, -0.6, 0°` over `4500 / 2500 / 280 / 420 / 4100 / 3100 / 3000 / 2100ms`.
- Right-wing angle sequence: `0.7, -0.3, 1.05, 0.3, -0.7, 0.65, 0°` over `5200 / 3900 / 320 / 480 / 4500 / 3600 / 2000ms`.
- The short wing segments create a small asymmetric twitch amid slower breathing; it is not a walking/flying sprite loop.
- Character updates are throttled to about **18 updates per second** and only changed rows are written.

**Character shimmer and pointer response**

- Shading ramp: `.:-=+*#%@`.
- A moving scan region increases local character density; the scan clock advances about `10` character columns per second.
- Mouse position creates a localized highlight near the pointer and a very small shared angular response.
- Pointer smoothing: `360ms` for x/y, `450ms` for strength; `outCubic`.
- Pointer leave: return to center and remove influence over `650ms`.
- Pointer-follow behavior applies only to mouse pointers; touch visitors still have explicit controls.

**Send pulse**

- Pulse strength: `0 → 1` in `80ms`, then `1 → 0` in `1600ms`; `outCubic`.
- Brightens ASCII shading, adds approximately `1.2°` opposing wing response, and increases glow from `8px` up to `18px`.
- Triggered on demand, not a continuously flashing effect.

**Binary mode**

- The toggle replaces shading cells with `0`, `1`, and `:` while retaining spaces and the artwork's silhouette.
- It is deterministic character substitution, not vertical “Matrix rain.”
- In paused, compact, or reduced-motion states, a static rendering is used.

**Sparse background transmissions**

- Six short SVG horizontal line segments surround the hero specimen.
- Their timeline offsets are `0`, `3100`, `7200`, `9900`, `13500`, and `1700ms` respectively.
- Each translates x from `-10` to `14` over `6500ms`, linear.
- Opacity sequence: `0 → 0.18` for `1300ms`; hold `2200ms`; fade to `0` for `2000ms`; remain invisible `1000ms`.
- They share the specimen timeline and Pause control.

### 8.6 Mission route packet — Anime.js

Sources: `src/components/mission-route.tsx`, `src/lib/mission-motion.ts`.

- Trigger: changing the selected mission stage.
- A small dot travels along the actual connected line segments, including corners and reverse travel.
- Animation controls **distance along the route**, not a straight x/y shortcut between nodes.
- Easing: `linear`.
- Duration: `clamp(380ms, abs(destinationDistance - currentDistance) × 1.7, 1800ms)`.
- Packet is visible only while travelling; it disappears when travel completes.
- New selections retarget the current journey.
- Offscreen selection settles immediately; in-progress travel pauses when the map or document is not visible.
- Reduced motion immediately updates the position and hides the packet.
- The route helper clamps invalid/out-of-range distances to the available path.

### 8.7 Mission detail entrance — GSAP

- Trigger: selected stage changes.
- Detail block enters from `y: 10px` over `0.45s`, `power3.out`.
- No text fade-out, typewriter effect, or delayed content replacement is implemented.
- Disabled for reduced motion.

### 8.8 Tactile action feedback — Anime.js

Source: `src/components/tactile-actions.tsx`.

- Applies to signal buttons, signal text links, stage buttons, mission controls, cicada controls, menu toggle, drawer links, and chapter buttons.
- Animates only the child arrow/glyph or marked control label; **the clickable box and focus ring remain stationary**.
- Hover and keyboard focus engage the same feedback.
- Right/up-right arrows: `+3px` x; up-right also `-3px` y.
- Left arrow: `-3px` x; down arrow: `+3px` y.
- Translation response: `260ms`; press scale response: `140ms`; easing `outCubic`.
- Pressed glyph scale: `0.88`; released scale: `1`.
- Supports pointer presses and Enter/Space key feedback; disabled actions are not engaged.
- Hover tracking applies only to mouse pointers. Window blur/document hiding resets feedback.
- Reduced motion disables this layer.
- Plain links outside the configured selectors, such as the round-bottom Updates links, do not automatically receive this animation.

### 8.9 CSS effects and state transitions

| Effect | Timing / values | Actual target |
| --- | --- | --- |
| Cursor blink | `1.6s`, `steps(2, end)`, infinite; opacity `0.8 ↔ 0` | Rectangular cursor beside hero transmission |
| Community link drawing | `900ms ease-out`, stroke dash offset `1 → 0` | Curved SVG path, remounted on chapter change |
| Selected community-point pulse | `2.8s ease-out`, infinite; scale `1 → 1.8`; opacity `0.6 → 0` | Circle at selected chapter |
| Mission reached-segment drawing | Dash offset `1 → 0` over `600ms ease`; opacity over `300ms ease` | Route segments up to selected stage |
| Buttons / links / navigation hover | Usually `180ms ease` | Color, fill, border changes |
| Stage-row selection | `200ms ease` | Color, background, left-padding change |
| ASCII-control hover | `160ms ease` | Text color |
| Anchor scrolling | CSS `scroll-behavior: smooth` | Section navigation |

Although the pulse class is named `.signal-map__pulse`, the active pulse circle is mounted by the **community map**, not by the mission map. `signal-scan` is defined as a CSS keyframe but is **not applied by the current public components**; the actual ASCII scan comes from the JavaScript renderer.

### 8.10 Visibility, lifecycle, and reduced motion

- Shared helper: `IntersectionObserver` plus `document.hidden` determines whether the specimen and mission packet should animate.
- Specimen timelines/pointer/pulse animations pause offscreen, in a hidden document, or when manually paused.
- The compact footer cicada is always static.
- GSAP uses scoped React lifecycle cleanup; responsive media contexts are reverted.
- Anime.js scopes are reverted on cleanup, with listeners and observers removed.
- Reduced-motion CSS disables smooth scrolling, cursor blink, community pulse/link drawing, and selected interactive transitions; it hides transmissions, pulse/motion controls, and packet.
- The binary-mode control remains available for a static specimen.
- The hero cursor is paused when the specimen's motion-active flag is false.
- CSS community pulse has no equivalent offscreen visibility observer in this implementation; do not claim all CSS animation pauses when hidden.

### Not used in the active public design

No mounted Three.js globe, shader vortex, desert parallax scene, canvas particle system, autoplay carousel, Rive, Lottie, Framer Motion, page-transition library, full-page scroll pinning, or scroll-scrubbed video world. The preloader is the only active video described here.

## 9. Responsive behavior

Breakpoints are custom CSS rules, not simply Tailwind's standard `sm/md/lg` assumptions.

| Condition | Implemented changes |
| --- | --- |
| Width `≤ 1440px` | Section/readout/footer gutters `48px`; hero top padding `144px` |
| Width `≥ 901px` and height `≤ 850px` | Short-laptop hero: top padding `120px`, bottom `25px`; title `clamp(88px, 8vw, 112px)`; specimen `440px`; tighter text/action gaps; core minimum height `calc(100svh - 108px)` |
| Width `≤ 1100px` | Gutters `32px`; smaller nav gaps/type; editorial gap `6%`; mission gap `5%`; narrower map and round padding |
| Width `≤ 900px` | Desktop links hide, mobile drawer enabled; editorial content stacks; hero title `clamp(65px, 12vw, 108px)`; specimen `min(500px, 78vw)`; section heading `56px`; schedule intro stops being sticky |
| Width `≤ 640px` | Gutters `22px`; single-column mission/community/rounds; hero specimen full available width; mobile type and controls; footer specimen hidden |

### Mobile specifics (`≤ 640px`)

- Hero top padding `150px`; title `clamp(46px, 13.5vw, 80px)`; transmission `19px`.
- Hero message heading `29px`; body `11px`; coordinate labels can be `7px`.
- Section padding `68px` vertically; section headings `clamp(42px, 12vw, 65px)`.
- Body prose `12px / 1.95`; facts `49px`, with `29px` h suffix.
- Readout becomes two columns; community/organiser line spans the full width below.
- Community programme strip becomes a two-column grid.
- Mission list sits above its workspace; row minimum height `50px`; detail minimum-height reservation is removed.
- Clicking a mission row scrolls its workspace into view smoothly, or instantly for reduced motion.
- Rounds stack with a horizontal divider instead of the desktop center divider.
- Infrastructure list becomes one column.
- Main buttons minimum height `44px`; cicada controls minimum `44 × 44px`.
- Navigation toggle and small Updates button can be `36px` high; they are not universally `44px`.
- Footer invitation is `60px` with a `290px` maximum width; footer links wrap; secondary specimen is hidden.
- Anchor scroll padding changes from `100px` to `25px`.

At `641–900px`, the editorial sections stack, but mission and community explorer layouts can still remain two-column. They fully stack only at `640px` and below.

## 10. Assets and iconography

### Assets required to reproduce the current public appearance

| Asset | Source | Notes |
| --- | --- | --- |
| Facility intro video | `public/media/preloader-facility.mp4` | Only active hero/intro video; 16:9, 10s source |
| Original ASCII cicada | `src/lib/cicada-ascii.ts` → `CICADA_ART` | Text artwork, not an image file; preserve glyphs and whitespace |
| SVG text specimen | `src/components/cicada-sigil.tsx` | Body/wing layers, scalable viewport, controls/transmissions |
| Cicada favicon | `src/app/icon.svg` | `48 × 48`; dark rounded background; green line drawing, stroke width `1.6` |
| Fonts | `src/app/layout.tsx` | Cormorant Garamond + JetBrains Mono via Next font handling |
| Community map | `src/components/community-network.tsx` | Inline SVG paths and dot pattern; no map-image dependency |
| Mission map | `src/lib/mission-motion.ts` + mission component | Inline SVG route/nodes; no map-image dependency |

Directional icons are text glyphs: up-right, left/right/down arrows; menu plus/minus; selected-city dot; list plus markers. No icon-library dependency is mounted for these controls.

### Retained but inactive material

The repository contains `cicada-sigil.png`, earth textures, desert/plant photographs, hero-slide images, stage-card imagery, sponsor logos, old screenshot references, and experimental graphics components. These are not evidence that the current public homepage uses those designs.

Likewise, sponsor data and sponsor CSS remain stored, but the current page does not render a sponsor section and `/sponsor` redirects home. A reproduction must not accidentally attribute those archived partners to the new programme.

## 11. Accessibility and content standards

### Implemented accessibility features

- Global focus-visible outline and a keyboard-visible Skip to content link.
- Native anchors and buttons, with labelled navigation regions.
- Section headings associated through `aria-labelledby`.
- Meaningful accessible name on the ASCII illustration and community schematic.
- Decorative transmission elements and mission schematic hidden from assistive technology; mission text provides the actual information.
- Selection buttons expose `aria-pressed`; changed chapter/mission details are polite, atomic live regions.
- Menu toggle exposes expanded state; Escape returns focus.
- Reduced-motion paths across the intro, GSAP, Anime.js, and selected CSS effects.
- `noscript` fallback lists for chapters and mission stages, plus a hidden intro/control treatment.
- Entrances do not depend on hiding important copy with opacity.

### Acceptance checks for a recreation

These are requirements to verify, not assertions that a browser audit already passed.

- The recreation must remain usable with JavaScript disabled: essential copy and official links must be readable, and the loader must not trap the page.
- Every control must have a visible keyboard focus indicator and an accessible name.
- Keyboard users must be able to select chapters/stages, use Previous/Next, and dismiss the mobile menu with Escape.
- Text must meet WCAG AA contrast thresholds after actual opacity, backgrounds, and state styling are applied.
- Reduced-motion preference must produce a static, readable specimen and must not require playing the intro video.
- All decorative animation must leave text legible and must not shift a focus ring or hit target unexpectedly.
- At narrow viewports and 200% zoom, content must wrap without overlapping or cutting off important labels.
- Touch targets should be comfortable; the existing 28–40px desktop/intermediate controls should be reviewed rather than assumed to meet a universal 44px guideline.
- Tiny `6–9px` metadata is part of the current aesthetic but should be checked for practical readability before shipping a recreation.
- The Pause control must be accurately described: it controls the hero specimen/transmissions, not every page animation.

### Content and tone

- Voice: concise, technical, community-focused; short declarations and clear scope.
- Examples: “Local people. A global conversation.”; “Keep the channel open.”; “Authorised environment only.”
- Programme categories and action labels should remain direct, not marketing-heavy.
- Proposed details must remain labelled **proposed / pending confirmation**.
- Event date and venue must remain TBA unless organisers confirm replacements.
- The fictional geopolitical mission must retain the isolated-range and no-affiliation disclaimers.
- There must be no implied intelligence-agency affiliation, live-facility operation, open registration, or confirmed sponsor support.

## 12. Anti-patterns to avoid

- Do not replace the core green/black theme with blue cyberpunk gradients, orange desert tones, or neon rainbow accents.
- Do not add glass panels, heavy elevation shadows, pill-shaped cards, or nested dashboard boxes.
- Do not replace the supplied ASCII artwork with a generic insect image, icon, or 3D model.
- Do not remove ASCII whitespace or let independent text wrapping deform its silhouette.
- Do not animate whole buttons magnetically; preserve the existing glyph-only tactile behavior.
- Do not introduce opacity-hidden essential content or a loader without failure escape.
- Do not describe the mission route as real competition progress or a live network dashboard.
- Do not mount retained sponsor/3D/desert components accidentally when copying the active composition.
- Do not infer a 2027 date from the branch name.
- Do not claim full accessibility compliance from the solid-color contrast calculations alone.

## 13. Source reference map

All paths in this table are relative to `/home/abhishek/tech/zerochill`.

| Design concern | Source of truth |
| --- | --- |
| Homepage order | `src/app/page.tsx` |
| Font loading, metadata, intro preload | `src/app/layout.tsx` |
| Core tokens, active component CSS, breakpoints, CSS motion | `src/app/signal.css` |
| Utility palette/body base, preserved preloader styles, legacy CSS | `src/app/globals.css` |
| Brand copy, chapters, stages, proposed format/status/rules | `src/content/site.ts` |
| Intro state, scroll lock, initial public sections | `src/components/void-landing.tsx` |
| Intro video handling and GSAP handoff | `src/components/preloader.tsx` |
| Navigation and mobile drawer | `src/components/hero/site-nav.tsx` |
| Hero structure, entrance, parallax | `src/components/sequence/ingress.tsx` |
| Briefing editorial section | `src/components/sequence/statement.tsx` |
| Chapter explorer and map | `src/components/community-network.tsx` |
| ASCII layers, controls, Anime.js timeline | `src/components/cicada-sigil.tsx` |
| Original ASCII and deterministic rendering | `src/lib/cicada-ascii.ts` |
| Mission explorer, packet and detail motion | `src/components/mission-route.tsx` |
| Route geometry and distance interpolation | `src/lib/mission-motion.ts` |
| Visibility-aware motion | `src/lib/motion-visibility.ts` |
| Shared action-glyph feedback | `src/components/tactile-actions.tsx` |
| Shared scroll entrances | `src/components/section-reveal.tsx` |
| Proposed format | `src/components/sections/timeline.tsx` |
| Event-status section | `src/components/sections/operation.tsx` |
| Rules section | `src/components/sections/protocol.tsx` |
| Footer and compact specimen | `src/components/site-footer.tsx` |
| Favicon | `src/app/icon.svg` |
| Sponsor redirect | `src/app/sponsor/page.tsx` |
| Locked package versions | `package-lock.json` |

## 14. Recreation and QA checklist

### Design fidelity

- [ ] Six core UI colors and translucent signal rules match the specification.
- [ ] Cormorant Garamond and JetBrains Mono are loaded with correct roles.
- [ ] Centered hero, serif/mono contrast, section order, numbered labels, and fine dividers are retained.
- [ ] The original ASCII art is copied with its whitespace intact and rendered as scalable SVG text.
- [ ] Chapter map and mission route are SVG schematics, not substituted image assets.
- [ ] Buttons, selected rows, footer, and mobile stacks match the defined surfaces and spacing.
- [ ] Source branch name does not become an invented event year.

### Motion fidelity

- [ ] Video intro uses the preserved asset, playback speed, handoff, repeat-load skip, and failure escape.
- [ ] Hero and section entrances remain subtle translation-only effects.
- [ ] Parallax is limited to the small specimen-wrapper movement, without pinning.
- [ ] ASCII breathing, asymmetric wings, scan shimmer, pointer recovery, pulse, and binary mode behave as specified.
- [ ] Packet follows route corners and reverses properly on earlier-stage selection.
- [ ] Tactile feedback moves only glyphs/marked labels.
- [ ] Community path drawing and selected-point pulse are preserved.
- [ ] Reduced motion, hidden-document behavior, and cleanup are checked separately for each motion system.

### Functional and accessibility checks

- [ ] Test desktop, short laptop, tablet, mobile, zoom, and long-content wrapping.
- [ ] Test Tab/Enter/Space/Escape and visible focus indicators.
- [ ] Test stage boundaries, chapter switching, live-region updates, and mobile workspace scrolling.
- [ ] Test intro playback rejection, media error, repeat visit, and JavaScript-disabled rendering.
- [ ] Confirm programme disclaimers, TBA status, official links, and absence of archived sponsors.
- [ ] Measure rendered contrast and assess small metadata/touch-target readability.

### Verification performed for this document

- Confirmed that the source was already on `besides2027` and had a clean Git working tree at inspection.
- Inspected the active homepage composition, styles, content, animation components, helpers, routing, and package lockfile.
- Calculated solid-palette contrast ratios with a local Python script.
- Derived ASCII grid/viewBox dimensions from the stored artwork.
- Read the intro video's duration, dimensions, frame rate, and file size using local `ffprobe` and filesystem metadata.
- No browser test, application build, lint run, or application test suite was performed: only a Markdown document was requested and no application code was changed.
- Dependencies added, removed, or upgraded: **none**.
