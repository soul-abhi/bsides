"""Export QGIS-prepared Delhi data as batched architectural GLB tiles.

blender --background --python export-blender.py -- geometry.json output
Optional --gis-addons and --python-packages support user-local installations.
"""
import argparse
from collections import defaultdict
import hashlib
import importlib
import json
import math
from pathlib import Path
import sys

import bpy

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("geometry", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--gis-addons", type=Path)
parser.add_argument("--python-packages", action="append", default=[])
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
sys.path.extend(args.python_packages)
from shapely import constrained_delaunay_triangles
from shapely.geometry import Polygon

data = json.loads(args.geometry.read_text())
args.output.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

if args.gis_addons:
    import addon_utils
    sys.path.insert(0, str(args.gis_addons))
    gis = addon_utils.enable("BlenderGIS-master", default_set=True)
    if gis is None:
        raise RuntimeError("BlenderGIS did not enable")
    geo = importlib.import_module("BlenderGIS-master.geoscene").GeoScene(bpy.context.scene)
    geo.crs = "EPSG:32643"
    geo.setOriginPrj(*data["originUTM"])

black = bpy.data.materials.new("Obsidian / unlit")
black.diffuse_color = (0.004, 0.006, 0.008, 1)


def mesh(name, vertices, edges, faces):
    geometry = bpy.data.meshes.new(name)
    geometry.from_pydata(vertices, edges, faces)
    geometry.update()
    obj = bpy.data.objects.new(name, geometry)
    bpy.context.collection.objects.link(obj)
    if faces:
        obj.data.materials.append(black)
    obj["source"] = "© OpenStreetMap contributors / ODbL 1.0"
    return obj


def lines_mesh(name, lines, altitude=0.5):
    vertices, edges = [], []
    for line in lines:
        offset = len(vertices)
        vertices.extend((x, y, altitude) for x, y in line)
        edges.extend((offset + i, offset + i + 1) for i in range(len(line) - 1))
    return mesh(name, vertices, edges, [])


def export(name, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    path = args.output / f"{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True,
                            export_animations=False, export_cameras=False, export_lights=False,
                            export_normals=False, export_texcoords=False, export_attributes=False,
                            export_extras=True, export_materials="EXPORT", use_mesh_edges=True,
                            export_yup=True)
    for obj in objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    return {"url": f"/media/delhi/{path.name}", "bytes": path.stat().st_size,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


overview = export("overview", [lines_mesh("roads", data["roads"], 0.4),
                               lines_mesh("boundary", data["boundary"], 2),
                               *[lines_mesh(route["name"], route["lines"], 4) for route in data["metro"]]])

tiles = defaultdict(list)
for building in data["buildings"]:
    polygon = Polygon(building["rings"][0], building["rings"][1:])
    x, y = polygon.centroid.coords[0]
    tiles[(math.floor(x / 800), math.floor(y / 800))].append(building)

assets = []
for (tx, ty), buildings in sorted(tiles.items()):
    vertices, faces, edge_vertices, edges = [], [], [], []
    for building in buildings:
        height = building["height"]
        polygon = Polygon(building["rings"][0], building["rings"][1:])
        for triangle in constrained_delaunay_triangles(polygon).geoms:
            offset = len(vertices)
            vertices.extend((x, y, height) for x, y in list(triangle.exterior.coords)[:3])
            faces.append((offset, offset + 1, offset + 2))
        for ring in building["rings"]:
            for a, b in zip(ring, ring[1:]):
                offset = len(vertices)
                vertices.extend([(a[0], a[1], 0), (b[0], b[1], 0), (b[0], b[1], height), (a[0], a[1], height)])
                faces.append((offset, offset + 1, offset + 2, offset + 3))
                offset = len(edge_vertices)
                edge_vertices.extend([(a[0], a[1], 0), (a[0], a[1], height), (b[0], b[1], height)])
                edges.extend([(offset, offset + 1), (offset + 1, offset + 2)])
    asset = export(f"buildings-{tx}-{ty}", [mesh("building-solids", vertices, [], faces), mesh("building-edges", edge_vertices, edges, [])])
    asset.update({"center": [(tx + 0.5) * 800, 0, -(ty + 0.5) * 800], "buildings": len(buildings)})
    assets.append(asset)

detail_roads = export("detail-roads", [lines_mesh("detail-roads", data["detailRoads"], 0.7)])
report = {"version": 1, "origin": data["origin"], "projection": data["crs"],
          "axis": "X east, Y up, Z south; metres relative to Rajiv Chowk",
          "overview": overview, "detailRoads": detail_roads, "tiles": assets,
          "buildingCount": len(data["buildings"]),
          "estimatedHeights": sum(b["heightSource"] != "osm-height" for b in data["buildings"]),
          "terrain": "Flat datum; no elevation dataset", "metro": "Four OSM routes; alignments shown at schematic surface elevation",
          "roadCoverage": "Overview roads are clipped to Delhi within 76.98–77.44°E, 28.49–28.79°N; outer districts have incomplete road coverage",
          "attribution": "© OpenStreetMap contributors", "license": "https://opendatacommons.org/licenses/odbl/1-0/",
          "source": "https://www.openstreetmap.org/copyright"}
(args.output / "manifest.json").write_text(json.dumps(report, indent=2) + "\n")
print(f"Exported {len(assets)} building tiles and overview; {sum(a['bytes'] for a in assets) + overview['bytes'] + detail_roads['bytes']:,} bytes")
