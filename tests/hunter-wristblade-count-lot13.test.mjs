import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({
  stdin: { contents: [
    'export { setWristbladeCountV188, validateAssembliesV188 } from "./app/game/hunterAssembliesV188.ts";',
    'export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";',
    'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

const left = { side: "left", housingId: "custom-left-housing", bladeIds: ["authored-short-blade", "blade-left-3"],
  bladeStaggerMs: [12, 75], colors: { housing: "#123456", blade: "#aabbcc", edge: "#def012" } };
const right = { side: "right", housingId: "custom-right-housing", bladeIds: ["authored-right-blade"],
  colors: { blade: "#654321" } };
const assemblies = {
  wristblades: [left, right],
  caster: { baseId: "caster-base", articulationIds: ["caster-articulation-1"], cannonSegmentIds: ["caster-cannon-1"], mountSide: "left" },
  triLaser: { color: "#ff4433" },
  backpack: { modelId: "field-pack", state: "open", contents: { main: [{ itemId: "medicomp", kind: "medicomp" }] } },
  belt: { beltId: "standard", items: [{ mount: "back", kind: "combistick", itemId: "stored-combistick" }], colors: { strap: "#443322" } },
  dreadColors: { hair: "#223344", ornament: "#bbaa55" },
};
const sameOtherAssemblies = next => {
  for (const [field, value] of Object.entries(assemblies)) {
    if (field !== "wristblades") assert.strictEqual(next[field], value, `${field} retains its authored data`);
  }
};

test("LOT13 adding wristblades preserves authored IDs, housing, colors, delays and the other arm", () => {
  const before = structuredClone(assemblies);
  const next = api.setWristbladeCountV188(assemblies, "left", 4);
  const changed = next.wristblades.find(mount => mount.side === "left");
  assert.equal(changed.housingId, left.housingId);
  assert.strictEqual(changed.colors, left.colors);
  assert.deepEqual(changed.bladeIds.slice(0, 2), left.bladeIds);
  assert.equal(changed.bladeIds.length, 4);
  assert.equal(new Set(changed.bladeIds).size, 4, "new generic slots do not collide with retained IDs");
  assert.deepEqual(changed.bladeStaggerMs, [12, 75, 0, 0]);
  assert.strictEqual(next.wristblades.find(mount => mount.side === "right"), right);
  sameOtherAssemblies(next);
  assert.deepEqual(api.validateAssembliesV188(next), []);
  assert.deepEqual(assemblies, before, "changing a draft does not mutate the source outfit");
});

test("LOT13 reducing wristblades keeps the matching blade and delay prefixes", () => {
  const next = api.setWristbladeCountV188(assemblies, "left", 1);
  const changed = next.wristblades.find(mount => mount.side === "left");
  assert.deepEqual(changed, { ...left, bladeIds: [left.bladeIds[0]], bladeStaggerMs: [left.bladeStaggerMs[0]] });
  assert.strictEqual(next.wristblades.find(mount => mount.side === "right"), right);
  sameOtherAssemblies(next);
  assert.deepEqual(api.validateAssembliesV188(next), []);
});

test("LOT13 zero removes only the chosen wrist override and clears an otherwise empty configuration", () => {
  const next = api.setWristbladeCountV188(assemblies, "left", 0);
  assert.deepEqual(next.wristblades, [right]);
  assert.strictEqual(next.wristblades[0], right);
  sameOtherAssemblies(next);
  assert.equal(api.setWristbladeCountV188({ wristblades: [left] }, "left", 0), undefined);
  assert.equal(api.setWristbladeCountV188(undefined, "left", 0), undefined);
  assert.strictEqual(api.setWristbladeCountV188({ triLaser: assemblies.triLaser }, "right", 0).triLaser, assemblies.triLaser);
});

test("LOT13 a newly configured wrist receives only its own generic slots", () => {
  const next = api.setWristbladeCountV188(undefined, "right", 3);
  assert.deepEqual(Object.keys(next), ["wristblades"]);
  assert.equal(next.wristblades.length, 1);
  assert.equal(next.wristblades[0].side, "right");
  assert.equal(next.wristblades[0].bladeIds.length, 3);
  assert.equal(next.wristblades[0].bladeStaggerMs, undefined, "no timing metadata is invented for an unconfigured mount");
  assert.deepEqual(api.validateAssembliesV188(next), []);
});

test("LOT13 invalid wrist/count inputs and unchanged counts preserve the original draft", () => {
  for (const count of [-1, 5, 1.5, NaN, Infinity, "2", undefined, null]) {
    assert.strictEqual(api.setWristbladeCountV188(assemblies, "left", count), assemblies, String(count));
  }
  for (const side of ["middle", "", undefined, null]) {
    assert.strictEqual(api.setWristbladeCountV188(assemblies, side, 2), assemblies, String(side));
  }
  assert.strictEqual(api.setWristbladeCountV188(assemblies, "left", 2), assemblies);
});

test("LOT13 wristblade edits survive the real look transition and save round-trip", () => {
  const save = api.defaultSave();
  for (const count of [4, 1, 0]) {
    const changed = api.setWristbladeCountV188(assemblies, "left", count);
    const appearance = api.applyHunterLookChoice(save.appearance, "assembliesV188", changed);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance })));
    assert.deepEqual(restored.appearance.assembliesV188, changed, `count ${count}`);
    assert.deepEqual(restored.loadout, save.loadout);
    assert.deepEqual(restored.inventory, save.inventory);
  }
});
