// Hero renderer configuration. Editing these values does not require touching the engine.
export const HERO_CONFIG = {
  // Layout
  maxArtworkSize: 1254,
  viewportPadding: 24,

  // Character metrics (kept in sync with the source grid)
  cellWidth: 6,
  cellHeight: 10,

  // Interaction
  mouseRadius: 70,
  mouseStrength: 0.9,
  mousePush: 5,

  // Radar
  radarSpeed: 0.55, // radians per second
  radarWidth: 0.14,
  radarBoost: 0.9,

  // Glitch
  glitchIntervalMin: 4200,
  glitchIntervalMax: 7600,
  glitchDuration: 110,
  glitchAmount: 10,

  // Rendering
  maxDpr: 2,
  entranceDuration: 3.6,
} as const;

// Fraction of the effect that survives at the end of the hero's scroll range.
export const LAYER_SCROLL_OPACITY: Record<string, number> = {
  binary_background: 0.15,
  delhi_boundary: 0.4,
  skull: 0.55,
  monuments: 0.55,
  radar: 0.9,
  crosshair: 0.9,
  terminal_labels: 0.2,
  bsides_logo: 0.35,
  event_title: 0.35,
  hud_decorations: 0.9,
};
