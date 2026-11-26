export type Point3 = [number, number, number];

export const DELHI_CHAPTERS = [
  { at: 0, label: "Territory", title: "A city, before the signal.", detail: "Delhi / National Capital Territory" },
  { at: 0.22, label: "Network", title: "Follow the connections.", detail: "Blue · Yellow · Violet · Airport Express" },
  { at: 0.46, label: "District", title: "The centre comes into focus.", detail: "Connaught Place / Rajiv Chowk" },
  { at: 0.7, label: "Architecture", title: "Every outline has an address.", detail: "Real footprints. Estimated heights." },
  { at: 1, label: "Street", title: "You are here. Delhi.", detail: "Janpath / a geographic study, not an event venue" },
] as const;

const KEYS: { at: number; eye: Point3; target: Point3; fov: number }[] = [
  { at: 0, eye: [-8500, 71000, 20000], target: [-8500, 0, -1000], fov: 48 },
  { at: 0.22, eye: [-4000, 26000, 12000], target: [-2500, 0, -1000], fov: 46 },
  { at: 0.46, eye: [1900, 4700, 3200], target: [0, 0, 0], fov: 44 },
  { at: 0.7, eye: [800, 900, 1500], target: [80, 10, 100], fov: 48 },
  { at: 0.88, eye: [120, 150, 740], target: [120, 16, 340], fov: 53 },
  { at: 1, eye: [116.52, 7, 460.23], target: [120.93, 10, 343.17], fov: 58 },
];

export function normalizedProgress(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

/** Logarithmic descent preserves detail across five orders of camera distance. */
export function sampleDelhiCamera(value: number, aspect = 16 / 9) {
  const progress = normalizedProgress(value);
  const index = Math.max(0, KEYS.findIndex((key, i) => i < KEYS.length - 1 && progress <= KEYS[i + 1].at));
  const a = KEYS[index];
  const b = KEYS[index + 1];
  const linear = (progress - a.at) / (b.at - a.at);
  const t = linear * linear * (3 - 2 * linear);
  const mix = (x: number, y: number) => x + (y - x) * t;
  const target = a.target.map((coordinate, axis) => mix(coordinate, b.target[axis])) as Point3;
  const eye = a.eye.map((coordinate, axis) => axis === 1
    ? Math.exp(mix(Math.log(coordinate), Math.log(b.eye[axis])))
    : mix(coordinate, b.eye[axis])) as Point3;
  // Widen the aerial framing on portrait devices, leaving street scale intact.
  const portrait = Math.max(1, Math.min(2.5, 1.3 / Math.max(0.3, aspect)));
  const framing = 1 + (portrait - 1) * (1 - progress) ** 2;
  eye[0] = target[0] + (eye[0] - target[0]) * framing;
  eye[1] *= framing;
  eye[2] = target[2] + (eye[2] - target[2]) * framing;
  return { progress, eye, target, fov: mix(a.fov, b.fov),
    chapter: DELHI_CHAPTERS.reduce((last, chapter, i) => progress + 0.0003 >= chapter.at ? i : last, 0) };
}
