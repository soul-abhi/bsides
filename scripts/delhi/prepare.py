"""Project public OSM extracts with QGIS and prepare blueprint geometry.

Run with QGIS, Shapely 2.1 and PyProj available to Python. Outputs use metres,
EPSG:32643, relative to Rajiv Chowk. No elevation dataset is assumed.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

from qgis.core import (QgsApplication, QgsCoordinateReferenceSystem,
                       QgsCoordinateTransform, QgsPointXY, QgsProject, QgsVectorLayer)
from shapely.geometry import LineString, Polygon, mapping
from shapely.ops import polygonize, unary_union

ORIGIN = [77.2184, 28.6328]
RELATIONS = {"blue-line": 447209, "yellow-line": 447210,
             "violet-line": 2535797, "airport-express": 2535798}


def tags(element):
    return {t.get("k"): t.get("v") for t in element.findall("tag")}


def parts(geometry, kind):
    if geometry.is_empty:
        return []
    if geometry.geom_type == kind:
        return [geometry]
    return [part for child in getattr(geometry, "geoms", []) for part in parts(child, kind)]


def height_of(properties):
    value = properties.get("height", "")
    if re.fullmatch(r"\d+(\.\d+)?\s*(m)?", value):
        return min(350, max(2, float(value.rstrip("m ")))), "osm-height"
    levels = properties.get("building:levels", "")
    if re.fullmatch(r"\d+(\.\d+)?", levels):
        return min(350, max(3, float(levels) * 3.2)), "estimated-from-levels"
    return 10, "estimated-default"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw", type=Path)
    parser.add_argument("roads", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--qgis-prefix", default="/usr")
    args = parser.parse_args()
    QgsApplication.setPrefixPath(args.qgis_prefix, True)
    app = QgsApplication([], False)
    app.initQgis()
    project = QgsProject.instance()
    crs = QgsCoordinateReferenceSystem("EPSG:32643")
    project.setCrs(crs)
    transform = QgsCoordinateTransform(QgsCoordinateReferenceSystem("EPSG:4326"), crs, project)
    origin = transform.transform(QgsPointXY(*ORIGIN))
    local_crs = QgsCoordinateReferenceSystem.fromProj(f"+proj=tmerc +lat_0=0 +lon_0=75 +k=0.9996 +x_0={500000-origin.x()} +y_0={-origin.y()} +datum=WGS84 +units=m +no_defs")
    project.setCrs(local_crs)

    def project_point(lon, lat):
        p = transform.transform(QgsPointXY(float(lon), float(lat)))
        return [round(p.x() - origin.x(), 2), round(p.y() - origin.y(), 2)]

    nodes, ways, relations = {}, {}, {}
    for file in sorted(args.raw.glob("*.osm")):
        for element in ET.parse(file).getroot():
            if element.tag == "node":
                nodes[element.get("id")] = element
            elif element.tag == "way":
                ways[element.get("id")] = element
            elif element.tag == "relation":
                relations[element.get("id")] = element

    def way_coords(way):
        refs = [nd.get("ref") for nd in way.findall("nd")]
        if not all(ref in nodes for ref in refs):
            return []
        return [project_point(nodes[ref].get("lon"), nodes[ref].get("lat")) for ref in refs]

    def relation_polygons(relation):
        rings = {"outer": [], "inner": []}
        for member in relation.findall("member"):
            role = member.get("role") or "outer"
            if member.get("type") == "way" and role in rings and member.get("ref") in ways:
                coords = way_coords(ways[member.get("ref")])
                if len(coords) > 1:
                    rings[role].append(LineString(coords))
        outers = list(polygonize(unary_union(rings["outer"])))
        inners = list(polygonize(unary_union(rings["inner"])))
        geometry = unary_union(outers)
        if inners:
            geometry = geometry.difference(unary_union(inners))
        return parts(geometry, "Polygon")

    boundary_parts = relation_polygons(relations["1942586"])
    boundary = unary_union(boundary_parts)
    if not boundary_parts or not 1.3e9 < boundary.area < 1.7e9:
        raise ValueError(f"Invalid Delhi boundary: {boundary.area} square metres")

    buildings, member_buildings = [], set()
    skipped = Counter()

    def building(identifier, properties, polygons):
        height, source = height_of(properties)
        for polygon in polygons:
            if not polygon.is_valid or polygon.area < 6:
                skipped["invalid-or-tiny"] += 1
                continue
            x, y = polygon.centroid.coords[0]
            if abs(x) > 1900 or abs(y) > 2100:
                continue
            buildings.append({"id": identifier, "height": height, "heightSource": source,
                              "rings": [[list(p) for p in polygon.exterior.coords]] +
                              [[list(p) for p in ring.coords] for ring in polygon.interiors]})

    for identifier, relation in relations.items():
        properties = tags(relation)
        if "building" not in properties or properties.get("building") == "no":
            continue
        polygons = relation_polygons(relation)
        if polygons:
            building(f"relation/{identifier}", properties, polygons)
            member_buildings.update(m.get("ref") for m in relation.findall("member") if m.get("type") == "way")
    detailed_roads = []
    for identifier, way in ways.items():
        properties = tags(way)
        coords = way_coords(way)
        if not coords:
            skipped["incomplete-way"] += 1
            continue
        if "building" in properties and properties["building"] != "no" and identifier not in member_buildings:
            if len(coords) >= 4 and coords[0] == coords[-1]:
                building(f"way/{identifier}", properties, [Polygon(coords)])
            else:
                skipped["open-building"] += 1
        if "highway" in properties and len(coords) > 1:
            detailed_roads.append(coords)

    metro = []
    for name, identifier in RELATIONS.items():
        relation = relations[str(identifier)]
        lines = []
        for member in relation.findall("member"):
            if member.get("type") == "way" and member.get("ref") in ways:
                coords = way_coords(ways[member.get("ref")])
                if len(coords) > 1:
                    lines.append(coords)
        metro.append({"name": name, "id": identifier, "lines": lines})

    overview_roads = []
    with args.roads.open() as handle:
        road_data = json.load(handle)
    for road in road_data["elements"]:
        if road.get("tags", {}).get("highway") not in {"motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified"}:
            continue
        coords = [project_point(p["lon"], p["lat"]) for p in road.get("geometry", [])]
        if len(coords) < 2:
            continue
        for line in parts(LineString(coords).intersection(boundary).simplify(12), "LineString"):
            overview_roads.append([list(p) for p in line.coords])

    args.output.mkdir(parents=True, exist_ok=True)
    payload = {"origin": ORIGIN, "originUTM": [origin.x(), origin.y()], "crs": "EPSG:32643",
               "boundary": [[list(p) for p in polygon.exterior.coords] for polygon in boundary_parts],
               "roads": overview_roads, "detailRoads": detailed_roads,
               "metro": metro, "buildings": buildings}
    (args.output / "geometry.json").write_text(json.dumps(payload, separators=(",", ":")) + "\n")

    # The saved QGIS project keeps the same local metre coordinates as Blender.
    layers = {
        "buildings": [(Polygon(b["rings"][0], b["rings"][1:]), {k: v for k, v in b.items() if k != "rings"}) for b in buildings],
        "delhi-boundary": [(boundary, {"osm_relation": 1942586})],
        "roads": [(LineString(line), {}) for line in overview_roads],
        "metro": [(LineString(line), {"name": route["name"]}) for route in metro for line in route["lines"]],
    }
    for name, features in layers.items():
        path = args.output / f"{name}.geojson"
        path.write_text(json.dumps({"type": "FeatureCollection", "features": [
            {"type": "Feature", "geometry": mapping(geometry), "properties": properties}
            for geometry, properties in features]}))
        layer = QgsVectorLayer(str(path), name, "ogr")
        if not layer.isValid():
            raise RuntimeError(f"QGIS could not load {path}")
        # Local metre engineering grid, not absolute UTM coordinates.
        layer.setCrs(local_crs)
        project.addMapLayer(layer)
    project.setFileName(str(args.output / "delhi.qgz"))
    project.write()
    report = {"buildings": len(buildings), "heights": dict(Counter(b["heightSource"] for b in buildings)),
              "overviewRoads": len(overview_roads), "metroRoutes": len(metro),
              "boundaryAreaKm2": round(boundary.area / 1e6, 2), "skipped": dict(skipped)}
    (args.output / "report.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    project.clear()
    app.exitQgis()


if __name__ == "__main__":
    main()
