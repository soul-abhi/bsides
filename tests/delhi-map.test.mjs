import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import map from "../src/content/delhi-event-map.json" with { type: "json" };
import { projectDelhiLocation } from "../src/lib/delhi-map.ts";

test("street image corners align with Web Mercator marker positions", () => {
  assert.deepEqual(projectDelhiLocation(map.west, map.north, map), { x: 0, y: 0 });
  assert.deepEqual(projectDelhiLocation(map.east, map.south, map), { x: 100, y: 100 });
  const angle = value => Math.asinh(Math.tan(value * Math.PI / 180));
  const midpoint = Math.atan(Math.sinh((angle(map.north) + angle(map.south)) / 2)) * 180 / Math.PI;
  const point = projectDelhiLocation((map.west + map.east) / 2, midpoint, map);
  assert.ok(Math.abs(point.x - 50) < 1e-8);
  assert.ok(Math.abs(point.y - 50) < 1e-8);
});

test("the city event marker and landmarks stay within the street image", () => {
  for (const location of [map.event, ...map.landmarks]) {
    const point = projectDelhiLocation(location.longitude, location.latitude, map);
    assert.ok(point.x > 10 && point.x < 90, location.name);
    assert.ok(point.y > 10 && point.y < 95, location.name);
  }
});

test("the street image is self-hosted with OpenStreetMap attribution", () => {
  const image = readFileSync(new URL(`../public${map.image}`, import.meta.url));
  assert.equal(image.subarray(0, 4).toString(), "RIFF");
  assert.equal(image.subarray(8, 12).toString(), "WEBP");
  assert.ok(image.length > 60000, "Reject an empty street rendering");
  assert.equal(map.source, "https://www.openstreetmap.org/copyright");
  assert.equal(map.license, "https://opendatacommons.org/licenses/odbl/1-0/");
});

test("the event map fallback stays static and never implies a confirmed venue", () => {
  assert.equal(map.event.name, "BSides Delhi");
  assert.equal(map.event.venue, "Venue to be announced");
  assert.match(map.event.note, /not a confirmed venue/);
  const component = readFileSync(new URL("../src/components/community-network.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/app/delhi-map.css", import.meta.url), "utf8");
  assert.doesNotMatch(component, /useState|useEffect|SectionReveal|data-reveal|<button|satellite\.image/);
  assert.doesNotMatch(css, /animation:|transition:|@keyframes/);
  assert.match(component, /<MetroJourney mapImage=\{map.image\}>/);
  assert.match(component, /id="delhi-announcement" tabIndex=\{-1\}/);
  assert.match(component, /not a confirmed event route, station or venue/);
});
