import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { content } from "@/content/site";
import { BlueprintBuilder, signPlane, signTexture, type Triple } from "./blueprint";
import { railPose, STATIONS } from "../metro-cinematic";

function railing(b: BlueprintBuilder, a: Triple, c: Triple, posts = 12) {
  b.beam([a[0], a[1] + 1, a[2]], [c[0], c[1] + 1, c[2]], 0.035);
  b.beam([a[0], a[1] + 0.5, a[2]], [c[0], c[1] + 0.5, c[2]], 0.02);
  for (let i = 0; i <= posts; i++) {
    const t = i / posts, p = a.map((v, axis) => v + (c[axis] - v) * t) as Triple;
    b.beam(p, [p[0], p[1] + 1.03, p[2]], 0.025);
  }
}

function stairs(b: BlueprintBuilder, x: number, z0: number, z1: number, y0: number, y1: number, width: number) {
  const count = Math.ceil((y1 - y0) / 0.17);
  for (let i = 0; i < count; i++) {
    const dz = (z1 - z0) / count, top = y0 + (y1 - y0) * (i + 1) / count;
    b.box([width, 0.16, dz], [x, top - 0.08, z0 + (i + 0.5) * dz]);
  }
  for (const side of [-1, 1]) railing(b, [x + side * width / 2, y0, z0], [x + side * width / 2, y1, z1], Math.ceil(count / 5));
}

function distantStation() {
  const b = new BlueprintBuilder("station:distant-envelope", "#999999");
  b.box([16.2, 0.4, 166], [9.9, 1.05, 0]);
  b.box([4.4, 0.4, 166], [-6.45, 1.05, 0]);
  for (let i = 0; i < 24; i++) {
    const t = (i + 0.5) / 24, slope = Math.atan(Math.cos(t * Math.PI) * 2.4 * Math.PI / 27);
    b.box([1.15 / Math.cos(slope), 0.055, 169], [-9 + t * 27, 7.65 + Math.sin(t * Math.PI) * 2.4, 0], [0, 0, slope]);
  }
  for (let z = -77; z < 83; z += 12) for (const x of [-8.1, 10.5, 17.5]) b.box([0.38, 7, 0.42], [x, 4.65, z]);
  for (const x of [-8.6, 17.8]) for (const y of [1.75, 2.25]) b.line([x, y, -82], [x, y, 82]);
  b.box([8, 0.3, 30], [14.5, -5.7, -8]);
  for (const [z0, z1, y0, y1] of [[-42, -18, -14, -5.55], [0, 16.5, -5.55, 1.25]]) {
    const length = Math.hypot(z1 - z0, y1 - y0), slope = -Math.atan2(y1 - y0, z1 - z0);
    b.box([2.4, 0.16, length], [14, (y0 + y1) / 2, (z0 + z1) / 2], [slope, 0, 0]);
    for (const x of [12.8, 15.2]) b.line([x, y0 + 1, z0], [x, y1 + 1, z1]);
  }
  const root = b.finish();
  root.traverse(object => { object.userData.lodProxy = true; });
  return root;
}

export function createMetroStation(index: number, noticeBoardLogo?: HTMLImageElement) {
  const b = new BlueprintBuilder(`station:${STATIONS[index].name}`, "#bababa");
  const floor = 1.25;
  // Side platform with an actual stairwell void in its floor.
  b.box([9.7, 0.4, 166], [6.65, floor - 0.2, 0]);
  b.box([6.4, 0.4, 83], [14.7, floor - 0.2, -41.5]);
  b.box([6.4, 0.4, 66], [14.7, floor - 0.2, 50]);
  b.box([1.2, 0.4, 17], [11.8, floor - 0.2, 8.5]);
  b.box([1.1, 0.4, 17], [17.25, floor - 0.2, 8.5]);
  b.box([4.4, 0.4, 166], [-6.45, floor - 0.2, 0]);
  // Tactile/safety strips are restrained physical grooves, not glowing bands.
  for (const x of [2.05, 2.19, 2.33, 2.47, 2.61]) b.box([0.025, 0.012, 162], [x, floor + 0.008, 0]);
  for (let z = -81; z <= 81; z += 1.2) b.box([7.7, 0.005, 0.013], [6.4, floor + 0.009, z]);
  for (let x = 3; x < 17.5; x += 1.2) b.box([0.012, 0.005, 162], [x, floor + 0.01, 0]);
  // Columns, bearing brackets, barrel-vault roof and structural ribs.
  for (let z = -77; z < 83; z += 12) {
    for (const x of [-8.1, 10.5, 17.5]) {
      b.box([0.38, 7, 0.42], [x, 4.65, z]);
      b.box([0.7, 0.2, 0.8], [x, 1.38, z]);
      b.beam([x, 6.7, z], [x + (x > 0 ? -1.5 : 1.5), 8, z], 0.065);
    }
    const arc: Triple[] = [];
    for (let i = 0; i <= 20; i++) {
      const x = -9 + i * 27 / 20;
      arc.push([x, 7.65 + Math.sin(i / 20 * Math.PI) * 2.4, z]);
    }
    arc.slice(1).forEach((point, i) => b.beam(arc[i], point, 0.065));
    b.beam([-8.3, 7.6, z], [17.6, 7.6, z], 0.055);
    for (const x of [-5, 0, 5, 10, 15]) b.beam([x, 7.6, z], [x, 7.65 + Math.sin((x + 9) / 27 * Math.PI) * 2.4, z], 0.025);
  }
  // Opaque canopy strips with seams rather than a single featureless box.
  for (let i = 0; i < 24; i++) {
    const t = (i + 0.5) / 24, x = -9 + t * 27, y = 7.65 + Math.sin(t * Math.PI) * 2.4;
    const slope = Math.atan(Math.cos(t * Math.PI) * 2.4 * Math.PI / 27);
    b.box([1.15 / Math.cos(slope), 0.055, 169], [x, y, 0], [0, 0, slope]);
  }
  for (const x of [4, 8, 15]) {
    b.box([0.04, 0.14, 160], [x, 7.35, 0]);
    for (let z = -78; z < 80; z += 4) b.box([0.25, 0.045, 2.6], [x, 7.18, z]);
  }
  railing(b, [17.8, floor, -82], [17.8, floor, 82], 60);
  railing(b, [-8.6, floor, -82], [-8.6, floor, 82], 60);
  for (const x of [12.4, 16.7]) railing(b, [x, floor, 0], [x, floor, 17], 8);
  for (let z = -65; z < 80; z += 30) {
    b.roundedPanel(2.8, 0.5, 0.12, [7.5, 1.8, z], 0.12, [Math.PI / 2, 0, 0]);
    b.roundedPanel(2.8, 0.55, 0.08, [7.5, 2.12, z + 0.25], 0.08, [-0.15, 0, 0]);
    for (const dx of [-1, 1]) b.box([0.12, 0.45, 0.5], [7.5 + dx, 1.48, z]);
    b.cylinder(0.23, 0.9, [9.3, 1.7, z]);
  }
  // Public concourse and two independent flights: the camera uses the central stairs.
  b.box([8, 0.3, 30], [14.5, -5.7, -8]);
  b.box([8, 0.18, 22], [14.5, -1.15, -11]);
  for (const x of [10.6, 18.4]) for (const z of [-22, -12, -2, 8]) b.box([0.28, 4.7, 0.28], [x, -3.4, z]);
  for (let z = -21; z < 8; z += 1.2) b.box([7.6, 0.008, 0.018], [14.5, -5.54, z]);
  for (let x = 10.8; x < 18.2; x += 1.2) b.box([0.016, 0.008, 29], [x, -5.53, -8]);
  for (let z = -21; z < 8; z += 3) b.box([5.5, 0.04, 0.14], [14.5, -1.3, z]);
  for (const x of [10.55, 18.45]) {
    b.box([0.12, 1.25, 22], [x, -4.9, -11]);
    b.box([0.12, 0.5, 22], [x, -1.5, -11]);
    for (let z = -22; z <= 0; z += 1.2) b.box([0.13, 2.8, 0.04], [x, -3.2, z]);
    b.box([0.14, 0.05, 22], [x, -3.8, -11]);
    b.box([0.14, 0.05, 22], [x, -2.5, -11]);
  }
  stairs(b, 14, -42, -18, -14, -5.55, 2.4);
  stairs(b, 14, 0, 16.5, -5.55, floor, 2.4);
  // Adjacent escalator: balustrades, tread plates, motor landings, continuous handrails.
  stairs(b, 17.1, -42, -18, -14, -5.55, 1.05);
  b.box([1.2, 0.1, 2.4], [17.1, -13.97, -43]);
  b.box([1.2, 0.1, 2.4], [17.1, -5.5, -17]);
  for (const x of [16.5, 17.7]) {
    b.beam([x, -13.1, -42], [x, -4.65, -18], 0.055);
    b.beam([x, -13.8, -42], [x, -5.35, -18], 0.08);
  }
  // Ticket gates: the walking lane at x=14 stays physically open.
  for (const x of [11.5, 12.7, 15.3, 16.5, 17.7]) {
    b.roundedPanel(0.38, 1.05, 1.55, [x, -5.02, -8.5], 0.12);
    b.box([0.2, 0.04, 0.25], [x, -4.44, -8.8]);
    b.box([0.04, 0.5, 0.8], [x + 0.22, -4.95, -8.5]);
  }
  // Security screening is beside, not across, the camera's walking clearance.
  b.roundedPanel(1.5, 1.4, 2.2, [11.7, -4.85, -14], 0.08);
  b.box([2.6, 0.12, 1.6], [11.7, -4.6, -14]);
  for (const x of [13.05, 14.95]) b.box([0.1, 2.5, 0.25], [x, -4.3, -13]);
  b.box([2, 0.12, 0.25], [14, -3.07, -13]);
  // Entrance canopy and a lintel sign, mounted clear of the descending camera.
  for (const x of [11, 19]) b.box([0.24, 4.4, 0.24], [x, -11.8, -44]);
  b.box([8.4, 0.15, 4.4], [15, -9.5, -44]);
  b.box([7.8, 0.9, 0.18], [15, -10.2, -46]);
  const detailed = b.finish(), distant = distantStation();
  const root = new Group(); root.name = detailed.name; root.add(detailed, distant);
  const name = STATIONS[index].name.toUpperCase();
  const nameTexture = signTexture([{ text: "DELHI METRO", size: 30 }, { text: name, size: 55 }], 1024, 240);
  root.add(signPlane(nameTexture, 7.6, 0.85, [15, -10.2, -46.11]));
  root.add(signPlane(signTexture([{ text: "PLATFORM 1  /  INDRAPRASTHA  ↑", size: 39 }, { text: "EXIT  ←   /   TICKET GATES", size: 28 }], 1024, 200), 4.3, 0.84, [14, -2.2, -11]));
  for (const z of [-56, -20, 48, 76]) {
    root.add(signPlane(nameTexture, 3.7, 0.86, [8.8, 4.8, z]));
    root.add(signPlane(signTexture([{ text: "1", size: 100 }], 160, 180), 0.65, 0.75, [4.1, 5, z]));
  }
  const display = new BlueprintBuilder("passenger-information-display", "#f5f5f5");
  display.roundedPanel(5.6, 2.1, 0.27, [5.6, 4.8, 29], 0.12);
  for (const x of [3.8, 7.4]) {
    display.box([0.055, 3.1, 0.065], [x, 7.35, 29]);
    display.box([0.4, 0.12, 0.3], [x, 8.85, 29]);
  }
  display.box([5.2, 0.035, 0.08], [5.6, 3.86, 28.84]);
  root.add(display.finish());
  const { event } = content;
  const boardTexture = signTexture([
    { text: event.name.toUpperCase(), size: 52 },
    { text: event.date.toUpperCase(), size: 83, weight: "bold" },
    { text: `VENUE: ${event.venue}`, size: 42 },
  ], 1536, 560, true, noticeBoardLogo);
  const board = signPlane(boardTexture, 5.35, 1.9, [5.6, 4.8, 28.805]);
  board.name = "conference-announcement:physical-dot-matrix";
  root.add(board);
  const indicator = new Mesh(new PlaneGeometry(0.08, 0.035), new MeshBasicMaterial({ color: "#ffffff" }));
  indicator.position.set(8.12, 3.89, 28.84); indicator.rotation.y = Math.PI; root.add(indicator);
  const pose = railPose(STATIONS[index].distance);
  root.position.copy(pose.position); root.rotation.y = pose.yaw;
  const anchors: Record<string, Triple> = { entrance: [14, -12.3, -48], gates: [14, -3.85, -8], boarding: [5.4, 2.95, 2.65], announcement: [5.6, 4.8, 29] };
  for (const [name, position] of Object.entries(anchors)) { const anchor = new Group(); anchor.name = `camera-anchor:${name}`; anchor.position.set(...position); root.add(anchor); }
  return { root, board, updateDetail(eye: Triple) {
    const dx = eye[0] - root.position.x, dz = eye[2] - root.position.z;
    const x = dx * Math.cos(root.rotation.y) - dz * Math.sin(root.rotation.y);
    const z = dx * Math.sin(root.rotation.y) + dz * Math.cos(root.rotation.y);
    const distance = Math.hypot(Math.max(0, Math.abs(x - 4.5) - 14), eye[1] - root.position.y - 3, Math.max(0, Math.abs(z) - 84));
    detailed.visible = distance < 150;
    distant.visible = !detailed.visible;
  }, update(activation: number) {
    if (index !== 1) return;
    const material = board.material as MeshBasicMaterial;
    material.color.setScalar(0.12 + 0.88 * activation);
  } };
}
