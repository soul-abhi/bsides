import { ASCII_LAYERS, type AsciiCharacter, type AsciiLayerFile } from "@/types/ascii.types";

export const DEFAULT_PALETTE: Record<string, string> = {
  background: "#000000",
  primaryCrimson: "#D00000",
  brightRed: "#FF1818",
  darkRed: "#B50000",
  deepShadowRed: "#650000",
  primaryWhite: "#FFFFFF",
  secondaryWhite: "#E4E4E4",
  metallicGrey: "#989898",
  darkGrey: "#202020",
  binaryBackground: "#101010",
};

const HEX = /^#[0-9a-f]{6}$/i;

export function isAscii(char: string): boolean {
  return char.length === 1 && char.charCodeAt(0) >= 0x20 && char.charCodeAt(0) <= 0x7e;
}

/** Validate and normalise an imported layer file (or a bare character array). */
export function parseLayerFile(input: unknown): AsciiLayerFile {
  const source: Partial<AsciiLayerFile> =
    typeof input === "object" && input !== null ? (input as Partial<AsciiLayerFile>) : {};
  const rawCharacters: unknown = Array.isArray(input) ? input : source.characters;
  if (!Array.isArray(rawCharacters)) throw new Error("Expected a characters array.");

  const characters: AsciiCharacter[] = rawCharacters.map((raw, i) => {
    const c = raw as Partial<AsciiCharacter>;
    if (!c || typeof c.char !== "string" || !isAscii(c.char)) {
      throw new Error(`Character ${i} has an invalid glyph.`);
    }
    if (typeof c.row !== "number" || typeof c.col !== "number" || typeof c.x !== "number" || typeof c.y !== "number") {
      throw new Error(`Character ${i} is missing a position.`);
    }
    const layer = ASCII_LAYERS.includes(c.layer as (typeof ASCII_LAYERS)[number]) ? (c.layer as (typeof ASCII_LAYERS)[number]) : "hud_decorations";
    return {
      id: typeof c.id === "number" ? c.id : i,
      row: Math.max(0, Math.round(c.row)),
      col: Math.max(0, Math.round(c.col)),
      x: c.x,
      y: c.y,
      char: c.char,
      color: typeof c.color === "string" && HEX.test(c.color) ? c.color.toLowerCase() : "#ffffff",
      opacity: typeof c.opacity === "number" ? Math.min(1, Math.max(0, c.opacity)) : 1,
      scale: typeof c.scale === "number" ? c.scale : 1,
      rotation: typeof c.rotation === "number" ? c.rotation : 0,
      layer,
      visible: c.visible !== false,
    };
  });

  return {
    meta: {
      columns: source.meta?.columns ?? 209,
      rows: source.meta?.rows ?? 125,
      cellWidth: source.meta?.cellWidth ?? 6,
      cellHeight: source.meta?.cellHeight ?? 10,
      charset: source.meta?.charset ?? "",
      layers: [...ASCII_LAYERS],
      count: characters.length,
    },
    palette: { ...DEFAULT_PALETTE, ...(source.palette ?? {}) },
    characters,
  };
}
