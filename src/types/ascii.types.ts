export const ASCII_LAYERS = [
  "binary_background",
  "delhi_boundary",
  "skull",
  "monuments",
  "radar",
  "crosshair",
  "terminal_labels",
  "bsides_logo",
  "event_title",
  "hud_decorations",
] as const;

export type AsciiLayer = (typeof ASCII_LAYERS)[number];

export interface AsciiCharacter {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
  char: string;
  color: string;
  opacity: number;
  scale: number;
  rotation: number;
  layer: AsciiLayer;
  visible: boolean;
}

export interface AsciiLayerFile {
  meta: {
    columns: number;
    rows: number;
    cellWidth: number;
    cellHeight: number;
    charset: string;
    layers: AsciiLayer[];
    count: number;
  };
  palette: Record<string, string>;
  characters: AsciiCharacter[];
}

export interface AsciiPackData {
  count: number;
  positions: Float32Array; // xy pairs, world units
  chars: Uint8Array; // charset index
  colors: Float32Array; // rgb triples 0..1
  layers: Uint8Array; // layer index
  seeds: Float32Array; // deterministic per-character seed
  starts: Float32Array; // entrance start threshold
}
