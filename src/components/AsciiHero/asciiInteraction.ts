import { equalDensityGlyph } from "./asciiPalette";
import type { AsciiCell, AsciiEffect, AsciiOverride } from "./asciiTypes";

export type AsciiEffects = Readonly<Record<string, AsciiEffect | null>>;

export function cursorOverrides(
  scene: HTMLElement,
  cells: ReadonlyMap<number, Readonly<AsciiCell>>,
  columns: number,
  rows: number,
  point: { x: number; y: number },
  effects: AsciiEffects,
  budget: number,
): AsciiOverride[] {
  const rect = scene.getBoundingClientRect();
  const x = (point.x - rect.left) / rect.width * columns;
  const y = (point.y - rect.top) / rect.height * rows;
  const hits: { cell: Readonly<AsciiCell>; distance: number }[] = [];
  for (let row = Math.max(0, Math.floor(y - 4)); row < Math.min(rows, y + 4); row++) {
    for (let col = Math.max(0, Math.floor(x - 6)); col < Math.min(columns, x + 6); col++) {
      const distance = Math.hypot(col + 0.5 - x, (row + 0.5 - y) * (rect.height / rows) / (rect.width / columns));
      if (distance > 6) continue;
      const cell = cells.get(row * columns + col);
      if (cell?.animatable) hits.push({ cell, distance });
    }
  }
  return hits.sort((a, b) => a.distance - b.distance).slice(0, budget).map(({ cell, distance }, index) => ({
    cell,
    char: index % 5 === 2 && effects[cell.region] === "texture" ? equalDensityGlyph[cell.char] : undefined,
    brightness: 1.07 + 0.22 * (1 - distance / 6),
  }));
}
