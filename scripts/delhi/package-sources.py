"""Package source provenance and the ODbL derived database alongside GLBs."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("raw", type=Path)
parser.add_argument("prepared", type=Path)
parser.add_argument("roads", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
geometry = args.prepared / "geometry.json"
(args.output / "source-geometry.json.gz").write_bytes(gzip.compress(geometry.read_bytes(), mtime=0))
sources = json.loads((args.raw / "sources.json").read_text())
sources["overviewRoads"] = {
    "source": "Public OpenStreetMap Overpass extract reused from the existing local map renderer",
    "bounds": [76.98, 28.49, 77.44, 28.79],
    "sha256": hashlib.sha256(args.roads.read_bytes()).hexdigest(),
}
sources["processing"] = {"qgis": "3.40.6", "blender": "4.3.2", "blenderGIS": "2.2.14",
                         "heightReport": json.loads((args.prepared / "report.json").read_text())}
(args.output / "sources.json").write_text(json.dumps(sources, indent=2) + "\n")
print("Packaged geographic source data and provenance")
