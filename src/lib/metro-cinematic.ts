import { CatmullRomCurve3, Matrix4, Quaternion, Vector3 } from "three";
import corridor from "../content/metro-corridor.json" with { type: "json" };

export type Vec3 = [number, number, number];
export const METRO_CHAPTERS = [
  { at: 0, label: "Delhi", title: "Delhi, connected.", detail: "NCT / Blue Line / eastbound" },
  { at: 0.12, label: "Descent", title: "Supreme Court", detail: "From the city to the station" },
  { at: 0.27, label: "Station", title: "Through the station", detail: "Entrance → concourse → platform" },
  { at: 0.42, label: "Board", title: "Mind the gap", detail: "Boarding / coach 03" },
  { at: 0.55, label: "Journey", title: "Across the city", detail: "Supreme Court → Indraprastha" },
  { at: 0.75, label: "Arrival", title: "Indraprastha", detail: "Arrival / platform exit" },
  { at: 0.9, label: "Reveal", title: "Coming soon", detail: "BSides Delhi 2027 / date and venue TBA" },
] as const;

export const COACH_LENGTH = 22.1;
export const COACH_PITCH = 22.55;
export const COACH_COUNT = 6;
export const BOARD_COACH = 2;
export const RAIL_HEIGHT = corridor.railHeight;
export const RAIL_CURVE = new CatmullRomCurve3(corridor.track.map(([x, z]) => new Vector3(x, RAIL_HEIGHT, z)), false, "centripetal");
RAIL_CURVE.arcLengthDivisions = 8192;
export const TRACK_LENGTH = RAIL_CURVE.getLength();

function stationDistance(position: number[]) {
  let distance = Infinity, best = 0;
  for (let i = 0; i <= 8192; i++) {
    const point = RAIL_CURVE.getPointAt(i / 8192);
    const d = (point.x - position[0]) ** 2 + (point.z - position[1]) ** 2;
    if (d < distance) { distance = d; best = i / 8192 * TRACK_LENGTH; }
  }
  return best;
}

export const STATIONS = corridor.stations.map(station => ({ ...station, distance: stationDistance(station.position) }));
export const START_DISTANCE = STATIONS[0].distance + BOARD_COACH * COACH_PITCH;
export const END_DISTANCE = STATIONS[1].distance + BOARD_COACH * COACH_PITCH;

export function clamp01(n: number) { return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0; }
export function smoothRange(p: number, start: number, end: number) { const t = clamp01((p - start) / (end - start)); return t * t * (3 - 2 * t); }

export function railPose(distance: number) {
  const t = Math.max(0, Math.min(1, distance / TRACK_LENGTH));
  const position = RAIL_CURVE.getPointAt(t);
  const tangent = RAIL_CURVE.getTangentAt(t).normalize();
  return { position, yaw: Math.atan2(tangent.x, tangent.z), tangent };
}

export function railLocal(distance: number, local: Vec3): Vec3 {
  const pose = railPose(distance);
  const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw);
  return [pose.position.x + local[0] * c + local[2] * s, pose.position.y + local[1], pose.position.z - local[0] * s + local[2] * c];
}

type Key = { at: number; eye: Vec3; target: Vec3; fov?: number };
const station = (i: number, p: Vec3) => railLocal(STATIONS[i].distance, p);
const walking: Key[] = [
  { at: 0.27, eye: station(0, [14, -12.3, -48]), target: station(0, [14, -10.9, -36]) },
  { at: 0.29, eye: station(0, [14, -12.3, -43]), target: station(0, [14, -5.5, -18]) },
  { at: 0.325, eye: station(0, [14, -3.85, -18]), target: station(0, [14, -3.85, -5]) },
  { at: 0.345, eye: station(0, [14, -3.85, -7]), target: station(0, [14, -3.85, 1]) },
  { at: 0.36, eye: station(0, [14, -3.85, -1]), target: station(0, [14, 2.95, 16]) },
  { at: 0.39, eye: station(0, [14, 2.95, 17]), target: station(0, [6, 2.95, 17]) },
  { at: 0.405, eye: station(0, [6, 2.95, 17]), target: station(0, [5, 2.95, 0]) },
  { at: 0.42, eye: station(0, [5.4, 2.95, 2.65]), target: station(0, [0, 2.8, 2.65]) },
  { at: 0.465, eye: station(0, [4.4, 2.95, 2.65]), target: station(0, [0, 2.8, 2.65]) },
  { at: 0.49, eye: station(0, [0.1, 2.95, 2.65]), target: station(0, [-0.3, 2.8, 8]) },
  { at: 0.55, eye: station(0, [0.1, 2.95, 2.65]), target: station(0, [-0.3, 2.8, 8]) },
];

function compilePath(keys: Key[]) {
  const up = new Vector3(0, 1, 0);
  const rotations = keys.map(key => new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(new Vector3(...key.eye), new Vector3(...key.target), up)));
  return keys.slice(0, -1).map((a, i) => {
    const b = keys[i + 1];
    const positions = [keys[Math.max(0, i - 1)].eye, a.eye, b.eye, keys[Math.min(keys.length - 1, i + 2)].eye].map(v => new Vector3(...v));
    return { a, b, from: rotations[i], to: rotations[i + 1], hold: positions[1].distanceToSquared(positions[2]) < 1e-12,
      curve: new CatmullRomCurve3(positions, false, "centripetal") };
  });
}

/** Precompiled splines keep the pure sampler free of per-frame path rebuilding. */
function cameraPath(path: ReturnType<typeof compilePath>, p: number) {
  const segment = path.find(segment => p <= segment.b.at) ?? path[path.length - 1];
  const { a, b, curve, hold, from, to } = segment;
  const t = smoothRange(p, a.at, b.at);
  const eye = hold ? curve.points[1] : curve.getPoint((1 + t) / 3);
  const quaternion = from.clone().slerp(to, t);
  return { eye: eye.toArray() as Vec3, quaternion: quaternion.toArray() as [number, number, number, number], fov: (a.fov ?? 65) + ((b.fov ?? 65) - (a.fov ?? 65)) * t };
}

function cameraLook(eye: Vec3, target: Vec3, fov: number) {
  return { eye, quaternion: new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(new Vector3(...eye), new Vector3(...target), new Vector3(0, 1, 0))).toArray() as [number, number, number, number], fov };
}

const aerial: Key[] = [
  { at: 0, eye: [-8500, 70000, 14000], target: [-8500, 0, -1000], fov: 47 },
  { at: 0.12, eye: [2700, 11000, 5300], target: station(0, [0, 0, 0]), fov: 48 },
  { at: 0.2, eye: station(0, [140, 240, -220]), target: station(0, [0, 2, 0]), fov: 55 },
  { at: 0.25, eye: station(0, [35, 15, -70]), target: station(0, [14, -5, -35]), fov: 62 },
  { at: 0.27, eye: walking[0].eye, target: walking[0].target, fov: 65 },
];

const aerialPath = compilePath(aerial), walkingPath = compilePath(walking);
const travelPath = compilePath([
  { at: 0.55, eye: [0.1, 2.95, 2.65], target: [-0.3, 2.8, 8] },
  { at: 0.574, eye: [-0.55, 2.8, 4.95], target: [-6, 2.8, 4.95] },
  { at: 0.59, eye: [-3, 2.8, 4.95], target: [0, 2.5, 1] },
  { at: 0.63, eye: [-29, 12, -42], target: [0, 2, -8], fov: 62 },
  { at: 0.69, eye: [-45, 21, -68], target: [0, 1, -15], fov: 60 },
  { at: 0.735, eye: [-25, 9, -24], target: [0, 2, 0], fov: 62 },
  { at: 0.765, eye: [-3, 2.8, 4.95], target: [0, 2.5, 1] },
  { at: 0.779, eye: [-0.55, 2.8, 4.95], target: [-6, 2.8, 4.95] },
  { at: 0.79, eye: [0.1, 2.95, 2.65], target: [5, 2.8, 2.65] },
  { at: 0.852, eye: [0.1, 2.95, 2.65], target: [5, 2.8, 2.65] },
]);
const arrivalPath = compilePath([
  { at: 0.852, eye: station(1, [0.1, 2.95, 2.65]), target: station(1, [5, 2.8, 2.65]) },
  { at: 0.875, eye: station(1, [5, 2.95, 2.65]), target: station(1, [5, 3, 12]) },
  { at: 0.9, eye: station(1, [5.6, 2.95, 12]), target: station(1, [5.6, 4.3, 29]) },
  { at: 0.965, eye: station(1, [5.6, 3.6, 23]), target: station(1, [5.6, 4.8, 29]), fov: 49 },
  { at: 1, eye: station(1, [5.6, 3.6, 23]), target: station(1, [5.6, 4.8, 29]), fov: 49 },
]);

export function sampleMetroCinematic(value: number, aspect = 16 / 9) {
  const p = clamp01(value);
  const travel = smoothRange(p, 0.55, 0.825);
  const trainDistance = START_DISTANCE + (END_DISTANCE - START_DISTANCE) * travel;
  const boardDistance = trainDistance - BOARD_COACH * COACH_PITCH;
  const door = smoothRange(p, 0.425, 0.453) * (1 - smoothRange(p, 0.503, 0.535)) + smoothRange(p, 0.83, 0.852);
  let camera;
  if (p <= 0.27) {
    camera = cameraPath(aerialPath, p);
    if (p < 0.2) {
      const framing = 1 + (Math.max(1, Math.min(2.2, 1.3 / Math.max(0.3, aspect))) - 1) * (1 - smoothRange(p, 0.12, 0.2));
      const backward = new Vector3(0, 0, 1).applyQuaternion(new Quaternion(...camera.quaternion));
      camera.eye = new Vector3(...camera.eye).addScaledVector(backward, (framing - 1) * Math.max(0, camera.eye[1])).toArray() as Vec3;
    }
  } else if (p <= 0.55) camera = cameraPath(walkingPath, p);
  else if (p <= 0.852) {
    camera = cameraPath(travelPath, p);
    camera.eye = railLocal(boardDistance, camera.eye);
    const yaw = railPose(boardDistance).yaw;
    camera.quaternion = new Quaternion(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)).multiply(new Quaternion(...camera.quaternion)).toArray();
  } else camera = cameraPath(arrivalPath, p);
  // Street perspective stays native on portrait screens; final board uses horizontal fit.
  if (p > 0.9 && aspect < 1) {
    const fit = Math.min(110, 2 * Math.atan(Math.tan(55 * Math.PI / 360) / Math.max(0.3, aspect)) * 180 / Math.PI);
    camera.fov += (fit - camera.fov) * smoothRange(p, 0.9, 0.965);
  }
  return { progress: p, ...camera, trainDistance, boardDistance, travel, door: Math.min(1, door),
    wheelAngle: -(trainDistance - START_DISTANCE) / 0.42,
    boardActivation: smoothRange(p, 0.9, 0.95),
    chapter: METRO_CHAPTERS.reduce((result, chapter, index) => p + 0.0001 >= chapter.at ? index : result, 0),
    environmentDetail: 1 - smoothRange(p, 0, 0.2),
    interior: p >= 0.485 && p <= 0.59 || p >= 0.765 && p <= 0.865 };
}

export { cameraLook };
