import assert from "node:assert/strict";
import test from "node:test";
import { CICADA_ART, CICADA_COLUMNS, CICADA_ROWS, renderCicada, splitCicada } from "../src/lib/cicada-ascii.ts";

test("the server-rendered cicada is deterministic, non-empty and ASCII-only", () => {
  const frame = renderCicada();
  assert.equal(frame, renderCicada());
  assert.match(frame, /^[\x20-\x7e\n]+$/);
  assert.ok(frame.replace(/\s/g, "").length > 500);
});

test("all modes preserve the character grid", () => {
  for (const options of [{}, { time: 4 }, { code: true, time: 10 }, { pulse: 1 }, { pointer: { x: 0.6, y: 0.3 } }]) {
    const rows = renderCicada(options).split("\n");
    assert.equal(rows.length, CICADA_ROWS);
    assert.ok(rows.every(row => row.length === CICADA_COLUMNS));
  }
});

test("animation changes the specimen without random server/client differences", () => {
  assert.notEqual(renderCicada({ time: 1 }), renderCicada({ time: 2 }));
  assert.equal(renderCicada({ time: 5 }), renderCicada({ time: 5 }));
});

test("pointer illumination and pulse change the glyphs without moving the silhouette", () => {
  const frame = renderCicada({ time: 0.5 });
  for (const settings of [{ pulse: 1 }, { pointer: { x: 0.6, y: 0.3 } }]) {
    const changed = renderCicada({ time: 0.5, ...settings });
    assert.notEqual(frame, changed);
    assert.equal(frame.replace(/\S/g, "x"), changed.replace(/\S/g, "x"));
  }
});

test("binary mode changes glyphs, with a static reduced-motion rendering", () => {
  const frame = renderCicada({ code: true });
  assert.match(frame, /[01]/);
  assert.notEqual(frame, renderCicada());
  assert.equal(frame, renderCicada({ code: true, time: 0 }));
});

test("the resting specimen preserves every supplied character and leading space", () => {
  const rows = renderCicada().split("\n").slice(1, -1);
  const original = rows.map(row => row.slice(3).trimEnd()).join("\n");
  assert.equal(original, CICADA_ART);
});

test("the three text layers reconstruct the specimen with no missing or duplicated glyphs", () => {
  for (const options of [{}, { time: 4, pulse: 0.7 }, { code: true }]) {
    const frame = renderCicada(options);
    const layers = Object.values(splitCicada(frame));
    const combined = Array.from(frame, (glyph, index) => {
      if (/\s/.test(glyph)) return glyph;
      const visible = layers.map(layer => layer[index]).filter(character => character !== " ");
      assert.equal(visible.length, 1);
      return visible[0];
    }).join("");
    assert.equal(combined, frame);
    assert.ok(layers.every(layer => layer.split("\n").length === CICADA_ROWS));
    assert.ok(layers.every(layer => layer.split("\n").every(row => row.length === CICADA_COLUMNS)));
  }
});
