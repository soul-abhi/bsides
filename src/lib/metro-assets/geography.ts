import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Shape } from "three";
import { BlueprintBuilder } from "./blueprint";

export type CorridorData = {
  buildings: { id: number; ring: number[][]; height: number; heightSource: string }[];
  roads: { id: number; kind: string; points: number[][] }[];
  water: number[][][];
  railways: number[][][];
};

function lines(name: string, paths: number[][][], color: string, y = 0.08) {
  const positions: number[] = [];
  for (const path of paths) for (let i = 1; i < path.length; i++) positions.push(path[i - 1][0], y, path[i - 1][1], path[i][0], y, path[i][1]);
  const geometry = new BufferGeometry(); geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const object = new LineSegments(geometry, new LineBasicMaterial({ color, transparent: true, opacity: 0.65, depthWrite: false }));
  object.name = name;
  return object;
}

export function createCorridorGeography(data: CorridorData) {
  const root = new Group(); root.name = "OSM:Supreme-Court-Indraprastha";
  const tiles = new Map<string, BlueprintBuilder>();
  for (const building of data.buildings) {
    // The mapped Supreme Court shell is replaced by the walkable station model.
    // Its unsurveyed ground extrusion would otherwise fill the real elevated station.
    if (building.id === 351561046) continue;
    const ring = building.ring;
    const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
    const cz = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
    const tile = `${Math.floor(cx / 200)}:${Math.floor(cz / 200)}`;
    if (!tiles.has(tile)) tiles.set(tile, new BlueprintBuilder(`footprints:${tile}`, "#707070"));
    const b = tiles.get(tile)!;
    const shape = new Shape(); ring.forEach(([x, z], i) => i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z));
    const geometry = new ExtrudeGeometry(shape, { depth: building.height, bevelEnabled: false, curveSegments: 1 });
    geometry.rotateX(-Math.PI / 2);
    b.geometry(geometry);
    // Deterministic architectural courses on real footprints, without invented towers.
    if (building.height > 6) {
      for (let y = 3.2; y < building.height - 0.5; y += 3.2) {
        for (let i = 1; i < ring.length; i++) b.line([ring[i - 1][0], y, ring[i - 1][1]], [ring[i][0], y, ring[i][1]]);
      }
    }
  }
  tiles.forEach(builder => root.add(builder.finish()));
  root.add(lines("local-highways", data.roads.map(road => road.points), "#838383"));
  root.add(lines("Indian-Railways:OSM", data.railways, "#707070", 0.15));
  return root;
}

export function createYamuna(data: CorridorData) {
  const root = new Group(); root.name = "Yamuna:OSM-waterways";
  root.add(lines("Yamuna:river-and-bank", data.water, "#c9c9c9", 0.1));
  return root;
}
