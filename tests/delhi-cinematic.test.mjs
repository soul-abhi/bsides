import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { test } from "node:test";
import { DELHI_CHAPTERS, normalizedProgress, sampleDelhiCamera } from "../src/lib/delhi-cinematic.ts";

test("Delhi master progress is bounded, finite and reversible", () => {
  assert.equal(normalizedProgress(NaN), 0);
  assert.equal(normalizedProgress(Infinity), 0);
  assert.equal(normalizedProgress(-1), 0);
  assert.equal(normalizedProgress(2), 1);
  const forward = Array.from({ length: 1001 }, (_, index) => sampleDelhiCamera(index / 1000));
  const reverse = Array.from({ length: 1001 }, (_, index) => sampleDelhiCamera(1 - index / 1000)).reverse();
  for (let index = 0; index < forward.length; index++) {
    const a = forward[index], b = reverse[index];
    assert.ok(a.eye.every(Number.isFinite));
    assert.ok(a.eye[1] >= 7);
    assert.ok(Math.abs(a.eye[1] - b.eye[1]) < 1e-7);
    if (index > 0) assert.ok(a.eye[1] <= forward[index - 1].eye[1] + 1e-6);
  }
});

test("Delhi chapters hit exact stops and portrait framing remains above ground", () => {
  DELHI_CHAPTERS.forEach((chapter, index) => assert.equal(sampleDelhiCamera(chapter.at).chapter, index));
  assert.ok(sampleDelhiCamera(0, 390 / 844).eye[1] > sampleDelhiCamera(0).eye[1]);
  assert.deepEqual(sampleDelhiCamera(1).eye.map(Math.round), [117, 7, 460]);
});

test("exported Delhi GLBs have valid containers and documented coverage", () => {
  const manifest = JSON.parse(readFileSync(new URL("../public/media/delhi/manifest.json", import.meta.url)));
  assert.equal(manifest.buildingCount, 2547);
  assert.equal(manifest.estimatedHeights, 2533);
  assert.ok(manifest.terrain.includes("Flat"));
  assert.ok(manifest.roadCoverage.includes("incomplete"));
  assert.equal(manifest.tiles.reduce((sum, tile) => sum + tile.buildings, 0), 2547);
  let bytes = 0;
  for (const asset of [manifest.overview, manifest.detailRoads, ...manifest.tiles]) {
    const file = readFileSync(new URL(`../public${asset.url}`, import.meta.url));
    assert.equal(file.toString("utf8", 0, 4), "glTF");
    assert.equal(file.readUInt32LE(4), 2);
    assert.equal(file.readUInt32LE(8), file.length);
    assert.equal(file.length, asset.bytes);
    assert.equal(createHash("sha256").update(file).digest("hex"), asset.sha256);
    bytes += file.length;
  }
  assert.ok(bytes < 10_000_000);
});

test("derived geographic database retains real footprints, courtyards and metre coordinates", () => {
  const data = JSON.parse(gunzipSync(readFileSync(new URL("../public/media/delhi/source-geometry.json.gz", import.meta.url))));
  assert.equal(data.crs, "EPSG:32643");
  assert.deepEqual(data.origin, [77.2184, 28.6328]);
  assert.equal(data.buildings.length, 2547);
  assert.equal(data.metro.length, 4);
  assert.ok(data.buildings.some(building => building.rings.length > 1), "courtyards must survive extrusion");
  for (const building of data.buildings) {
    assert.match(building.id, /^(way|relation)\/\d+$/);
    assert.ok(building.height >= 2 && building.height <= 350);
    for (const ring of building.rings) {
      assert.ok(ring.length >= 4);
      assert.deepEqual(ring[0], ring.at(-1));
      assert.ok(ring.flat().every(Number.isFinite));
    }
  }
  // Delhi's boundary, unlike the old map crop, spans approximately 50 km.
  const points = data.boundary.flat();
  const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 45000);
  assert.ok(Math.max(...ys) - Math.min(...ys) > 50000);
});
