"""Acquire bounded public OSM map data for the selected Blue Line corridor."""
import argparse
import importlib.util
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("fetch_osm", Path(__file__).with_name("fetch-osm.py"))
fetch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fetch)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
bounds = [(77.235, 28.615, 77.25, 28.631), (77.25, 28.615, 77.265, 28.631),
          (77.265, 28.615, 77.28, 28.631)]
sources = [fetch.download(f"{fetch.API}/map?bbox={','.join(map(str, box))}", args.output / f"corridor-{i}.osm")
           for i, box in enumerate(bounds)]
(args.output / "sources.json").write_text(json.dumps({"retrievedAt": datetime.now(timezone.utc).isoformat(), "sources": sources}, indent=2) + "\n")
