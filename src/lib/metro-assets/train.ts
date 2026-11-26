import { Group, Shape, ExtrudeGeometry } from "three";
import { BlueprintBuilder, signPlane, signTexture } from "./blueprint";
import { COACH_COUNT, COACH_PITCH, railPose, type Vec3 } from "../metro-cinematic";

export const DOOR_CENTERS = [-8, -2.65, 2.65, 8];
export const DOOR_HALF_WIDTH = 0.72;

function shell(lead: boolean) {
  const b = new BlueprintBuilder(lead ? "driving-motor-car" : "trailer-car", "#e3e7eb");
  const interior = new BlueprintBuilder("coach-interior:close", "#cbd2d9");
  const simplified = new BlueprintBuilder("coach-interior:distant", "#8d99a4");
  // Full-size open shell: doors and windows are apertures, not painted rectangles.
  b.box([3.08, 0.13, 21.7], [0, 1.19, 0]);
  b.box([2.65, 0.32, 20.9], [0, 0.8, 0]);
  for (const x of [-1.54, 1.54]) {
    b.box([0.11, 0.25, 21.65], [x, 3.78, 0]);
    const boundaries = [-10.85, ...DOOR_CENTERS.flatMap(z => [z - 0.79, z + 0.79]), 10.85];
    for (let i = 0; i < boundaries.length - 1; i += 2) {
      const a = boundaries[i], c = boundaries[i + 1], length = c - a;
      if (length <= 0) continue;
      b.box([0.12, 0.62, length], [x, 1.58, (a + c) / 2]);
      for (const z of [a + 0.1, c - 0.1]) b.roundedPanel(0.13, 1.6, 0.13, [x, 2.72, z], 0.04);
      b.box([0.13, 0.09, length], [x, 1.95, (a + c) / 2]);
      b.box([0.13, 0.09, length], [x, 3.48, (a + c) / 2]);
      // Interior longitudinal seating has curved backs and separate cushions.
      const count = Math.max(1, Math.floor(length / 0.55));
      for (let j = 0; j < count; j++) {
        const z = a + 0.25 + (j + 0.5) * Math.max(0.1, length - 0.5) / count;
        interior.roundedPanel(0.47, 0.43, 0.07, [x * 0.79, 1.83, z], 0.09, [0, 0, x > 0 ? -0.2 : 0.2]);
        interior.roundedPanel(0.47, 0.52, 0.075, [x * 0.66, 1.58, z], 0.09, [Math.PI / 2, 0, Math.PI / 2]);
      }
      interior.beam([x * 0.74, 2.18, a + 0.13], [x * 0.74, 1.4, a + 0.13]);
      interior.beam([x * 0.74, 2.18, c - 0.13], [x * 0.74, 1.4, c - 0.13]);
      simplified.box([0.46, 0.12, Math.max(0.1, length - 0.5)], [x * 0.66, 1.58, (a + c) / 2]);
      simplified.box([0.08, 0.43, Math.max(0.1, length - 0.5)], [x * 0.79, 1.83, (a + c) / 2]);
    }
    DOOR_CENTERS.forEach(z => {
      b.box([0.18, 0.16, 1.68], [x, 3.55, z]);
      b.box([0.18, 0.055, 1.7], [x, 1.29, z]);
      for (const end of [-0.82, 0.82]) b.box([0.2, 2.32, 0.09], [x, 2.4, z + end]);
    });
    interior.beam([x * 0.53, 3.42, -10.4], [x * 0.53, 3.42, 10.4], 0.032);
  }
  // Barrel roof cross-section, extruded with a rounded shell profile.
  const profile = new Shape();
  profile.moveTo(-1.6, 3.75);
  for (let i = 0; i <= 16; i++) { const t = Math.PI - Math.PI * i / 16; profile.lineTo(Math.cos(t) * 1.6, 3.75 + Math.sin(t) * 0.57); }
  profile.lineTo(1.54, 3.75);
  for (let i = 0; i <= 16; i++) { const t = Math.PI * i / 16; profile.lineTo(Math.cos(t) * 1.54, 3.75 + Math.sin(t) * 0.49); }
  profile.closePath();
  const roof = new ExtrudeGeometry(profile, { depth: 21.7, bevelEnabled: false, curveSegments: 8 }); roof.translate(0, 0, -10.85);
  b.geometry(roof);
  for (const z of [-7.5, -2.5, 2.5, 7.5]) {
    b.roundedPanel(1.8, 0.85, 0.25, [0, 4.28, z], 0.12, [Math.PI / 2, 0, 0]);
    for (let v = -0.65; v <= 0.65; v += 0.13) b.box([0.025, 0.035, 0.62], [v, 4.43, z]);
  }
  for (const x of [-0.65, 0.65]) {
    interior.box([0.12, 0.055, 20.1], [x, 3.72, 0]);
    for (let z = -9.5; z < 10; z += 0.7) {
      interior.beam([x, 3.4, z], [x, 3.08, z], 0.016);
      for (const [a, c] of [[[-0.09, 0], [0.09, 0]], [[0.09, 0], [0.06, -0.14]], [[0.06, -0.14], [-0.06, -0.14]], [[-0.06, -0.14], [-0.09, 0]]] as number[][][]) {
        interior.beam([x + a[0], 3.08 + a[1], z], [x + c[0], 3.08 + c[1], z], 0.011);
      }
    }
  }
  for (const z of DOOR_CENTERS) {
    interior.cylinder(0.025, 2.15, [0.55, 2.32, z + 1.05]);
    interior.box([0.8, 0.22, 0.06], [0, 3.52, z + 0.95]);
    for (const x of [-0.7, 0, 0.7]) interior.box([0.015, 0.008, 1.25], [x, 1.265, z]);
  }
  for (const z of [-9, 9]) {
    b.box([1.75, 0.35, 1.2], [0, 0.55, z]);
    b.box([2.2, 0.16, 2.8], [0, 0.68, z]);
    for (const x of [-1.1, 1.1]) {
      b.box([0.12, 0.35, 2.3], [x, 0.39, z]);
      for (const zz of [-0.85, 0.85]) b.cylinder(0.15, 0.3, [x, 0.6, z + zz], [0, 0, 0], 8);
    }
  }
  for (const z of [-5.2, 0, 5.2]) b.box([1.7, 0.4, 1.5], [0, 0.53, z]);
  // End walls retain a real gangway opening. Leading cab has an angled windshield.
  for (const z of [-10.93, 10.93]) {
    b.box([0.93, 2.4, 0.12], [-1.05, 2.48, z]); b.box([0.93, 2.4, 0.12], [1.05, 2.48, z]);
    b.box([1.1, 0.35, 0.12], [0, 3.63, z]);
    b.box([1.05, 0.12, 0.65], [0, 1.21, z]);
    for (let offset = 0; offset < 5; offset++) {
      b.box([0.045, 2.3, 0.055], [-0.57, 2.44, z + Math.sign(z) * offset * 0.085]);
      b.box([0.045, 2.3, 0.055], [0.57, 2.44, z + Math.sign(z) * offset * 0.085]);
    }
  }
  if (lead) {
    b.roundedPanel(2.9, 1.15, 0.35, [0, 1.6, 11], 0.28, [0.12, 0, 0]);
    b.beam([-1.3, 2.15, 11.15], [-1.1, 3.67, 10.7], 0.07);
    b.beam([1.3, 2.15, 11.15], [1.1, 3.67, 10.7], 0.07);
    b.beam([-1.1, 3.67, 10.7], [1.1, 3.67, 10.7], 0.07);
    b.beam([-1.3, 2.15, 11.15], [1.3, 2.15, 11.15], 0.07);
    b.box([0.04, 1.3, 0.07], [0, 2.85, 11]);
    for (const x of [-0.98, 0.98]) b.roundedPanel(0.4, 0.23, 0.05, [x, 1.85, 11.24], 0.08);
    b.box([0.5, 0.2, 0.2], [0, 0.7, 11.4]);
    b.box([2.6, 0.3, 0.5], [0, 2.2, 9.8]);
  }
  const root = b.finish();
  root.add(interior.finish(), simplified.finish());
  return root;
}

function doors(side: number, leaf: number) {
  const b = new BlueprintBuilder(`doors:${side}:${leaf}`, "#f1f3f5");
  for (const z of DOOR_CENTERS) {
    const zz = z + leaf * 0.365;
    b.roundedPanel(0.71, 0.6, 0.07, [side * 1.58, 1.59, zz], 0.06, [0, Math.PI / 2, 0]);
    b.roundedPanel(0.71, 0.32, 0.07, [side * 1.58, 3.36, zz], 0.06, [0, Math.PI / 2, 0]);
    for (const edge of [-0.335, 0.335]) b.box([0.065, 1.47, 0.045], [side * 1.58, 2.56, zz + edge]);
    b.box([0.075, 0.025, 0.6], [side * 1.6, 1.98, zz]);
  }
  return b.finish();
}

function wheels() {
  const b = new BlueprintBuilder("wheelset", "#7f8a94");
  b.cylinder(0.07, 2.6, [0, 0, 0], [0, 0, Math.PI / 2], 8);
  for (const x of [-1.12, 1.12]) {
    b.cylinder(0.42, 0.15, [x, 0, 0], [0, 0, Math.PI / 2], 16);
    b.cylinder(0.46, 0.035, [x - Math.sign(x) * 0.08, 0, 0], [0, 0, Math.PI / 2], 16);
    b.beam([x + 0.09, -0.3, 0], [x + 0.09, 0.3, 0], 0.014);
  }
  return b.finish();
}

export function createMetroTrain() {
  const root = new Group(); root.name = "Delhi-Metro:6-coach-blue-line";
  const body = shell(false), cab = shell(true), leafA = doors(1, -1), leafB = doors(1, 1), leftA = doors(-1, -1), leftB = doors(-1, 1), wheel = wheels();
  const routeTexture = signTexture([{ text: "DELHI METRO  /  BLUE LINE", size: 28 }, { text: "INDRAPRASTHA  →", size: 42 }], 768, 160);
  const mapTexture = signTexture([{ text: "BLUE LINE  /  EASTBOUND", size: 26 }, { text: "MANDI HOUSE  —  SUPREME COURT  —  INDRAPRASTHA  —  YAMUNA BANK", size: 30 }], 1536, 160);
  const fleetTexture = signTexture([{ text: "DELHI METRO", size: 42 }, { text: "BLUE LINE  /  06 CARS", size: 23 }], 512, 160);
  const hv = new BlueprintBuilder("roof-pantograph:25kV-AC", "#b7c1ca");
  for (const x of [-0.45, 0.45]) {
    hv.cylinder(0.08, 0.2, [x, 4.45, -4.5]);
    hv.beam([x, 4.56, -4.8], [x, 4.85, -3.9], 0.025);
    hv.beam([x, 4.85, -3.9], [x, 4.96, -4.5], 0.025);
  }
  hv.beam([-0.7, 4.96, -4.5], [0.7, 4.96, -4.5], 0.025);
  const pantograph = hv.finish();
  const coaches = Array.from({ length: COACH_COUNT }, (_, i) => {
    const group = new Group(); group.name = `coach-${String(i + 1).padStart(2, "0")}`;
    const shell = (i === 0 || i === COACH_COUNT - 1 ? cab : body).clone(true);
    if (i === COACH_COUNT - 1) shell.rotation.y = Math.PI;
    group.add(shell, leftA.clone(true), leftB.clone(true));
    if (i === 1 || i === 4) group.add(pantograph.clone(true));
    const a = leafA.clone(true), b = leafB.clone(true); group.add(a, b);
    const closeInterior = shell.getObjectByName("coach-interior:close")!;
    const distantInterior = shell.getObjectByName("coach-interior:distant")!;
    const wheelGroups = [-9.85, -8.15, 8.15, 9.85].map(z => {
      const object = wheel.clone(true); object.position.set(0, 0.42, z); group.add(object); return object;
    });
    for (const z of [-7.1, 3.55]) closeInterior.add(signPlane(routeTexture, 1.25, 0.26, [0, 3.48, z]));
    for (const side of [-1, 1]) {
      closeInterior.add(signPlane(mapTexture, 4.2, 0.43, [side * 1.48, 3.33, 0], [0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]));
      group.add(signPlane(fleetTexture, 1.3, 0.4, [side * 1.614, 1.58, 0], [0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0]));
    }
    const anchor = new Group(); anchor.name = "boarding-door-anchor"; anchor.position.set(1.6, 1.25, 2.65); group.add(anchor);
    root.add(group);
    return { group, a, b, wheelGroups, closeInterior, distantInterior };
  });
  return { root, coaches, update(distance: number, opening: number, wheelAngle: number) {
    coaches.forEach((coach, index) => {
      const pose = railPose(distance - index * COACH_PITCH);
      coach.group.position.copy(pose.position); coach.group.rotation.y = pose.yaw;
      coach.a.position.z = -opening * 0.77; coach.b.position.z = opening * 0.77;
      coach.wheelGroups.forEach(w => { w.rotation.x = wheelAngle; });
    });
  }, updateDetail(eye: Vec3) {
    coaches.forEach(coach => {
      const dx = eye[0] - coach.group.position.x, dz = eye[2] - coach.group.position.z;
      const yaw = coach.group.rotation.y;
      const x = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const z = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      const distance = Math.hypot(x, eye[1] - coach.group.position.y - 2.5, Math.max(0, Math.abs(z) - 11));
      coach.closeInterior.visible = distance < 18;
      coach.distantInterior.visible = distance >= 18;
      coach.wheelGroups.forEach(wheel => { wheel.visible = distance < 180; });
    });
  } };
}

export type MetroTrain = ReturnType<typeof createMetroTrain>;
export type TrainAnchor = Vec3;
