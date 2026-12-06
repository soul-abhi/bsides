// Per-layer entrance windows: [start, end] on the global 0..1 progress timeline.
export const LAYER_WINDOWS: [number, number][] = [
  [0.0, 0.22], // binary_background
  [0.08, 0.4], // delhi_boundary
  [0.28, 0.6], // skull
  [0.26, 0.56], // monuments
  [0.18, 0.44], // radar
  [0.42, 0.68], // crosshair
  [0.0, 0.18], // terminal_labels
  [0.52, 0.84], // bsides_logo
  [0.62, 0.9], // event_title
  [0.7, 0.96], // hud_decorations
];

export const ENTRANCE = {
  duration: 3.6,
  restState: 1,
} as const;
