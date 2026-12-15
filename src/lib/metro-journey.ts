type Point3 = [number, number, number];

export const JOURNEY_STAGES = [
  { id: "city", label: "Delhi", title: "One city. Many connections.", description: "A meeting point for Delhi’s security community.", progress: 0 },
  { id: "entrance", label: "Entrance", title: "Below the city.", description: "Follow an illustrative metro entrance beneath the streets.", progress: 0.18 },
  { id: "station", label: "Station", title: "Find your connection.", description: "Research, ideas and people take the same platform.", progress: 0.36 },
  { id: "train", label: "Train", title: "Move together.", description: "A shared journey towards the next gathering.", progress: 0.56 },
  { id: "platform", label: "Platform", title: "The next stop.", description: "The train arrives before its doors open.", progress: 0.78 },
  { id: "gathering", label: "BSides", title: "See you in Delhi.", description: "The journey ends with the BSides Delhi conference announcement.", progress: 0.94 },
] as const;

export type MetroSample = {
  camera: Point3;
  target: Point3;
  stage: number;
  trainProgress: number;
  doorsOpen: number;
  entranceOpen: number;
  cityOpacity: number;
  boardOpacity: number;
};

const CAMERA_STOPS: { progress: number; camera: Point3; target: Point3 }[] = [
  { progress: 0, camera: [24, 30, 35], target: [0, 0, 0] },
  { progress: 0.18, camera: [6, 8, 14], target: [0, 0, 0] },
  { progress: 0.36, camera: [0, -3, 7], target: [0, -6, 0] },
  { progress: 0.56, camera: [0, -6, 0], target: [0, -6, -6] },
  { progress: 0.78, camera: [4, -5, 8], target: [0, -6, 0] },
  { progress: 0.94, camera: [0, -5, 13], target: [0, -6.5, 5] },
  { progress: 1, camera: [0, -5, 13], target: [0, -6.5, 5] },
];

function transition(value: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// A pure sampler keeps forward/reverse scrolling identical and holds the final announcement still.
export function sampleMetroJourney(progress: number): MetroSample {
  const value = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const endIndex = CAMERA_STOPS.findIndex((stop, index) => index > 0 && value <= stop.progress);
  const start = CAMERA_STOPS[endIndex - 1];
  const end = CAMERA_STOPS[endIndex];
  const amount = transition(value, start.progress, end.progress);
  const interpolate = (from: Point3, to: Point3): Point3 => [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ];

  return {
    camera: interpolate(start.camera, end.camera),
    target: interpolate(start.target, end.target),
    stage: JOURNEY_STAGES.reduce((current, stop, index) => value >= stop.progress ? index : current, 0),
    trainProgress: transition(value, 0.36, 0.76),
    doorsOpen: transition(value, 0.78, 0.88),
    entranceOpen: transition(value, 0.12, 0.3),
    cityOpacity: 1 - transition(value, 0.22, 0.4),
    boardOpacity: transition(value, 0.84, 0.94),
  };
}
