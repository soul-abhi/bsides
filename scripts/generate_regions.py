"""Write the visible text, editable color/region runs, and grid metadata."""

import json
from itertools import groupby
from pathlib import Path

from reconstruct_ascii import LAYOUTS, PALETTE, REGIONS, reconstruct


OUTPUT = Path(__file__).resolve().parents[1] / "src/assets/ascii"


def runs(row, field):
    result = []
    for value, cells in groupby(enumerate(row), lambda item: getattr(item[1], field, None)):
        indices = [x for x, _ in cells]
        if value:
            result.append([indices[0], len(indices), value])
    return result


def write_json(name, data):
    # Keep one logical record per line so coordinate changes are easy to review.
    (OUTPUT / name).write_text(json.dumps(data, indent=2) + "\n", encoding="ascii")


def write_maps(name, header, variants):
    lines = ["{", f"  {header},", '  "variants": {']
    for index, (variant, rows) in enumerate(variants.items()):
        lines.append(f'    "{variant}": [')
        for y, row in enumerate(rows):
            lines.append(f"      {json.dumps(row)}" + ("," if y < len(rows) - 1 else ""))
        lines.append("    ]" + ("," if index < len(variants) - 1 else ""))
    lines += ["  }", "}"]
    (OUTPUT / name).write_text("\n".join(lines) + "\n", encoding="ascii")


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    colors, regions, metadata = {}, {}, {}
    for name, layout in LAYOUTS.items():
        grid = reconstruct(layout)
        lines = ["".join(cell.glyph if cell else " " for cell in row).rstrip() for row in grid]
        (OUTPUT / f"hero-{name}.txt").write_text("\n".join(lines) + "\n", encoding="ascii")
        colors[name] = [runs(row, "color") for row in grid]
        regions[name] = [runs(row, "region") for row in grid]
        boundary = sorted((cell.order, x, y) for y, row in enumerate(grid) for x, cell in enumerate(row)
                          if cell and cell.region == "delhi_boundary")
        metadata[name] = {"columns": layout.columns, "rows": layout.rows,
                          "boundaryOrder": [[x, y] for _, x, y in boundary]}

    write_maps("hero-colors.json", f'"palette": {json.dumps(PALETTE)}', colors)
    write_maps("hero-regions.json", f'"effects": {json.dumps(REGIONS)}', regions)
    # Use flat offsets for the ordered boundary, reducing the dataset shipped for motion.
    for variant in metadata.values():
        variant["boundaryOrder"] = [y * variant["columns"] + x for x, y in variant["boundaryOrder"]]
    entries = [f'    "{name}": {json.dumps(variant)}' for name, variant in metadata.items()]
    (OUTPUT / "hero-metadata.json").write_text(
        '{\n  "advance": 0.6,\n  "pitch": 0.92,\n  "variants": {\n' + ",\n".join(entries) + "\n  }\n}\n",
        encoding="ascii",
    )


if __name__ == "__main__":
    main()
