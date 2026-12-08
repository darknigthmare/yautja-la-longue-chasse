import assert from "node:assert/strict";
import test from "node:test";
import {
  VISION_MODES, cycleVisionMode, effectiveVisionMode, getVisionResponse, inferVisionSignature,
  normalizeVisionMode, visionSignal, getSessionVisionMode, setSessionVisionMode, thermalPalette,
} from "../app/game/visionMaterials.ts";

test("the four documented spectra cycle without adding unrelated device modes", () => {
  let mode = "normal";
  assert.deepEqual(VISION_MODES.map(mode => mode.id), ["normal", "thermal", "electro", "predtech"]);
  for (const expected of ["thermal", "electro", "predtech", "normal"]) { mode = cycleVisionMode(mode); assert.equal(mode, expected); }
  assert.equal(normalizeVisionMode("neural"), "normal");
});

test("painted brightness cannot turn a tree, stone or water into a heat source", () => {
  for (const material of ["vegetation", "mineral", "water", "terrain", "metal"]) {
    for (const luma of [0, .2, .5, .8, 1]) {
      const [r, g, b] = getVisionResponse("thermal", { material }, luma);
      assert.ok(b > r * 2 && b > g, `${material}/${luma}: ${[r,g,b]}`);
    }
  }
});

test("living humans and fauna read warm while cold xenomorphs favor electro", () => {
  for (const material of ["human", "fauna", "yautja"]) {
    const [r, , b] = getVisionResponse("thermal", { material }); assert.ok(r > b * 3);
  }
  const alien = getVisionResponse("electro", { material: "xenomorph" });
  const human = getVisionResponse("electro", { material: "human" });
  assert.ok(alien[1] > human[1] * 5);
});

test("technology distinguishes powered machinery from passive metal", () => {
  const powered = getVisionResponse("electro", { material: "synthetic" });
  const passive = getVisionResponse("electro", { material: "metal" });
  assert.ok(powered[1] > passive[1] * 5);
  const yautja = getVisionResponse("predtech", { material: "yautja" });
  const human = getVisionResponse("predtech", { material: "human" });
  assert.ok(yautja[1] > human[1] * 3);
});

test("a corpse cools continuously and mud suppresses thermal contrast", () => {
  const fresh = visionSignal({ material: "human", alive: false, deadFor: 0 }).heat;
  const warm = visionSignal({ material: "human", alive: false, deadFor: 20 }).heat;
  const cold = visionSignal({ material: "human", alive: false, deadFor: 120 }).heat;
  assert.ok(fresh > warm && warm > cold && cold < .15);
  assert.ok(visionSignal({ material: "human", mud: 1 }).heat < .2);
  assert.equal(visionSignal({ material: "human", alive: false, deadFor: -1 }).heat, fresh);
});

test("explicit source heat outranks art category without discarding material identity", () => {
  const tree = getVisionResponse("thermal", { material: "vegetation", heat: .98 });
  assert.ok(tree[0] > tree[2]);
  assert.ok(visionSignal({ material: "technology", electrical: 0 }).electrical === 0);
});

test("catalogue fallback recognizes foliage before generic predator names", () => {
  assert.equal(inferVisionSignature("predator-tree-trunk.webp").material, "vegetation");
  assert.equal(inferVisionSignature("xeno-warrior.webp").material, "xenomorph");
  assert.equal(inferVisionSignature("xenobiologist-field.webp").material, "human");
  assert.equal(inferVisionSignature("/game/sprites/v6/prey-atlas.png").material, "fauna");
  assert.equal(inferVisionSignature("security-synth.webp").material, "synthetic");
  assert.equal(inferVisionSignature("unknown-new-asset.webp").material, "terrain");
  assert.equal(inferVisionSignature("hunter/biomask-jungle.webp").predtech, 1);
});

test("device state is session-owned, mask removal is reversible and serialization cannot replay it", () => {
  const a = { health: 100 }, b = { health: 100 };
  setSessionVisionMode(a, "electro");
  assert.equal(getSessionVisionMode(a), "electro");
  assert.equal(getSessionVisionMode(b), "normal");
  assert.equal(getSessionVisionMode(JSON.parse(JSON.stringify(a))), "normal");
  assert.equal(effectiveVisionMode(getSessionVisionMode(a), false), "normal");
  assert.equal(effectiveVisionMode(getSessionVisionMode(a), true), "electro");
});

test("invalid signature inputs remain finite and bounded in every spectrum", () => {
  for (const mode of VISION_MODES) for (const value of [NaN, Infinity, -Infinity, -5, 5]) {
    const rgb = getVisionResponse(mode.id, { material: "human", heat: value, mud: value, electrical: value, predtech: value }, value);
    assert.ok(rgb.every(channel => Number.isInteger(channel) && channel >= 0 && channel <= 255));
  }
  assert.deepEqual(thermalPalette(-10), thermalPalette(0));
  assert.deepEqual(thermalPalette(10), thermalPalette(1));
});
