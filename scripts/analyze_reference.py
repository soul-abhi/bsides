"""Inspect the supplied reference locally; the image is never copied into the site."""

import argparse
import json

from PIL import Image, ImageDraw

from extract_contours import DELHI, LEFT_ORBIT, NASAL, RIGHT_ORBIT, SKULL, YAMUNA


REGIONS = {
    "delhi_boundary": (230, 75, 1005, 855),
    "skull": (400, 385, 888, 785),
    "india_gate": (551, 194, 721, 394),
    "domed_monument": (365, 242, 551, 400),
    "qutub_minar": (773, 152, 838, 391),
    "river": (800, 300, 889, 685),
    "targeting_frame": (126, 22, 1135, 850),
    "crosshair": (548, 348, 721, 518),
    "branding": (210, 818, 1043, 1135),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image")
    parser.add_argument("--overlay", help="Optional local path for a contour review image")
    args = parser.parse_args()
    image = Image.open(args.image).convert("RGB").resize((1254, 1254))
    edges = []
    pixels = image.load()
    for x, y in DELHI[:-1]:
        neighborhood = [pixels[a, b] for a in range(x - 7, x + 8) for b in range(y - 7, y + 8)]
        edges.append(any(r > 65 and r > max(g, b) * 1.65 for r, g, b in neighborhood))
    print(json.dumps({"regions": REGIONS, "boundary_anchors_near_red": sum(edges), "boundary_anchors": len(edges)}, indent=2))
    if args.overlay:
        draw = ImageDraw.Draw(image)
        for shape in (DELHI, YAMUNA, SKULL, LEFT_ORBIT, RIGHT_ORBIT, NASAL):
            draw.line(shape, fill="#489eaa", width=2)
        image.save(args.overlay)


if __name__ == "__main__":
    main()
