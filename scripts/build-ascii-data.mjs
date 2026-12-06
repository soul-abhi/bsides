#!/usr/bin/env node
/**
 * Build the WebGL instance data from the source ASCII grid.
 *
 * Usage:
 *   node scripts/build-ascii-data.mjs
 *   node scripts/build-ascii-data.mjs --from ./exported-ascii-layers.json
 *
 * Outputs:
 *   src/data/ascii-pack.ts        compact binary pack used by the live renderer
 *   public/data/ascii-layers.json readable layered data used by /ascii-editor
 *
 * Every visible character keeps its source position, glyph and RGB colour.
 * Layers only drive choreography (entrance, scroll depth, editor filtering).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const fromIndex = process.argv.indexOf("--from");
const fromFile = fromIndex > -1 ? process.argv[fromIndex + 1] : null;

const source = JSON.parse(readFileSync(join(root, "ASCII assets", "bsides-delhi-ascii.json"), "utf8"));
const { columns, rows, cellWidth, cellHeight, lines } = source;

const CHARSET = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~";
const charIndex = (ch) => {
  const i = CHARSET.indexOf(ch);
  if (i < 0) throw new Error(`Unsupported character: ${JSON.stringify(ch)}`);
  return i;
};

const LAYERS = [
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
];
const layerIndex = Object.fromEntries(LAYERS.map((name, i) => [name, i]));

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

// Deterministic layer assignment used for entrance order, scroll depth and the
// editor's layer filter. It never changes a glyph, position or colour.
function inBox(row, col, r0, r1, c0, c1) {
  return row >= r0 && row <= r1 && col >= c0 && col <= c1;
}

// Precise label boxes from the reference. Keeping these tight means the map,
// skull and radar are not accidentally treated as terminal text.
const LABEL_BOXES = [
  [4, 15, 7, 60], // > bsides_delhi() / year / status
  [4, 15, 170, 205], // coordinates bracket
  [60, 78, 6, 45], // [ recon ] / [ exploit ] / ...
  [54, 61, 185, 205], // >>>
];

function classify(row, col, [r, g, b], x, y) {
  const lum = (r + g + b) / 3;
  const red = r > g + 25 && r > b + 25;
  const dist = Math.hypot(x, y);
  const bottom = row >= 94;

  if (!bottom && LABEL_BOXES.some(([r0, r1, c0, c1]) => inBox(row, col, r0, r1, c0, c1))) {
    return "terminal_labels";
  }

  if (!bottom) {
    if (lum < 80 && (col < 36 || col > 172) && !red) return "binary_background";
  }

  if (bottom) return row >= 112 ? "event_title" : "bsides_logo";
  if (dist > 370 && (Math.abs(y) < 32 || Math.abs(x) < 32)) return "crosshair";
  if (red) return dist > 370 ? "radar" : "delhi_boundary";
  if (dist > 370) return "radar";
  if (row < 56) return "monuments";
  if (dist < 300) return "skull";
  if (lum < 45) return "binary_background";
  return "hud_decorations";
}

// The canvas is built from this approved character vocabulary. Source glyphs
// are mapped by shape class, so the artwork keeps its original weight and
// rhythm while every visible glyph comes from the requested set.
const SHAPE_CLASS = {
  "@": "dense", "#": "dense", M: "dense",
  _: "horizontal", "-": "horizontal", "=": "horizontal", "~": "horizontal",
  "/": "diagonal", "\\": "diagonal", "7": "diagonal",
  "|": "vertical", "!": "vertical", I: "vertical", "1": "vertical",
  "+": "intersection", "*": "intersection", "^": "intersection",
  "%": "shading", "&": "shading", $: "shading",
  "8": "rounded", "0": "rounded", O: "rounded", "9": "rounded", "6": "rounded", "3": "rounded",
  X: "medium", x: "medium", y: "medium", "4": "medium", "5": "medium", "2": "medium",
  ":": "fine", ";": "fine", ".": "fine", ",": "fine",
  "[": "label", "]": "label", "{": "label", "}": "label", "<": "label", ">": "label",
  A: "structural", H: "structural",
};

const ART = {
  dense: ["#", "@"],
  structural: ["H", "A", "M"],
  rounded: ["8", "0", "O"],
  shading: ["%", "&", "$"],
  medium: ["X", "x"],
  diagonal: ["/", "\\"],
  vertical: ["|", "I", "!"],
  horizontal: ["-", "_", "="],
  intersection: ["+", "*"],
  fine: [":", ";", "."],
  label: ["[", "]"],
  terminal: [">"],
};

const artSet = (...classes) => new Set(classes.flatMap((name) => ART[name]));

const ALLOWED = {
  binary_background: new Set(["0", "1"]),
  terminal_labels: new Set(["[", "]", ">"]),
  delhi_boundary: artSet("structural", "dense", "horizontal", "diagonal", "vertical", "intersection", "rounded", "fine"),
  skull: artSet("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine"),
  monuments: artSet("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine"),
  radar: artSet("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine", "label"),
  crosshair: artSet("intersection", "horizontal", "vertical", "diagonal"),
  bsides_logo: artSet("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine"),
  event_title: new Set([
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "[", "]",
    ...artSet("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine"),
  ]),
  hud_decorations: artSet("label", "terminal", "fine", "horizontal", "intersection", "dense", "structural", "medium", "rounded", "shading", "vertical", "diagonal"),
};
ALLOWED.default = ALLOWED.skull;

const CLASS_PRIORITY = {
  crosshair: ["intersection", "horizontal", "vertical", "diagonal"],
  hud_decorations: ["label", "terminal", "fine", "horizontal", "intersection", "dense", "structural", "medium", "rounded", "shading", "vertical", "diagonal"],
  default: ["dense", "structural", "shading", "rounded", "medium", "horizontal", "vertical", "diagonal", "intersection", "fine", "label", "terminal"],
};

function hashCell(row, col, layerIndex, charCode) {
  let h = Math.imul(row + 1, 374761393) ^ Math.imul(col + 1, 668265263) ^ Math.imul(layerIndex + 1, 1274126177) ^ Math.imul(charCode, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function pickGlyph(layer, cls, h) {
  const allowed = ALLOWED[layer] ?? ALLOWED.default;
  const own = (ART[cls] ?? []).filter((glyph) => allowed.has(glyph));
  if (own.length > 0) return own[h % own.length];
  for (const name of CLASS_PRIORITY[layer] ?? CLASS_PRIORITY.default) {
    const set = ART[name].filter((glyph) => allowed.has(glyph));
    if (set.length > 0) return set[h % set.length];
  }
  return "#";
}

function canonicalGlyph(char, layer, row, col) {
  const layerId = layerIndex[layer] ?? 0;
  const h = hashCell(row, col, layerId, char.charCodeAt(0));

  if (layer === "binary_background") return h % 2 === 0 ? "0" : "1";
  if (layer === "terminal_labels") return [">", "[", "]"][h % 3];

  const allowed = ALLOWED[layer] ?? ALLOWED.default;

  // Structural joints on the map and monuments use the requested H/A/M set;
  // the dense @ nodes and horizontal/vertical strokes keep their original
  // glyphs so the silhouette and interior detail survive.
  if (layer === "delhi_boundary" && (char === "#" || char === "^")) return pickGlyph(layer, "structural", h);
  if (layer === "monuments" && char === "^") return pickGlyph(layer, "structural", h);

  if (char === "7") {
    if (layer === "event_title") return "7";
    if (layer === "delhi_boundary" || layer === "radar" || layer === "monuments") return pickGlyph(layer, "diagonal", h);
    return pickGlyph(layer, "shading", h);
  }
  if (char === "^") return pickGlyph(layer, layer === "delhi_boundary" || layer === "monuments" ? "structural" : "intersection", h);
  if (char === "{" || char === "}") return pickGlyph(layer, "medium", h);
  if (char === ",") return pickGlyph(layer, "fine", h);
  if (char === "~") return pickGlyph(layer, "horizontal", h);
  if (char === "<") return pickGlyph(layer, "label", h);
  if (char === "y") return pickGlyph(layer, "medium", h);
  if (char === "9" || char === "6" || char === "3") return pickGlyph(layer, "rounded", h);
  if (char === "4") return pickGlyph(layer, "intersection", h);
  if (char === "2" || char === "5") return pickGlyph(layer, "medium", h);
  if (char === "1") return pickGlyph(layer, "vertical", h);
  if ((char === "[" || char === "]" || char === ">") && !allowed.has(char)) return pickGlyph(layer, "medium", h);

  if (allowed.has(char)) return char;
  return pickGlyph(layer, SHAPE_CLASS[char] ?? "fine", h);
}


/** @type {{id:number,row:number,col:number,x:number,y:number,char:string,color:string,opacity:number,scale:number,rotation:number,layer:string,visible:boolean}[]} */
let records;

// Title rows are vector type in the reference, so the generic extraction cannot
// represent them cleanly. A committed overlay (scripts/build-title-overlay.py)
// replaces those cells with glyphs sampled from the same image.
const TITLE_OVERLAY = (() => {
  try {
    const overlay = JSON.parse(readFileSync(join(root, "ASCII assets", "title-overlay.json"), "utf8"));
    return Array.isArray(overlay.characters) ? overlay : null;
  } catch {
    return null;
  }
})();

function applyTitleOverlay(records) {
  if (!TITLE_OVERLAY) return records;
  const { columns, rows, cellWidth, cellHeight } = source;
  const boxes = (TITLE_OVERLAY.meta?.boxes ?? []).map(([x0, y0, x1, y1]) => ({
    r0: Math.floor(y0 / cellHeight),
    r1: Math.ceil(y1 / cellHeight) - 1,
    c0: Math.floor(x0 / cellWidth),
    c1: Math.ceil(x1 / cellWidth) - 1,
  }));
  const inBox = (row, col) => boxes.some((b) => row >= b.r0 && row <= b.r1 && col >= b.c0 && col <= b.c1);
  // The map outline, the radar sweep and the binary columns run behind the
  // wordmark. Keep those records instead of flattening them into the logo.
  const PROTECTED = new Set(["delhi_boundary", "radar", "binary_background", "crosshair", "terminal_labels"]);
  const protectedCells = new Set(
    records.filter((rec) => PROTECTED.has(rec.layer) && inBox(rec.row, rec.col)).map((rec) => `${rec.row}:${rec.col}`),
  );
  const kept = records.filter((rec) => !inBox(rec.row, rec.col) || PROTECTED.has(rec.layer));
  const added = TITLE_OVERLAY.characters
    .filter((c) => !protectedCells.has(`${c.row}:${c.col}`))
    .map((c) => ({
      id: 0,
      row: c.row,
      col: c.col,
      x: Math.round((c.col + 0.5 - columns / 2) * cellWidth),
      y: Math.round((rows / 2 - c.row - 0.5) * cellHeight),
      char: c.char,
      color: c.color,
      opacity: 1,
      scale: 1,
      rotation: 0,
      layer: LAYERS.includes(c.layer) ? c.layer : "event_title",
      visible: true,
    }));
  return [...kept, ...added];
}



if (fromFile) {
  const imported = JSON.parse(readFileSync(fromFile, "utf8"));
  if (!Array.isArray(imported.characters)) throw new Error("Imported file has no characters array.");
  records = imported.characters.map((c, i) => ({
    id: i,
    row: c.row,
    col: c.col,
    x: c.x,
    y: c.y,
    char: c.char,
    color: c.color,
    opacity: c.opacity ?? 1,
    scale: c.scale ?? 1,
    rotation: c.rotation ?? 0,
    layer: LAYERS.includes(c.layer) ? c.layer : "hud_decorations",
    visible: c.visible !== false,
  }));
} else {
  records = [];
  for (let row = 0; row < rows; row++) {
    let col = 0;
    for (const [color, run] of lines[row]) {
      const rgb = hexToRgb(color);
      for (const ch of run) {
        if (ch !== " ") {
          const x = Math.round((col + 0.5 - columns / 2) * cellWidth);
          const y = Math.round((rows / 2 - row - 0.5) * cellHeight);
          const layer = classify(row, col, rgb, x, y);
          records.push({
            id: records.length,
            row,
            col,
            x,
            y,
            char: canonicalGlyph(ch, layer, row, col),
            color,
            opacity: 1,
            scale: 1,
            rotation: 0,
            layer,
            visible: true,
          });
        }
        col++;
      }
    }
  }
}

if (!fromFile) {
  records = applyTitleOverlay(records);
}
records.forEach((rec, i) => {
  rec.id = i;
});

// Binary pack: count, then [x int16, y int16, char uint8, r uint8, g uint8, b uint8, layer uint8].
const STRIDE = 9;
const bytes = new Uint8Array(4 + records.length * STRIDE);
const view = new DataView(bytes.buffer);
view.setUint32(0, records.length, true);
records.forEach((rec, i) => {
  const o = 4 + i * STRIDE;
  view.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(rec.x))), true);
  view.setInt16(o + 2, Math.max(-32768, Math.min(32767, Math.round(rec.y))), true);
  view.setUint8(o + 4, charIndex(rec.char));
  const [r, g, b] = hexToRgb(rec.color);
  view.setUint8(o + 5, r);
  view.setUint8(o + 6, g);
  view.setUint8(o + 7, b);
  view.setUint8(o + 8, layerIndex[rec.layer] ?? 0);
});

const base64 = Buffer.from(bytes).toString("base64");
const packFile = [
  "// Generated by scripts/build-ascii-data.mjs from ASCII assets/bsides-delhi-ascii.json. Do not edit by hand.",
  `export const CHARSET = ${JSON.stringify(CHARSET)};`,
  `export const LAYERS = ${JSON.stringify(LAYERS)} as const;`,
  `export const META = { columns: ${columns}, rows: ${rows}, cellWidth: ${cellWidth}, cellHeight: ${cellHeight}, count: ${records.length} } as const;`,
  `export const PACK = "${base64}";`,
  "",
].join("\n");

mkdirSync(join(root, "public", "data"), { recursive: true });
writeFileSync(join(root, "src", "data", "ascii-pack.ts"), packFile);
writeFileSync(
  join(root, "public", "data", "ascii-layers.json"),
  JSON.stringify({
    meta: { columns, rows, cellWidth, cellHeight, charset: CHARSET, layers: LAYERS, count: records.length },
    palette: {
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
    },
    characters: records,
  }),
);

console.log(`${fromFile ? "Imported" : "Packed"} ${records.length} characters (${(base64.length / 1024).toFixed(1)} KB base64).`);
for (const name of LAYERS) console.log(`  ${name}: ${records.filter((r) => r.layer === name).length}`);
