import assert from "node:assert/strict";
import { after, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const directory = await mkdtemp(join(tmpdir(), "pit-native-skins-v5-"));
after(() => rm(directory, { recursive: true, force: true }));
const outfile = join(directory, "pit-skins.mjs");
const chromaticPath = join(root, "app/game/hunterChromaticCanvasV113.ts");
await build({
  stdin: { contents: [
    'export * from "./app/game/pitPersonalFighterArt.ts";',
    'export * from "./app/game/pitPersonalFighterRenderingV147.ts";',
    'export * from "./app/game/hunterWeaponSkinsV5.ts";',
    'export { pieceZoneColorsV148 } from "./app/game/hunterPieceZonesV148.ts";',
    'export { casterZoneColorsV188 } from "./app/game/hunterCasterColorsV188.ts";',
    'export { producedArsenalZoneColors } from "./app/game/hunterEquipmentColors.ts";',
    'export { PRODUCED_ARSENAL } from "./app/game/producedArsenal.ts";',
    'export { records as paintRecords } from "./app/game/hunterChromaticCanvasV113.ts";',
    'export { createPitCombatState, serializePitCombat, PIT_FIGHTERS } from "./app/game/systems/pitCombat.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile, logLevel: "silent",
  plugins: [{ name: "pit-pixel-compositor-observer", setup(builder) {
    builder.onResolve({ filter: /(?:^|\/)hunterChromaticCanvasV113(?:\.ts)?$/ }, args => args.namespace === "pit-pixels"
      ? { path: chromaticPath }
      : { path: "native-compositor", namespace: "pit-pixels" });
    builder.onLoad({ filter: /.*/, namespace: "pit-pixels" }, () => ({ loader: "js", contents: `
      export * from ${JSON.stringify(chromaticPath)};
      export const records = [];
      export function chromaticCanvasSourceV113(image, chromatics, channel, placement, filter, colors) {
        records.push({ image, chromatics, channel, placement, filter, colors });
        return colors ? { src: image.src, kind: "observed-painted-surface", colors } : null;
      }
    ` }));
  } }],
});
const api = await import(pathToFileURL(outfile).href);

// Only the pixel-compositor boundary is observed. The real art builder,
// selection, rig, animation, palette helpers and PIT drawing loop execute.
const a = () => api.pitPersonalAppearance({});
const loadout = hand => ({ armorId: "hunter", weaponIds: ["wristblades", hand], gearIds: ["netgun", "motion-sensor"] });
const skinAppearance = () => ({ ...a(), weaponSkinsV5: {
  wristblades: "field-patina", combistick: "clan-ochre", "smart-disc": "tempered-steel",
  "yautja-bow": "field-patina", "plasma-caster": "clan-ochre", netgun: "tempered-steel",
} });
const expected = id => ({ ...api.hunterWeaponSkinV5(id).colors });
function bankFor(appearance, equipment, plan = api.getPitPersonalFighterArtPlan(appearance, equipment)) {
  return { plan, ready: true, missingSources: [], supports: new Map(),
    images: new Map(plan.requiredSources.map(src => [src, { src, complete: true, naturalWidth: 256, naturalHeight: 384 }])) };
}
function screen() {
  const calls = [], stack = [];
  const target = { calls, globalAlpha: 1, filter: "none",
    save() { stack.push({ alpha: this.globalAlpha, filter: this.filter }); },
    restore() { const prior = stack.pop(); this.globalAlpha = prior.alpha; this.filter = prior.filter; } };
  return new Proxy(target, { get(target, key) { return key in target ? target[key] : (...args) => { calls.push([key, ...args]); }; } });
}
function activeFighter(facing = 1) {
  const state = api.createPitCombatState("jungle-hunter", "berserker");
  state.fighters[0] = { ...state.fighters[0], facing, phase: "active", action: {
    kind: "attack", attack: "light", frame: api.PIT_FIGHTERS["jungle-hunter"].attacks.light.startup + 1, connected: false,
  } };
  return state;
}
function draw(appearance, equipment, bank, state = activeFighter()) {
  api.paintRecords.length = 0;
  const context = screen(), before = api.serializePitCombat(state);
  assert.equal(api.drawPitPersonalFighterV147(context, bank, state.fighters[0], 24, 500, appearance, { loadout: equipment }), true);
  assert.equal(api.serializePitCombat(state), before, "rendering cannot change attacks, hitboxes or simulation state");
  return { context, records: [...api.paintRecords] };
}
function painted(records, plan, id) {
  const layer = plan.layers.find(item => item.id === id);
  assert.ok(layer, `the actual plan provides ${id}`);
  const record = records.find(item => item.image.src === layer.src);
  assert.ok(record, `the actual drawing loop sends ${id} to the compositor`);
  return record;
}

test("PIT native weapons, blade housing, blades and netgun retain explicit logical pigment owners", () => {
  for (const hand of ["combistick", "smart-disc", "yautja-bow"]) {
    const plan = api.getPitPersonalFighterArtPlan(a(), loadout(hand));
    assert.equal(plan.layers.find(layer => layer.id === `weapon-${hand}`).equipmentId, hand);
    for (const id of ["blade-housing", "blades"]) assert.equal(plan.layers.find(layer => layer.id === id).equipmentId, "wristblades");
    assert.equal(plan.layers.find(layer => layer.id === "gear-netgun").equipmentId, "netgun");
    assert.equal(plan.layers.find(layer => layer.id === "gear-motion-sensor").equipmentId, undefined);
    assert.ok(plan.layers.filter(layer => layer.body || layer.id.startsWith("armor-") || layer.id.startsWith("gauntlet-")).every(layer => layer.equipmentId === undefined));
  }
});

test("the actual PIT drawing loop sends selected native skins to the compositor in both directions", () => {
  const appearance = skinAppearance();
  for (const hand of ["combistick", "smart-disc", "yautja-bow"]) for (const facing of [-1, 1]) {
    const equipment = loadout(hand), bank = bankFor(appearance, equipment);
    const { records, context } = draw(appearance, equipment, bank, activeFighter(facing));
    assert.deepEqual(painted(records, bank.plan, `weapon-${hand}`).colors, expected(appearance.weaponSkinsV5[hand]));
    assert.deepEqual(painted(records, bank.plan, "blade-housing").colors, expected("field-patina"));
    assert.deepEqual(painted(records, bank.plan, "blades").colors, expected("field-patina"));
    assert.deepEqual(painted(records, bank.plan, "gear-netgun").colors, expected("tempered-steel"));
    assert.equal(painted(records, bank.plan, "gear-motion-sensor").colors, null);
    // V264 supplies a skin palette even with no manual pigment. The torso
    // must keep exactly that palette when equipment skins are selected.
    const plain = { ...appearance, weaponSkinsV5: undefined };
    const plainTorso = painted(draw(plain, equipment, bank, activeFighter(facing)).records, bank.plan, "body-torso");
    assert.ok(plainTorso.colors?.primary);
    assert.deepEqual(plainTorso.colors, api.pieceZoneColorsV148(plain, "skin"));
    assert.deepEqual(painted(records, bank.plan, "body-torso").colors, plainTorso.colors);
    assert.ok(context.calls.some(([name, source]) => name === "drawImage" && source.kind === "observed-painted-surface"),
      "the composed weapon surfaces reach the real screen draw calls");
  }
});

test("skin edits repaint the same art bank without changing source keys, geometry, animation or bounds", () => {
  const plain = a(), appearance = skinAppearance(), equipment = loadout("combistick");
  const bank = bankFor(plain, equipment), key = api.pitPersonalFighterArtKey(plain, equipment);
  assert.equal(api.pitPersonalFighterArtKey(appearance, equipment), key);
  assert.equal(api.getPitPersonalFighterArtPlan(appearance, equipment), bank.plan);
  assert.equal(api.isPitPersonalFighterArtReadyV147(bank, appearance, equipment), true);
  for (const facing of [-1, 1]) {
    const state = activeFighter(facing), fighter = state.fighters[0];
    const before = api.resolvePitPersonalFighterPose(bank, fighter, 24, plain);
    const after = api.resolvePitPersonalFighterPose(bank, fighter, 24, appearance);
    assert.deepEqual(after, before);
    assert.deepEqual(api.getPitPersonalFighterBounds(bank, fighter, 24, 500, appearance, equipment),
      api.getPitPersonalFighterBounds(bank, fighter, 24, 500, plain, equipment));
    const baseRecords = draw(plain, equipment, bank, state).records;
    const changed = draw(appearance, equipment, bank, state).records;
    assert.equal(painted(baseRecords, bank.plan, "weapon-combistick").colors, null);
    assert.deepEqual(painted(changed, bank.plan, "weapon-combistick").colors, expected("clan-ochre"));
    assert.deepEqual(changed.map(({ image, channel, placement, filter }) => ({ src: image.src, channel, placement, filter })),
      baseRecords.map(({ image, channel, placement, filter }) => ({ src: image.src, channel, placement, filter })));
  }
});

test("manual native dyes remain above skin defaults and original removes only the extra finish", () => {
  const appearance = { ...skinAppearance(), piecesV146: {
    weapons: { primary: "#11aa66", secondary: null, accent: null, light: null },
    wristblades: { primary: "#aa2277", secondary: null, accent: null, light: null },
    gear: { primary: "#2255aa", secondary: null, accent: null, light: null },
  } };
  const equipment = loadout("combistick"), bank = bankFor(appearance, equipment);
  const records = draw(appearance, equipment, bank).records;
  for (const [id, primary, skin] of [["weapon-combistick", "#11aa66", "clan-ochre"],
    ["blade-housing", "#aa2277", "field-patina"], ["blades", "#aa2277", "field-patina"], ["gear-netgun", "#2255aa", "tempered-steel"]]) {
    const colors = painted(records, bank.plan, id).colors;
    assert.equal(colors.primary, primary);
    assert.equal(colors.secondary, expected(skin).secondary);
  }
  const original = { ...appearance, weaponSkinsV5: { combistick: null, wristblades: null, netgun: null } };
  const originalRecords = draw(original, equipment, bank).records;
  assert.deepEqual(painted(originalRecords, bank.plan, "weapon-combistick").colors, api.pieceZoneColorsV148(original, "weapons"));
  assert.deepEqual(painted(originalRecords, bank.plan, "blades").colors, api.pieceZoneColorsV148(original, "wristblades"));
});

test("legacy layers with no owner never infer a skin from their ID or filename", () => {
  const appearance = skinAppearance(), equipment = loadout("combistick"), current = api.getPitPersonalFighterArtPlan(appearance, equipment);
  const legacy = { ...current, layers: current.layers.map(layer => {
    const copy = { ...layer }; delete copy.equipmentId; return copy;
  }) };
  const bank = bankFor(appearance, equipment, legacy), records = draw(appearance, equipment, bank).records;
  for (const id of ["weapon-combistick", "blade-housing", "blades", "gear-netgun"]) {
    assert.equal(painted(records, bank.plan, id).colors, null, id);
  }
});

test("the native caster and produced models retain their existing specialized palette paths", () => {
  const appearance = skinAppearance(), equipment = loadout("plasma-caster"), bank = bankFor(appearance, equipment);
  const records = draw(appearance, equipment, bank).records;
  for (const layer of bank.plan.layers.filter(layer => layer.piece === "caster")) {
    assert.equal(layer.equipmentId, undefined, "native caster is not processed twice through the new owner branch");
    assert.deepEqual(painted(records, bank.plan, layer.id).colors, api.casterZoneColorsV188(appearance, layer.bone));
  }
  const model = api.PRODUCED_ARSENAL.find(entry => entry.binding.id === "combistick");
  assert.ok(model);
  const produced = { ...appearance, producedArsenalSelections: { combistick: model.id } };
  const plain = { ...produced, weaponSkinsV5: undefined };
  const plan = api.getPitPersonalFighterArtPlan(produced, loadout("combistick"));
  assert.equal(plan, api.getPitPersonalFighterArtPlan(plain, loadout("combistick")));
  const layer = plan.layers.find(item => item.id === "weapon-combistick");
  assert.ok(layer.produced);
  assert.equal(layer.equipmentId, undefined);
  assert.deepEqual(api.producedArsenalZoneColors(produced, layer.produced), expected("clan-ochre"));
});
