import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterCasterColorsV188.ts";',
    'export * from "./app/game/hunterEquipmentColors.ts";',
    'export * from "./app/game/hunterAssembliesV188.ts";',
    'export * from "./app/game/hunterPiecesV146.ts";',
    'export * from "./app/game/producedArsenal.ts";',
    'export * from "./app/game/modularWeapons.ts";',
    'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", write: false, platform: "node", format: "cjs",
  target: "es2022", logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const api = loaded.exports;

const inherited = Object.freeze({ primary: "#152535", secondary: "#263646", accent: "#cedebe", light: "#1020e0", finish: "matte" });
const pigments = Object.freeze({ base: "#aa1234", articulation: "#34bb12", cannon: "#1234cc", energy: "#eeddaa" });
const caster = Object.freeze({ baseId: "caster-base", articulationIds: ["caster-articulation-1"],
  cannonSegmentIds: ["caster-cannon-1"], mountSide: "reference", colors: pigments });
const appearance = Object.freeze({ piecesV146: { caster: inherited }, assembliesV188: { caster },
  lightsV146: { plasma: "#445566", laser: "#dd0022" } });
const visualFor = model => {
  const visual = api.producedArsenalVisualFor({ producedArsenalSelections: { "plasma-caster": model } }, "plasma-caster");
  assert.ok(visual, model);
  return visual;
};

test("registered Wolf parts keep distinct base, support and cannon pigments with inherited finish and detail zones", () => {
  const visual = visualFor("wolf-plasma-caster-avpr");
  const kit = api.modularWeaponKit(visual.id);
  assert.ok(kit, "the test exercises installed separated production pieces");
  const expected = new Map([["mount-base", pigments.base], ["support-arm", pigments.articulation], ["cannon", pigments.cannon]]);
  assert.equal(kit.parts.length, expected.size);
  const before = structuredClone(appearance);
  for (const part of kit.parts) {
    const colors = api.producedArsenalZoneColors(appearance, visual, part);
    assert.deepEqual(colors, { ...inherited, primary: expected.get(part.id) }, part.id);
    assert.notEqual(colors.primary, pigments.energy, "energy never dyes the mechanical image");
  }
  assert.deepEqual(appearance, before, "resolving rendering colours never edits the saved appearance");
});

test("the registered source part owns its pigment even if the caller supplies the wrong role", () => {
  const visual = visualFor("wolf-plasma-caster-avpr");
  const support = api.modularWeaponKit(visual.id).parts.find(part => part.id === "support-arm");
  assert.ok(support);
  const mismatchedRole = { ...support, role: "barrel", parentId: null };
  assert.equal(api.producedArsenalZoneColors(appearance, visual, mismatchedRole).primary, pigments.articulation);
  const foreignSource = { ...support, src: "/assets/unregistered-piece.png" };
  assert.deepEqual(api.producedArsenalZoneColors(appearance, visual, foreignSource), inherited,
    "an unregistered source cannot acquire a fabricated mechanical region");
});

test("Boar's monobloc accepts cannon pigment without inventing separate base or support masks", () => {
  const visual = visualFor("boar-removable-shoulder-cannon-neca");
  assert.equal(api.modularWeaponKit(visual.id), null, "this case must stay an unsegmented production image");
  assert.deepEqual(api.producedArsenalZoneColors(appearance, visual), { ...inherited, primary: pigments.cannon });
  for (const colors of [{ base: pigments.base }, { articulation: pigments.articulation }, { energy: pigments.energy }]) {
    const local = { ...appearance, assembliesV188: { caster: { ...caster, colors } } };
    assert.deepEqual(api.producedArsenalZoneColors(local, visual), inherited);
  }
  assert.equal(api.producedArsenalZoneColors(appearance, { ...visual, role: "effect" }), null,
    "a plasma effect has no equipment paint ownership");
  assert.equal(api.producedArsenalZoneColors(appearance, { id: "unknown-caster", role: "main" }), null);
});

test("missing and invalid mechanical pigments preserve inherited detail colours and never leak invalid CSS", () => {
  const visual = visualFor("boar-removable-shoulder-cannon-neca");
  for (const invalid of [undefined, null, "red", "#abc", "#gg1122", "url(attack)", 17, {}, []]) {
    const local = { ...appearance, assembliesV188: { caster: { ...caster, colors: { cannon: invalid } } } };
    assert.deepEqual(api.producedArsenalZoneColors(local, visual), inherited);
  }
  for (const missing of [undefined, null, {}]) assert.equal(api.producedArsenalZoneColors(missing, visual), null);
  assert.deepEqual(api.casterZoneColorsV188({ piecesV146: { caster: { finish: "matte" } }, assembliesV188: { caster } }, "caster-cannon"),
    { primary: pigments.cannon, secondary: null, accent: null, light: null, finish: "matte" });
});

test("plasma energy uses assembly then saved plasma light then authored colour while the laser remains independent", () => {
  const triLaser = { color: "#ff3300", dotColors: [null, "#00ff55", null], intensity: 0.6 };
  const local = { ...appearance, assembliesV188: { caster, triLaser } };
  const before = structuredClone(local);
  assert.equal(api.casterEnergyColorV1(local, "#96ecff"), pigments.energy);
  assert.equal(api.lightColorV146(local, "laser", "#ffffff"), "#dd0022");
  assert.deepEqual(api.triLaserDotColorsV188(local.assembliesV188.triLaser), ["#ff3300", "#00ff55", "#ff3300"]);
  for (const invalid of [undefined, null, "blue", "#abc", "#gg0000", 12, {}]) {
    const changed = { ...local, assembliesV188: { ...local.assembliesV188, caster: { ...caster, colors: { energy: invalid } } } };
    assert.equal(api.casterEnergyColorV1(changed, "#96ecff"), "#445566");
    assert.equal(api.lightColorV146(changed, "laser", "#ffffff"), "#dd0022");
    assert.deepEqual(api.triLaserDotColorsV188(changed.assembliesV188.triLaser), ["#ff3300", "#00ff55", "#ff3300"]);
  }
  assert.equal(api.casterEnergyColorV1({ lightsV146: { plasma: "#abc", laser: "#f00" } }, "#96ecff"), "#aabbcc");
  assert.equal(api.casterEnergyColorV1({ lightsV146: { plasma: "url(attack)", laser: "#ff0000" } }, "#96ecff"), "#96ecff");
  assert.equal(api.casterEnergyColorV1(null, "#96ecff"), "#96ecff");
  assert.deepEqual(local, before);
});

test("reference mount and caster pigments survive the real save round trip without moving inventory or changing laser settings", () => {
  const base = api.defaultSave("2026-12-11T12:00:00.000Z");
  const configured = { ...base, appearance: { ...base.appearance, ...appearance,
    assembliesV188: { caster, triLaser: { color: "#fa2211", intensity: 0.7 } } } };
  const restored = api.normalizeSave(JSON.parse(JSON.stringify(configured)));
  assert.deepEqual(restored.appearance.assembliesV188, configured.appearance.assembliesV188);
  assert.deepEqual(restored.appearance.piecesV146.caster, inherited);
  assert.equal(api.casterMountSideV1(restored.appearance.assembliesV188), undefined,
    "reference mounting keeps the model's authored shoulder instead of forcing a side");
  assert.equal(api.casterEnergyColorV1(restored.appearance, "#96ecff"), pigments.energy);
  assert.deepEqual(restored.inventory, base.inventory);
  assert.deepEqual(restored.loadout, base.loadout);
  assert.deepEqual(restored.profile, base.profile);
  for (const side of ["left", "right"]) {
    const moved = api.setCasterMountV188(restored.appearance.assembliesV188, side);
    assert.equal(api.casterMountSideV1(moved), side);
    assert.deepEqual(moved.caster.colors, pigments);
    assert.deepEqual(moved.triLaser, configured.appearance.assembliesV188.triLaser);
  }
});

test("malformed imported caster assemblies cannot crash save loading or discard valid independent appearance", () => {
  const base = api.defaultSave("2026-12-11T12:00:00.000Z");
  const triLaser = { color: "#ff2200", intensity: 0.5 };
  const malformed = [null, 8, [], {}, { baseId: "x" }, { ...caster, articulationIds: null },
    { ...caster, articulationIds: "joint" }, { ...caster, cannonSegmentIds: {} },
    { ...caster, cannonSegmentIds: [null] }, { ...caster, baseId: {} }, { ...caster, mountSide: "above" }];
  for (const invalidCaster of malformed) {
    let restored;
    assert.doesNotThrow(() => {
      restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...base,
        appearance: { ...base.appearance, piecesV146: { caster: inherited },
          assembliesV188: { caster: invalidCaster, triLaser } } })));
    }, JSON.stringify(invalidCaster));
    assert.equal(restored.appearance.assembliesV188?.caster, undefined);
    assert.deepEqual(restored.appearance.assembliesV188?.triLaser, triLaser);
    assert.deepEqual(restored.appearance.piecesV146.caster, inherited);
    assert.deepEqual(restored.inventory, base.inventory);
    assert.deepEqual(restored.loadout, base.loadout);
  }
  assert.equal(api.normalizeAssembliesV188(undefined), undefined);
  assert.equal(api.normalizeAssembliesV188(null), undefined);
  assert.equal(api.normalizeAssembliesV188({}), undefined);
});
