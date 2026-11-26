"""Prepare real Blue Line alignment and local geography in the shared metric grid."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("raw", type=Path)
parser.add_argument("blue", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
nodes, ways, relations = {}, {}, {}
for file in [args.blue, *sorted(args.raw.glob("*.osm"))]:
    for e in ET.parse(file).getroot():
        if e.tag == "node": nodes[e.get("id")] = e
        if e.tag == "way": ways[e.get("id")] = e
        if e.tag == "relation": relations[e.get("id")] = e
transform = Transformer.from_crs(4326, 32643, always_xy=True)
origin = transform.transform(77.2184, 28.6328)


def point(node):
    x, y = transform.transform(float(node.get("lon")), float(node.get("lat")))
    return [round(x - origin[0], 3), round(-(y - origin[1]), 3)]


def coords(way):
    refs = [n.get("ref") for n in way.findall("nd")]
    return [point(nodes[ref]) for ref in refs] if all(ref in nodes for ref in refs) else []


def tags(e):
    return {t.get("k"): t.get("v") for t in e.findall("tag")}


track = list(reversed(coords(ways["43766190"])))
line = LineString(track)
stations = []
for identifier, name in [("554257824", "Supreme Court"), ("554257831", "Indraprastha")]:
    p = point(nodes[identifier])
    stations.append({"name": name, "osmId": int(identifier), "position": p, "distance": round(line.project(Point(p)), 3)})
buildings, roads, water, railways = [], [], [], []
skipped = 0
for identifier, way in ways.items():
    t, c = tags(way), coords(way)
    if len(c) < 2: continue
    if t.get("highway"): roads.append({"id": int(identifier), "kind": t["highway"], "points": c})
    if t.get("waterway") == "river" or t.get("water") == "river": water.append(c)
    if t.get("railway") == "rail": railways.append(c)
    if "building" not in t or t["building"] == "no" or len(c) < 4 or c[0] != c[-1]: continue
    polygon = Polygon(c)
    if not polygon.is_valid or polygon.area < 8:
        skipped += 1
        continue
    height, source = 10., "estimated-default"
    try:
        if "height" in t: height, source = float(t["height"].replace("m", "").strip()), "osm-height"
        elif "building:levels" in t: height, source = float(t["building:levels"]) * 3.2, "estimated-from-levels"
    except ValueError: pass
    buildings.append({"id": int(identifier), "ring": c, "height": round(max(3, min(200, height)), 2), "heightSource": source})

data = {"origin": [77.2184, 28.6328], "crs": "EPSG:32643", "axis": "east/up/south",
        "track": track, "trackWay": 43766190, "stations": stations, "railHeight": 14,
        "buildings": buildings, "roads": roads, "water": water, "railways": railways,
        "approximations": ["14 m constant rail elevation; no surveyed elevation", "Station entrances, interiors and platform dimensions are reference-based", "Train is a dimensional Blue Line-inspired model, not a manufacturer CAD asset", "Building heights without OSM tags use a 10 m estimate", "Only complete building ways are modelled; multipolygon buildings are omitted"],
        "attribution": "© OpenStreetMap contributors / ODbL 1.0"}
args.output.mkdir(parents=True, exist_ok=True)
encoded = (json.dumps(data, separators=(",", ":")) + "\n").encode()
(args.output / "corridor.json").write_bytes(encoded)
(args.output / "corridor.json.gz").write_bytes(gzip.compress(encoded, mtime=0))
sources = json.loads((args.raw / "sources.json").read_text())
sources["blueRoute"] = {"url": "https://api.openstreetmap.org/api/0.6/relation/447209/full", "sha256": hashlib.sha256(args.blue.read_bytes()).hexdigest()}
sources["report"] = {"buildings": len(buildings), "roads": len(roads), "waterSegments": len(water), "skippedBuildings": skipped, "trackWay": 43766190, "trackLength": round(line.length, 2), "stations": stations}
(args.output / "corridor-sources.json").write_text(json.dumps(sources, indent=2) + "\n")
# A compact build-time module avoids shipping road/building coordinates in JS.
target = Path("src/content/metro-corridor.json")
target.write_text(json.dumps({k: data[k] for k in ["origin", "track", "stations", "railHeight", "trackWay"]}, indent=2) + "\n")
print(json.dumps(sources["report"], indent=2))
