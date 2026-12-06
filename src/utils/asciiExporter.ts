import type { AsciiCharacter, AsciiLayerFile } from "@/types/ascii.types";
import { ASCII_LAYERS } from "@/types/ascii.types";
import { DEFAULT_PALETTE } from "@/utils/asciiParser";

interface GridMeta {
  columns: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
}

export const GRID: GridMeta = { columns: 209, rows: 125, cellWidth: 6, cellHeight: 10 };

function layout(characters: AsciiCharacter[], meta: GridMeta) {
  const grid: (AsciiCharacter | null)[][] = Array.from({ length: meta.rows }, () => Array(meta.columns).fill(null));
  for (const c of characters) {
    if (c.row < 0 || c.row >= meta.rows || c.col < 0 || c.col >= meta.columns) continue;
    if (!c.visible) continue;
    grid[c.row][c.col] = c;
  }
  return grid;
}

/** Plain ASCII text, one line per row with trailing blanks removed. */
export function toPlainText(characters: AsciiCharacter[], meta: GridMeta = GRID): string {
  const grid = layout(characters, meta);
  return grid.map((row) => row.map((c) => (c ? c.char : " ")).join("").replace(/\s+$/, "")).join("\n");
}

function rgb(hex: string) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** ANSI truecolor terminal text. One escape run per colour change. */
export function toAnsi(characters: AsciiCharacter[], meta: GridMeta = GRID): string {
  const grid = layout(characters, meta);
  const lines: string[] = [];

  for (const row of grid) {
    let last = row.length - 1;
    while (last >= 0 && !row[last]) last--;
    let out = "";
    let current = "";
    for (let col = 0; col <= last; col++) {
      const cell = row[col];
      const color = cell ? cell.color.toLowerCase() : "#000000";
      if (color !== current) {
        const [r, g, b] = rgb(color);
        out += `\x1b[38;2;${r};${g};${b}m`;
        current = color;
      }
      out += cell ? cell.char : " ";
    }
    lines.push(out + "\x1b[0m");
  }

  return lines.join("\n");
}

/** Structured file accepted by the editor and by scripts/build-ascii-data.mjs. */
export function toLayerFile(characters: AsciiCharacter[], meta: GridMeta = GRID): AsciiLayerFile {
  return {
    meta: {
      columns: meta.columns,
      rows: meta.rows,
      cellWidth: meta.cellWidth,
      cellHeight: meta.cellHeight,
      charset: "",
      layers: [...ASCII_LAYERS],
      count: characters.length,
    },
    palette: { ...DEFAULT_PALETTE },
    characters,
  };
}

export function download(filename: string, contents: string | Blob, type = "application/json") {
  const blob = contents instanceof Blob ? contents : new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
