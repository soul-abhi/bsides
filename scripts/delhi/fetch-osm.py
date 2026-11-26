"""Fetch a small, reproducible central-Delhi extract from the public OSM API.

Raw downloads stay outside the website. No API key or external browser requests
are needed by the finished cinematic. Existing files are reused, not overwritten.
"""
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET

API = "https://api.openstreetmap.org/api/0.6"
TILES = [
    (77.200, 28.615, 77.215, 28.629),
    (77.215, 28.615, 77.230, 28.629),
    (77.200, 28.629, 77.215, 28.643),
    (77.215, 28.629, 77.230, 28.643),
]
RELATIONS = {
    "blue-line": 447209,
    "yellow-line": 447210,
    "violet-line": 2535797,
    "airport-express": 2535798,
    "delhi-boundary": 1942586,
}


def download(url, path):
    if not path.exists():
        request = urllib.request.Request(url, headers={"User-Agent": "DelhiBlueprint/1.0 (local geographic visualization)"})
        with urllib.request.urlopen(request, timeout=120) as response:
            content = response.read(80_000_001)
        if len(content) > 80_000_000:
            raise ValueError(f"Response exceeds the 80 MB limit: {url}")
        ET.fromstring(content)
        temporary = path.with_suffix(".partial")
        temporary.write_bytes(content)
        temporary.replace(path)
    root = ET.parse(path).getroot()
    if root.tag != "osm":
        raise ValueError(f"Not an OSM extract: {path}")
    print(f"Validated {path.name}: {len(root):,} elements", flush=True)
    return {"file": path.name, "url": url, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    sources = []
    for index, bounds in enumerate(TILES):
        url = f"{API}/map?bbox={','.join(map(str, bounds))}"
        sources.append(download(url, args.output / f"centre-{index}.osm"))
    for name, relation in RELATIONS.items():
        sources.append(download(f"{API}/relation/{relation}/full", args.output / f"{name}.osm"))
    manifest = {"retrievedAt": datetime.now(timezone.utc).isoformat(), "bounds": [77.2, 28.615, 77.23, 28.643], "sources": sources}
    (args.output / "sources.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
