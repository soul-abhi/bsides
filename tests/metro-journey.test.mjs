import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JOURNEY_STAGES, sampleMetroJourney } from "../src/lib/metro-journey.ts";

test("the metro journey has six ordered accessible scene stops", () => {
  assert.equal(JOURNEY_STAGES.length, 6);
  assert.equal(new Set(JOURNEY_STAGES.map(stage => stage.id)).size, 6);
  let previous = -1;
  for (const stage of JOURNEY_STAGES) {
    assert.ok(stage.label && stage.title && stage.description);
    assert.ok(stage.progress >= 0 && stage.progress <= 1);
    assert.ok(stage.progress > previous);
    previous = stage.progress;
  }
});

test("metro progress sampling is deterministic, clamped and finite", () => {
  assert.deepEqual(sampleMetroJourney(-1), sampleMetroJourney(0));
  assert.deepEqual(sampleMetroJourney(2), sampleMetroJourney(1));
  for (const value of [NaN, Infinity, -Infinity, ...Array.from({ length: 501 }, (_, index) => index / 500)]) {
    const result = sampleMetroJourney(value);
    assert.deepEqual(result, sampleMetroJourney(value));
    assert.equal(result.camera.length, 3);
    assert.equal(result.target.length, 3);
    assert.ok([...result.camera, ...result.target].every(Number.isFinite));
    for (const key of ["trainProgress", "doorsOpen", "entranceOpen", "cityOpacity", "boardOpacity"]) {
      assert.ok(Number.isFinite(result[key]) && result[key] >= 0 && result[key] <= 1, key);
    }
    assert.ok(Number.isInteger(result.stage) && result.stage >= 0 && result.stage < 6);
  }
});

test("each metro stop selects its own stage in either scroll direction", () => {
  for (const stops of [JOURNEY_STAGES, [...JOURNEY_STAGES].reverse()]) {
    for (const stop of stops) {
      assert.equal(sampleMetroJourney(stop.progress).stage, JOURNEY_STAGES.indexOf(stop));
    }
  }
  for (const value of [NaN, Infinity, -Infinity]) {
    assert.deepEqual(sampleMetroJourney(value), sampleMetroJourney(0));
  }
});

test("the camera journey has no jumps across progress boundaries", () => {
  let previous = sampleMetroJourney(0);
  for (let index = 1; index <= 2000; index++) {
    const next = sampleMetroJourney(index / 2000);
    for (const key of ["camera", "target"]) {
      const distance = Math.hypot(...next[key].map((value, axis) => value - previous[key][axis]));
      assert.ok(distance < 1, `Camera cut at ${index / 2000}: ${key} moved ${distance}`);
    }
    previous = next;
  }
});

test("the train stops before its passenger doors open and the board stays readable at the end", () => {
  assert.equal(sampleMetroJourney(0).doorsOpen, 0);
  for (let index = 0; index <= 1000; index++) {
    const sample = sampleMetroJourney(index / 1000);
    if (sample.doorsOpen > 0) assert.equal(sample.trainProgress, 1);
  }
  const end = sampleMetroJourney(1);
  assert.equal(end.doorsOpen, 1);
  assert.equal(end.boardOpacity, 1);
  assert.equal(end.stage, 5);
  assert.deepEqual(sampleMetroJourney(0.995).camera, end.camera);
});

test("the 3D enhancement has local assets, demand rendering, cleanup and motion fallbacks", () => {
  const component = readFileSync(new URL("../src/components/metro-journey.tsx", import.meta.url), "utf8");
  const scene = readFileSync(new URL("../src/lib/metro-scene.ts", import.meta.url), "utf8");
  assert.match(component, /import\("@\/lib\/metro-scene"\)/);
  assert.match(component, /prefers-reduced-motion: reduce/);
  assert.match(component, /observeMotionVisibility/);
  assert.match(component, /cancelAnimationFrame/);
  assert.match(component, /webglcontextlost/);
  assert.match(component, /revertOnUpdate: true/);
  assert.match(component, /Skip journey/);
  assert.match(component, /<time dateTime=\{content\.event\.dateISO\}>\{content\.event\.date\}<\/time>/);
  assert.doesNotMatch(scene, /https?:\/\/|setAnimationLoop|requestAnimationFrame|OrbitControls/);
  assert.match(scene, /dispose/);
});
