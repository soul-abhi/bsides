import * as THREE from "three";
import { CHARSET } from "@/data/ascii-pack";

export interface GlyphAtlas {
  texture: THREE.CanvasTexture;
  cols: number;
  rows: number;
}

/**
 * Build a glyph atlas in the browser so the exact loaded monospace font is used.
 * Cells match the artwork cell aspect (6:10) so glyphs are never distorted.
 */
export async function createGlyphAtlas(): Promise<GlyphAtlas> {
  const cols = 16;
  const rows = Math.ceil(CHARSET.length / cols);
  // Rasterise at roughly the size a glyph actually occupies on screen. The
  // artwork reads as dense terminal text because each 6x10 cell is only a few
  // device pixels wide; drawing a huge atlas and minifying it 6-10x leaves the
  // counters of @, 8, 0 open, so the poster looks like sparse outlines instead
  // of solid characters. A small atlas keeps the glyphs filled in.
  const cellWidth = 10;
  const cellHeight = 16;

  const family = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-jetbrains-mono")
    .trim() || "monospace";

  try {
    await document.fonts.load(`600 ${Math.round(cellHeight * 0.94)}px ${family}`);
  } catch {
    /* fall back to whatever monospace is available */
  }

  const canvas = document.createElement("canvas");
  canvas.width = cols * cellWidth;
  canvas.height = rows * cellHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create glyph atlas context");

  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.font = `600 ${Math.round(cellHeight * 0.94)}px ${family}, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // A hairline stroke counteracts minification blur so small glyphs keep the
  // density of the source terminal rendering.
  ctx.lineWidth = Math.max(1, cellWidth * 0.1);
  ctx.lineJoin = "round";

  for (let i = 0; i < CHARSET.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * cellWidth + cellWidth / 2;
    const y = row * cellHeight + cellHeight / 2 + cellHeight * 0.02;
    ctx.fillText(CHARSET[i], x, y);
    ctx.strokeText(CHARSET[i], x, y);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.NoColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return { texture, cols, rows };
}
