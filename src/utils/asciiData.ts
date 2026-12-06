import { META, PACK, LAYERS } from "@/data/ascii-pack";
import { LAYER_WINDOWS } from "@/config/animation.config";
import type { AsciiPackData } from "@/types/ascii.types";

const STRIDE = 9;

function decodeBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Decode the packed character grid into typed arrays once, ready for GPU upload.
 * Positions are world units centered on the artwork origin.
 */
export function decodePack(): AsciiPackData {
  const bytes = decodeBase64(PACK);
  const view = new DataView(bytes.buffer);
  const count = view.getUint32(0, true);
  if (count !== META.count) throw new Error(`Corrupt ASCII pack: ${count} != ${META.count}`);

  const positions = new Float32Array(count * 2);
  const chars = new Uint8Array(count);
  const colors = new Float32Array(count * 3);
  const layers = new Uint8Array(count);
  const seeds = new Float32Array(count);
  const starts = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const o = 4 + i * STRIDE;
    positions[i * 2] = view.getInt16(o, true);
    positions[i * 2 + 1] = view.getInt16(o + 2, true);
    chars[i] = view.getUint8(o + 4);
    colors[i * 3] = view.getUint8(o + 5) / 255;
    colors[i * 3 + 1] = view.getUint8(o + 6) / 255;
    colors[i * 3 + 2] = view.getUint8(o + 7) / 255;
    const layer = view.getUint8(o + 8);
    layers[i] = layer;
    const seed = hash(i);
    seeds[i] = seed;
    const [from, to] = LAYER_WINDOWS[layer] ?? [0, 1];
    starts[i] = from + seed * (to - from);
  }

  return { count, positions, chars, colors, layers, seeds, starts };
}

export { META, LAYERS };
