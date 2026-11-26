import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { Quaternion, Vector3 } from "three";
import { sampleMetroCinematic, railPose, railLocal, STATIONS, START_DISTANCE, END_DISTANCE, COACH_PITCH, COACH_COUNT, BOARD_COACH } from "../src/lib/metro-cinematic.ts";

const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
function localEye(frame) {
  const pose = railPose(frame.boardDistance);
  return new Vector3(...frame.eye).sub(pose.position).applyAxisAngle(new Vector3(0, 1, 0), -pose.yaw);
}

test("Metro state is bounded, deterministic and independent of scroll direction", () => {
  assert.equal(sampleMetroCinematic(NaN).progress, 0);
  assert.equal(sampleMetroCinematic(-2).progress, 0);
  assert.equal(sampleMetroCinematic(4).progress, 1);
  for (let i = 0; i <= 1000; i++) {
    const p = i / 1000, a = sampleMetroCinematic(p), b = sampleMetroCinematic(1 - (1 - p));
    assert.ok(a.eye.every(Number.isFinite));
    assert.ok(a.eye[1] > 0);
    assert.ok(a.door >= 0 && a.door <= 1);
    assert.ok(distance(a.eye, b.eye) < 1e-6);
    assert.ok(Math.abs(Math.hypot(...a.quaternion) - 1) < 1e-9);
  }
});

test("real corridor stations and six independently sampled coaches retain metric spacing", () => {
  assert.deepEqual(STATIONS.map(station => station.name), ["Supreme Court", "Indraprastha"]);
  assert.ok(END_DISTANCE - START_DISTANCE > 750 && END_DISTANCE - START_DISTANCE < 850);
  for (const p of [.55, .6, .65, .7, .75, .825]) {
    const frame = sampleMetroCinematic(p);
    for (let coach = 1; coach < COACH_COUNT; coach++) {
      const a = railPose(frame.trainDistance - (coach - 1) * COACH_PITCH).position;
      const b = railPose(frame.trainDistance - coach * COACH_PITCH).position;
      assert.ok(Math.abs(a.distanceTo(b) - COACH_PITCH) < 0.15);
    }
    assert.equal(frame.wheelAngle, -(frame.trainDistance - START_DISTANCE) / .42);
    assert.ok(Math.abs(frame.boardDistance - (frame.trainDistance - BOARD_COACH * COACH_PITCH)) < 1e-6);
  }
  assert.equal(sampleMetroCinematic(.55).trainDistance, START_DISTANCE);
  assert.equal(sampleMetroCinematic(.825).trainDistance, END_DISTANCE);
});

test("all camera branch boundaries remain continuous on desktop and portrait", () => {
  for (const aspect of [16 / 9, 390 / 844]) {
    for (const p of [.12, .2, .27, .42, .55, .75, .79, .825, .852, .9, .965]) {
      const a = sampleMetroCinematic(p - 1e-7, aspect), b = sampleMetroCinematic(p + 1e-7, aspect);
      assert.ok(distance(a.eye, b.eye) < .1, `position jump at ${p}: ${distance(a.eye, b.eye)}`);
      const angle = new Quaternion(...a.quaternion).angleTo(new Quaternion(...b.quaternion));
      assert.ok(angle < .001, `rotation jump at ${p}: ${angle}`);
    }
  }
});

test("boarding and exiting cross fully open doors, exterior transition uses window apertures", () => {
  for (let i = 465; i <= 490; i++) {
    const frame = sampleMetroCinematic(i / 1000), eye = localEye(frame);
    if (eye.x < 1.85 && eye.x > 1.35) {
      assert.ok(frame.door > .99);
      assert.ok(Math.abs(eye.z - 2.65) < .6, `boarding doorway z=${eye.z}`);
    }
  }
  for (let i = 852; i <= 875; i++) {
    const frame = sampleMetroCinematic(i / 1000), eye = localEye(frame);
    if (eye.x < 1.85 && eye.x > 1.35) {
      assert.ok(frame.door > .99);
      assert.ok(Math.abs(eye.z - 2.65) < .6, `exit doorway z=${eye.z}`);
    }
  }
  for (let i = 574; i <= 779; i++) {
    const frame = sampleMetroCinematic(i / 1000), eye = localEye(frame);
    if (eye.x < -1.4 && eye.x > -1.75) {
      assert.ok(eye.y > 2.1 && eye.y < 3.4, `window height ${eye.y}`);
      assert.ok(eye.z > 3.5 && eye.z < 7, `window z ${eye.z}`);
      assert.equal(frame.door, 0);
    }
  }
});

test("final physical display has a stable reading hold and corridor source geometry", () => {
  for (const p of [.965, .97, .98, .99, 1]) assert.deepEqual(sampleMetroCinematic(p).eye, sampleMetroCinematic(1).eye);
  assert.equal(sampleMetroCinematic(1).boardActivation, 1);
  const data = JSON.parse(readFileSync(new URL("../public/media/delhi/corridor.json", import.meta.url)));
  assert.equal(data.trackWay, 43766190);
  assert.equal(data.buildings.length, 785);
  assert.ok(data.water.length >= 2);
  assert.equal(data.crs, "EPSG:32643");
  const final = sampleMetroCinematic(1);
  const board = railLocal(STATIONS[1].distance, [5.6, 4.8, 29]);
  const direction = new Vector3(0, 0, -1).applyQuaternion(new Quaternion(...final.quaternion));
  assert.ok(direction.dot(new Vector3(...board).sub(new Vector3(...final.eye)).normalize()) > .999);
});
