export const MISSION_POINTS = [
  { x: 65, y: 38 }, { x: 255, y: 38 }, { x: 445, y: 38 },
  { x: 445, y: 123 }, { x: 255, y: 123 }, { x: 65, y: 123 },
  { x: 65, y: 208 }, { x: 255, y: 208 }, { x: 445, y: 208 },
] as const;

export const MISSION_DISTANCES = MISSION_POINTS.map((_, index) => {
  let distance = 0;
  for (let i = 1; i <= index; i++) {
    distance += Math.hypot(MISSION_POINTS[i].x - MISSION_POINTS[i - 1].x, MISSION_POINTS[i].y - MISSION_POINTS[i - 1].y);
  }
  return distance;
});

export const MISSION_PATH = MISSION_POINTS.map(({ x, y }, index) => `${index ? "L" : "M"}${x} ${y}`).join(" ");

// Distance along the route preserves its corners, including when travelling backwards.
export function pointOnMissionRoute(distance: number) {
  const bounded = Math.max(0, Math.min(MISSION_DISTANCES.at(-1)!, Number.isFinite(distance) ? distance : 0));
  const index = Math.max(1, MISSION_DISTANCES.findIndex(end => end >= bounded));
  const start = MISSION_POINTS[index - 1];
  const end = MISSION_POINTS[index];
  const progress = (bounded - MISSION_DISTANCES[index - 1]) / (MISSION_DISTANCES[index] - MISSION_DISTANCES[index - 1]);
  return { x: start.x + (end.x - start.x) * progress, y: start.y + (end.y - start.y) * progress };
}
