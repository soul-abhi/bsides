"""Validate text, colors, semantic coordinates, and the ordered reconstruction contour."""

import json
import re

from generate_regions import OUTPUT


def load(name):
    return json.loads((OUTPUT / f"hero-{name}.json").read_text(encoding="ascii"))


def expand(runs, width, keys):
    cells = {}
    end = 0
    for start, length, key in runs:
        assert end <= start < width and length > 0 and key in keys
        end = start + length
        assert end <= width
        cells.update((x, key) for x in range(start, end))
    return cells


def main():
    metadata, colors, regions = (load(name) for name in ("metadata", "colors", "regions"))
    assert all(re.fullmatch(r"#[0-9A-Fa-f]{6}", color) for color in colors["palette"].values())
    for name, variant in metadata["variants"].items():
        columns = variant["columns"]
        lines = (OUTPUT / f"hero-{name}.txt").read_text(encoding="ascii").splitlines()
        assert len(lines) == len(colors["variants"][name]) == len(regions["variants"][name]) == variant["rows"]
        assert columns > 0 and variant["rows"] > 0 and 0 < metadata["advance"] < metadata["pitch"]
        boundary, seen = set(), set()
        total = 0
        for y, (line, color_runs, region_runs) in enumerate(zip(lines, colors["variants"][name], regions["variants"][name])):
            assert len(line) <= columns and all(" " <= c <= "~" for c in line), (name, y)
            visible = {x for x, char in enumerate(line) if char != " "}
            painted = expand(color_runs, columns, colors["palette"])
            labeled = expand(region_runs, columns, regions["effects"])
            assert visible == set(painted) == set(labeled), (name, y, "metadata differs from visible text")
            boundary.update(y * columns + x for x, region in labeled.items() if region == "delhi_boundary")
            seen.update(labeled.values())
            total += len(visible)
        assert seen == set(regions["effects"]), (name, set(regions["effects"]) - seen)
        order = variant["boundaryOrder"]
        assert len(order) == len(boundary) and set(order) == boundary
        print(f"{name}: {columns}x{len(lines)}, {total} visible glyphs in {len(seen)} regions")


if __name__ == "__main__":
    main()
