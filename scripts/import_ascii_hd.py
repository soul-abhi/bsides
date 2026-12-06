"""Pack the supplied HTML poster as editable text runs and a shared palette."""

import argparse
import json
import re
from html.parser import HTMLParser
from itertools import groupby
from pathlib import Path


OUTPUT = Path(__file__).resolve().parents[1] / "src/assets/ascii/hero-hd.json"


class PosterParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inside = False
        self.finished = False
        self.color = None
        self.rows = [[]]

    def handle_starttag(self, tag, attrs):
        if tag == "pre" and not (self.inside or self.finished):
            self.inside = True
        elif self.inside:
            style = dict(attrs).get("style") or ""
            match = re.fullmatch(r"\s*color\s*:\s*(#[0-9a-fA-F]{6})\s*;?\s*", style)
            if tag != "span" or self.color is not None or not match:
                raise ValueError("Expected plain text and spans with a hex color inside <pre>")
            self.color = match[1].lower()
        elif tag == "pre":
            raise ValueError("Expected a single <pre> poster")

    def handle_endtag(self, tag):
        if self.inside:
            if tag == "span" and self.color is not None:
                self.color = None
            elif tag == "pre" and self.color is None:
                self.inside = False
                self.finished = True
            else:
                raise ValueError(f"Unexpected </{tag}> in poster")

    def handle_data(self, data):
        if not self.inside:
            return
        for char in data:
            if char == "\n":
                self.rows.append([])
            elif " " <= char <= "~":
                self.rows[-1].append((char, self.color or "#ffffff"))
            else:
                raise ValueError("Poster must contain only printable ASCII and newlines")


def pack_row(row, palette):
    text = "".join(char for char, _ in row)
    visible = ((index, color) for index, (char, color) in enumerate(row) if char != " ")
    runs = []
    start = 0
    for color, group in groupby(visible, key=lambda cell: cell[1]):
        end = max(index for index, _ in group) + 1
        if color not in palette:
            palette[color] = len(palette)
        runs.append([palette[color], text[start:end]])
        start = end
    return runs


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("source", type=Path)
    source = args.parse_args().source
    parser = PosterParser()
    parser.feed(source.read_text(encoding="utf-8"))
    parser.close()

    columns = len(parser.rows[0])
    if not parser.finished or not columns or any(len(row) != columns for row in parser.rows):
        raise ValueError("Expected a closed <pre> containing a rectangular grid")

    palette = {}
    rows = [pack_row(row, palette) for row in parser.rows]
    output = [f'{{"columns":{columns},"palette":{json.dumps(list(palette))},"rows":[']
    output.append(",\n".join(json.dumps(row, separators=(",", ":")) for row in rows))
    output.append("]}\n")
    OUTPUT.write_text("\n".join(output), encoding="ascii")
    print(f"{columns}×{len(rows)}, {len(palette)} colors: {source.stat().st_size:,} → {OUTPUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
