#!/usr/bin/env node
// Build a lower-resolution, noise-reduced version of the HD ASCII poster.
// Each output cell samples a block of source cells, keeps the dominant colour
// family (white vs. crimson) and the strongest glyph, so sub-cell noise folds
// into a larger, legible character grid instead of blurring at display size.
//
// Usage:
//   node scripts/build-clean-ascii.mjs [--columns 160]

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const SOURCE = resolve(ROOT, "src/assets/ascii/hero-hd.json");
const OUTPUT = resolve(ROOT, "src/assets/ascii/hero-clean.json");

const args = process.argv.slice(2);
const columnFlag = args.indexOf("--columns");
const targetColumns = columnFlag >= 0 ? Number(args[columnFlag + 1]) : 160;

const source = JSON.parse(readFileSync(SOURCE, "utf8"));
const palette = source.palette;
const columns = source.columns;

const grid = source.rows.map((runs) => {
  const row = [];
  for (const [color, text] of runs) {
    for (const char of text) row.push({ char, color });
  }
  while (row.length < columns) row.push({ char: " ", color: 0 });
  return row;
});

function luminance(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const ink = new Map(Array.from(" .:-=+*#%@", (char, index) => [char, index]));
const inkScore = (char) => ink.get(char) ?? 4;

const targetRows = Math.round((grid.length * targetColumns) / columns);
const cleaned = [];

for (let outRow = 0; outRow < targetRows; outRow++) {
  const row = [];
  const rowStart = Math.floor((outRow * grid.length) / targetRows);
  const rowEnd = Math.max(rowStart + 1, Math.floor(((outRow + 1) * grid.length) / targetRows));

  for (let outCol = 0; outCol < targetColumns; outCol++) {
    const colStart = Math.floor((outCol * columns) / targetColumns);
    const colEnd = Math.max(colStart + 1, Math.floor(((outCol + 1) * columns) / targetColumns));

    const cells = [];
    for (let y = rowStart; y < rowEnd; y++) {
      for (let x = colStart; x < colEnd; x++) {
        if (grid[y][x].char !== " ") cells.push(grid[y][x]);
      }
    }

    if (cells.length === 0) {
      row.push({ char: " ", color: 0 });
      continue;
    }

    const reds = cells.filter((cell) => cell.color >= 4);
    const whites = cells.filter((cell) => cell.color < 4);
    const useRed = reds.length > whites.length * 0.75;
    const pool = useRed ? reds : whites.length > 0 ? whites : cells;

    let best = pool[0];
    for (const cell of pool) {
      const score = luminance(palette[cell.color]) * 4 + inkScore(cell.char);
      const bestScore = luminance(palette[best.color]) * 4 + inkScore(best.char);
      if (score > bestScore) best = cell;
    }
    row.push({ char: best.char, color: best.color });
  }
  cleaned.push(row);
}

// Pack each row into [paletteIndex, text] runs, matching import_ascii_hd.py.
function packRow(row) {
  const text = row.map((cell) => cell.char).join("");
  const runs = [];
  let start = 0;
  let index = 0;
  while (index < row.length) {
    if (row[index].char === " ") {
      index++;
      continue;
    }
    const color = row[index].color;
    let end = index;
    let cursor = index;
    while (cursor < row.length) {
      if (row[cursor].char !== " " && row[cursor].color !== color) break;
      if (row[cursor].char !== " ") end = cursor;
      cursor++;
    }
    runs.push([color, text.slice(start, end + 1)]);
    start = end + 1;
    index = cursor;
  }
  return runs;
}

const packed = cleaned.map(packRow);
const output =
  `{"columns":${targetColumns},"palette":${JSON.stringify(palette)},"rows":[` +
  packed.map((row) => JSON.stringify(row)).join(",\n") +
  "]}\n";

writeFileSync(OUTPUT, output, "ascii");
console.log(
  `${columns}x${grid.length} -> ${targetColumns}x${targetRows}, ${output.length.toLocaleString()} bytes`,
);
