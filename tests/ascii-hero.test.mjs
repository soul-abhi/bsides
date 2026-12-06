import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARSET, LAYERS, META, PACK } from "../src/data/ascii-pack.ts";

const data = JSON.parse(readFileSync(new URL("../public/data/ascii-layers.json", import.meta.url), "utf8"));
const characters = data.characters;

const ART = {
  dense: "#@",
  structural: "HAM",
  rounded: "80O",
  shading: "%&$",
  medium: "Xx",
  diagonal: "/\\",
  vertical: "|I!",
  horizontal: "-_=",
  intersection: "+*",
  fine: ":;.",
  label: "[]",
  terminal: ">",
};

const approved = (...names) => names.map((name) => ART[name]).join("");

const ALLOWED = {
  binary_background: "01",
  terminal_labels: "[]>",
  delhi_boundary: approved("structural", "dense", "horizontal", "diagonal", "vertical", "intersection", "rounded", "fine"),
  skull: approved("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine"),
  monuments: approved("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine"),
  radar: approved("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine", "label"),
  crosshair: approved("intersection", "horizontal", "vertical", "diagonal"),
  bsides_logo: approved("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine"),
  event_title: "0123456789[]" + approved("dense", "structural", "shading", "rounded", "medium", "diagonal", "vertical", "horizontal", "intersection", "fine"),
  hud_decorations: approved("label", "terminal", "fine", "horizontal", "intersection", "dense", "structural", "medium", "rounded", "shading", "vertical", "diagonal"),
};

test("the packed hero data contains every visible character", () => {
  assert.equal(META.count, 7485);
  assert.equal(characters.length, META.count);
  assert.equal(LAYERS.length, 10);
  assert.equal(new Set(characters.map((c) => `${c.row}:${c.col}`)).size, characters.length);
  assert.ok(characters.every((c) => c.visible && c.opacity === 1 && c.scale === 1 && c.rotation === 0));
});

test("the artwork only uses the approved character vocabulary per layer", () => {
  for (const character of characters) {
    assert.ok(ALLOWED[character.layer], `unknown layer ${character.layer}`);
    assert.ok(ALLOWED[character.layer].includes(character.char), `${character.layer} contains ${JSON.stringify(character.char)}`);
  }
});

test("the binary background is only 0 and 1", () => {
  const background = characters.filter((c) => c.layer === "binary_background");
  assert.ok(background.length > 0);
  assert.ok(background.every((c) => c.char === "0" || c.char === "1"));
});

test("structural H A M glyphs appear on the boundary and monuments", () => {
  const boundary = characters.filter((c) => c.layer === "delhi_boundary").map((c) => c.char).join("");
  const monuments = characters.filter((c) => c.layer === "monuments").map((c) => c.char).join("");
  for (const glyph of "HAM") {
    assert.ok(boundary.includes(glyph), `boundary is missing ${glyph}`);
  }
  assert.ok(monuments.includes("H") || monuments.includes("A") || monuments.includes("M"));
});

test("the compact pack decodes to the same records as the readable layer file", () => {
  const bytes = Buffer.from(PACK, "base64");
  assert.equal(bytes.readUInt32LE(0), META.count);
  const stride = 9;
  assert.equal(bytes.length, 4 + META.count * stride);

  characters.forEach((character, index) => {
    const offset = 4 + index * stride;
    assert.equal(bytes.readInt16LE(offset), character.x);
    assert.equal(bytes.readInt16LE(offset + 2), character.y);
    assert.equal(CHARSET[bytes.readUInt8(offset + 4)], character.char);
    assert.deepEqual(
      [bytes.readUInt8(offset + 5), bytes.readUInt8(offset + 6), bytes.readUInt8(offset + 7)],
      [1, 3, 5].map((start) => parseInt(character.color.slice(start, start + 2), 16)),
    );
    assert.equal(LAYERS[bytes.readUInt8(offset + 8)], character.layer);
  });
});

test("the hero does not reintroduce a static image or iframe artwork", () => {
  const files = [
    "../src/components/hero/AsciiHero.tsx",
    "../src/components/hero/AsciiScene.tsx",
    "../src/components/hero/AsciiFallback.tsx",
    "../src/components/hero/AsciiHero.module.css",
    "../src/components/hero/TerminalOverlay.tsx",
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /data:image|\.(?:png|jpe?g|webp|gif)\b|<iframe/i, file);
  }
});
