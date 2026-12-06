#!/usr/bin/env python3
"""Generate ASCII overlays for DELHI and [2027] from the reference poster.

The reference stores these two title rows as clean vector type, so the generic
per-cell glyph extraction cannot represent them faithfully. This script samples
the reference at the artwork's 6x10 cell grid and chooses a glyph whose ink
density matches each cell, producing editable ASCII letterforms that read at
display size.

Usage:
  python3 scripts/build-title-overlay.py

Writes:
  ASCII assets/title-overlay.json

Requires Pillow and numpy. The generated file is committed, so the Node build
does not need Python.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REFERENCE = Path("/home/abhishek/Downloads/WhatsApp Image 2026-11-26 at 10.07.36 PM.jpeg")
OUT = ROOT / "ASCII assets" / "title-overlay.json"

COLUMNS, ROWS = 209, 125
CELL_W, CELL_H = 6, 10

# Pixel boxes measured on the 1254x1250 reference. They wrap only the vector
# title rows so the surrounding frame and HUD marks are left untouched.
BOXES = [
    {
        "name": "wordmark",
        "layer": "bsides_logo",
        "box": (140, 820, 1090, 1008),
    },
    {
        "name": "delhi",
        "layer": "bsides_logo",
        "box": (468, 1024, 780, 1068),
    },
    {
        "name": "year",
        "layer": "event_title",
        "box": (505, 1074, 750, 1122),
    },
]

# Approved glyphs ordered by increasing ink coverage. The first entry is used
# for faint edge cells, the last for solid strokes.
DENSITY = [
    (0.03, "."),
    (0.07, ":"),
    (0.12, "+"),
    (0.20, "%"),
    (0.30, "&"),
    (0.42, "#"),
    (0.55, "@"),
    (1.01, "@"),
]


def pick_glyph(coverage: float, row: int, col: int) -> str:
    glyph = "."
    for threshold, candidate in DENSITY:
        if coverage < threshold:
            glyph = candidate
            break
    # A little deterministic variation keeps the strokes from looking flat.
    if glyph in {"#", "@"} and (row * 31 + col * 17) % 5 == 0:
        return "%"
    return glyph


def main() -> None:
    image = Image.open(REFERENCE).convert("RGB").resize((COLUMNS * CELL_W, 1250), Image.LANCZOS)
    rgb = np.asarray(image, dtype=np.float32)
    luma = rgb.mean(axis=2)

    characters: list[dict] = []
    for spec in BOXES:
        x0, y0, x1, y1 = spec["box"]
        c0, c1 = x0 // CELL_W, (x1 + CELL_W - 1) // CELL_W
        r0, r1 = y0 // CELL_H, (y1 + CELL_H - 1) // CELL_H
        for row in range(r0, r1):
            for col in range(c0, c1):
                cell_rgb = rgb[row * CELL_H : (row + 1) * CELL_H, col * CELL_W : (col + 1) * CELL_W]
                cell_luma = luma[row * CELL_H : (row + 1) * CELL_H, col * CELL_W : (col + 1) * CELL_W]
                mask = cell_luma > (70 if spec["name"] == "delhi" else 55)
                coverage = float(mask.mean())
                if coverage < DENSITY[0][0]:
                    continue
                if mask.any():
                    # Use near-peak ink rather than the mean so antialiased edges
                    # do not wash white type out to mid grey.
                    pixels = cell_rgb[mask]
                    peak = pixels[np.argsort(pixels.mean(axis=1))[-max(1, len(pixels) // 4) :]]
                    color = peak.mean(axis=0)
                else:
                    color = cell_rgb.reshape(-1, 3).max(axis=0)
                color = np.clip(color, 0, 255).astype(int)
                glyph = pick_glyph(coverage, row, col)
                if spec["name"] == "year" and coverage > 0.18:
                    if col == c0:
                        glyph = "["
                    elif col == c1 - 1:
                        glyph = "]"
                characters.append(
                    {
                        "row": row,
                        "col": col,
                        "char": glyph,
                        "color": "#{:02x}{:02x}{:02x}".format(*color),
                        "layer": spec["layer"],
                    }
                )

    OUT.write_text(
        json.dumps(
            {
                "meta": {
                    "source": REFERENCE.name,
                    "grid": [COLUMNS, ROWS, CELL_W, CELL_H],
                    "boxes": [s["box"] for s in BOXES],
                    "count": len(characters),
                },
                "characters": characters,
            },
            indent=2,
        )
        + "\n"
    )
    print(f"Wrote {len(characters)} title characters to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
