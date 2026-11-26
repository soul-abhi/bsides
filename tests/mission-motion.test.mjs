import assert from "node:assert/strict";
import test from "node:test";
import { MISSION_POINTS, MISSION_DISTANCES, MISSION_PATH, pointOnMissionRoute } from "../src/lib/mission-motion.ts";

test("all nine mission nodes are reached at their exact route distance", () => {
  assert.equal(MISSION_POINTS.length, 9);
  assert.equal(MISSION_DISTANCES.at(-1), 1310);
  MISSION_POINTS.forEach((point, index) => assert.deepEqual(pointOnMissionRoute(MISSION_DISTANCES[index]), point));
  assert.equal(MISSION_PATH.split(" L").length, 9);
});

test("packets follow each horizontal or vertical segment, not a shortcut across the map", () => {
  for (let i = 1; i < MISSION_POINTS.length; i++) {
    const start = MISSION_POINTS[i - 1];
    const end = MISSION_POINTS[i];
    const middle = pointOnMissionRoute((MISSION_DISTANCES[i - 1] + MISSION_DISTANCES[i]) / 2);
    assert.deepEqual(middle, { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 });
  }
});

test("reverse travel uses the same topology and remains inside the range", () => {
  const forward = Array.from({ length: 132 }, (_, index) => pointOnMissionRoute(index * 10));
  const reverse = Array.from({ length: 132 }, (_, index) => pointOnMissionRoute(1310 - index * 10));
  assert.deepEqual(reverse, forward.toReversed());
  assert.ok(forward.every(({ x, y }) => x >= 65 && x <= 445 && y >= 38 && y <= 208));
});

test("invalid distances clamp to a safe endpoint", () => {
  for (const value of [-100, NaN, Infinity, -Infinity]) assert.deepEqual(pointOnMissionRoute(value), MISSION_POINTS[0]);
  assert.deepEqual(pointOnMissionRoute(10000), MISSION_POINTS.at(-1));
});
