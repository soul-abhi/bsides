import {
  BoxGeometry, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, EdgesGeometry, Float32BufferAttribute,
  Euler, ExtrudeGeometry, Group, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial,
  PlaneGeometry, Quaternion, Shape, SRGBColorSpace, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Triple = [number, number, number];

/** Batched black occluders plus selective crease edges; never triangle wireframes. */
export class BlueprintBuilder {
  group = new Group();
  private solids: BufferGeometry[] = [];
  private outlines: BufferGeometry[] = [];
  constructor(public name: string, private edgeColor = "#d1d1d1") { this.group.name = name; }

  geometry(geometry: BufferGeometry, position: Triple = [0, 0, 0], rotation: Triple = [0, 0, 0], outline = true) {
    const q = new Quaternion().setFromEuler(new Euler(...rotation));
    const matrix = new Matrix4().compose(new Vector3(...position), q, new Vector3(1, 1, 1));
    geometry.applyMatrix4(matrix);
    if (outline) {
      const edges = new EdgesGeometry(geometry, 27);
      this.outlines.push(edges);
    }
    const simple = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const key of Object.keys(simple.attributes)) if (key !== "position") simple.deleteAttribute(key);
    simple.clearGroups();
    this.solids.push(simple);
    geometry.dispose();
  }

  box(size: Triple, position: Triple, rotation: Triple = [0, 0, 0], outline = true) { this.geometry(new BoxGeometry(...size), position, rotation, outline); }
  cylinder(radius: number, length: number, position: Triple, rotation: Triple = [0, 0, 0], segments = 10) { this.geometry(new CylinderGeometry(radius, radius, length, segments), position, rotation); }
  beam(a: Triple, b: Triple, radius = 0.035) {
    const start = new Vector3(...a), end = new Vector3(...b), delta = end.clone().sub(start);
    const geometry = new CylinderGeometry(radius, radius, delta.length(), 6);
    geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize()));
    this.geometry(geometry, start.add(end).multiplyScalar(0.5).toArray() as Triple);
  }

  /** Sub-pixel architectural courses need a stroke, not a triangulated pipe. */
  line(a: Triple, b: Triple) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute([...a, ...b], 3));
    this.outlines.push(geometry);
  }

  roundedPanel(width: number, height: number, depth: number, position: Triple, radius = 0.1, rotation: Triple = [0, 0, 0]) {
    const s = new Shape(), x = -width / 2, y = -height / 2, r = Math.min(radius, width / 3, height / 3);
    s.moveTo(x + r, y); s.lineTo(x + width - r, y); s.quadraticCurveTo(x + width, y, x + width, y + r);
    s.lineTo(x + width, y + height - r); s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    s.lineTo(x + r, y + height); s.quadraticCurveTo(x, y + height, x, y + height - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const geometry = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1, curveSegments: 5 });
    geometry.translate(0, 0, -depth / 2);
    this.geometry(geometry, position, rotation);
  }

  finish() {
    if (this.solids.length) {
      const geometry = mergeGeometries(this.solids);
      const solid = new Mesh(geometry, new MeshBasicMaterial({ color: "#050505", side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, fog: true }));
      solid.name = `${this.name}:occluders`;
      this.group.add(solid);
    }
    if (this.outlines.length) {
      const edges = new LineSegments(mergeGeometries(this.outlines), new LineBasicMaterial({ color: this.edgeColor, transparent: true, opacity: 0.86, depthWrite: false, fog: true }));
      edges.name = `${this.name}:creases`;
      this.group.add(edges);
    }
    [...this.solids, ...this.outlines].forEach(geometry => geometry.dispose());
    this.solids = []; this.outlines = [];
    return this.group;
  }
}

export function signTexture(lines: { text: string; size: number; weight?: string }[], width = 1024, height = 384, dotMatrix = false, logo?: HTMLImageElement) {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Station signage requires a Canvas2D context");
  ctx.fillStyle = "#050505"; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#adadad"; ctx.lineWidth = 2; ctx.strokeRect(12, 12, width - 24, height - 24);
  let textLeft = 30;
  if (logo) {
    const logoWidth = width * 0.28;
    const logoHeight = logoWidth * logo.naturalHeight / logo.naturalWidth;
    ctx.save();
    ctx.filter = "grayscale(1)";
    ctx.drawImage(logo, width * 0.04, (height - logoHeight) / 2, logoWidth, logoHeight);
    ctx.restore();
    textLeft = width * 0.36;
  }
  const textWidth = width - textLeft - 30;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#f5f5f5";
  const total = lines.reduce((sum, line) => sum + line.size * 1.4, 0);
  let y = (height - total) / 2;
  for (const line of lines) {
    y += line.size * 0.7;
    ctx.font = `${line.weight ?? "500"} ${line.size}px ${dotMatrix ? "monospace" : "Arial, sans-serif"}`;
    ctx.fillText(line.text, textLeft + textWidth / 2, y, textWidth);
    y += line.size * 0.7;
  }
  if (dotMatrix) {
    ctx.globalCompositeOperation = "destination-out";
    for (let x = 0; x < width; x += 5) ctx.fillRect(x, 0, 1, height);
    for (let y = 0; y < height; y += 5) ctx.fillRect(0, y, width, 1);
    ctx.globalCompositeOperation = "destination-over"; ctx.fillStyle = "#050505"; ctx.fillRect(0, 0, width, height);
  }
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function signPlane(texture: CanvasTexture, width: number, height: number, position: Triple, rotation: Triple = [0, Math.PI, 0]) {
  const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: texture, toneMapped: false, fog: true }));
  mesh.position.set(...position); mesh.rotation.set(...rotation);
  mesh.name = "physical-sign-face";
  return mesh;
}

export function disposeBlueprint(group: Group) {
  const geometries = new Set<BufferGeometry>(), materials = new Set<import("three").Material>(), textures = new Set<import("three").Texture>();
  group.traverse(object => {
    if (object instanceof Mesh || object instanceof LineSegments) {
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.add(material);
        if (material instanceof MeshBasicMaterial && material.map) textures.add(material.map);
      }
    }
  });
  geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); textures.forEach(texture => texture.dispose());
}
