"""Render a static Delhi road image from public OpenStreetMap Overpass geometry."""

import argparse
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "src/content/delhi-event-map.json").read_text())
SCALE = 2


def mercator(latitude):
    return math.asinh(math.tan(math.radians(latitude)))


def project(point):
    x = (point["lon"] - CONFIG["west"]) / (CONFIG["east"] - CONFIG["west"])
    y = (mercator(CONFIG["north"]) - mercator(point["lat"])) / (
        mercator(CONFIG["north"]) - mercator(CONFIG["south"])
    )
    return x * CONFIG["width"] * SCALE, y * CONFIG["height"] * SCALE


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("geometry", type=Path, help="Overpass JSON with highway ways and out geom")
    arguments = parser.parse_args()
    ways = json.loads(arguments.geometry.read_text())["elements"]
    if len(ways) < 1000:
        raise ValueError("Insufficient road geometry for the Delhi map")

    image = Image.new("RGB", (CONFIG["width"] * SCALE, CONFIG["height"] * SCALE), "#060906")
    draw = ImageDraw.Draw(image)
    styles = {
        "motorway": ("#71806b", 3), "trunk": ("#65735f", 3),
        "primary": ("#5c6b56", 2), "secondary": ("#4c5b47", 2),
        "tertiary": ("#3e4b39", 1), "unclassified": ("#303b2c", 1),
        "residential": ("#293226", 1),
    }
    rendered = 0
    for way in sorted(ways, key=lambda way: way.get("tags", {}).get("highway") != "residential"):
        geometry = way.get("geometry", [])
        highway = way.get("tags", {}).get("highway", "").removesuffix("_link")
        if len(geometry) < 2 or highway not in styles:
            continue
        colour, width = styles[highway]
        draw.line([project(point) for point in geometry], fill=colour, width=width)
        rendered += 1

    image = image.resize((CONFIG["width"], CONFIG["height"]), Image.Resampling.LANCZOS)
    output = ROOT / "public" / CONFIG["image"].lstrip("/")
    image.save(output, "WEBP", quality=92, method=6)
    print(f"Rendered {rendered:,} roads to {output.relative_to(ROOT)} ({output.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
