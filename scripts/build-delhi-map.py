"""Rebuild the attributed Delhi crop from EOX's CC BY 4.0 Sentinel-2 layer."""

import io
import json
import math
from pathlib import Path
from urllib.request import urlopen

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "src/content/delhi-satellite.json").read_text())
ZOOM = 12
TILE_SIZE = 256


def project(longitude, latitude):
    scale = TILE_SIZE * 2**ZOOM
    angle = math.radians(latitude)
    return (
        (longitude + 180) / 360 * scale,
        (1 - math.asinh(math.tan(angle)) / math.pi) / 2 * scale,
    )


def main():
    left, top = project(CONFIG["west"], CONFIG["north"])
    right, bottom = project(CONFIG["east"], CONFIG["south"])
    x_start, y_start = math.floor(left / TILE_SIZE), math.floor(top / TILE_SIZE)
    x_end, y_end = math.floor(right / TILE_SIZE), math.floor(bottom / TILE_SIZE)
    mosaic = Image.new("RGB", ((x_end - x_start + 1) * TILE_SIZE, (y_end - y_start + 1) * TILE_SIZE))

    for y in range(y_start, y_end + 1):
        for x in range(x_start, x_end + 1):
            url = f"{CONFIG['source']}wmts/1.0.0/{CONFIG['layer']}/default/GoogleMapsCompatible/{ZOOM}/{y}/{x}.jpg"
            with urlopen(url, timeout=30) as response:
                if response.headers.get_content_type() != "image/jpeg":
                    raise ValueError(f"Missing imagery tile at {x}, {y}")
                tile = Image.open(io.BytesIO(response.read())).convert("RGB")
            if tile.size != (TILE_SIZE, TILE_SIZE):
                raise ValueError(f"Unexpected tile size at {x}, {y}: {tile.size}")
            mosaic.paste(tile, ((x - x_start) * TILE_SIZE, (y - y_start) * TILE_SIZE))

    extent = (
        left - x_start * TILE_SIZE, top - y_start * TILE_SIZE,
        right - x_start * TILE_SIZE, bottom - y_start * TILE_SIZE,
    )
    crop = mosaic.transform(
        (CONFIG["width"], CONFIG["height"]), Image.Transform.EXTENT, extent,
        resample=Image.Resampling.BICUBIC,
    )
    output = ROOT / "public" / CONFIG["image"].lstrip("/")
    output.parent.mkdir(parents=True, exist_ok=True)
    crop.save(output, "WEBP", quality=88, method=6)
    print(f"Saved {output.relative_to(ROOT)} ({output.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
