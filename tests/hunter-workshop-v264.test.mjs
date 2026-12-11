import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const compiled = await build({ stdin: { contents: `
export * from './app/game/hunterWorkshopV264';
export * from './app/game/hunterDreadStylesV264';
export * from './app/game/hunterDreadsV63';
export * from './app/game/hunterDreadAdornmentsV264';
export * from './app/game/hunterRig';
export { hunterDreadPath } from './app/game/hunterVisuals';
export { defaultSave, normalizeSave } from './app/game/save';
export { USER_HUNTER_BODY_SLOTS, USER_HUNTER_PARTS, userHunterVariantParts, selectUserHunterPart } from './app/game/userHunterVariants';
export { DREAD_TINT_OPTIONS, ARMOR_TINT_OPTIONS } from './app/game/hunterLookOptions';
export { companionWardrobeBaseV21, normalizeCompanionWardrobeStyleV21 } from './app/game/systems/companionWardrobeV21';
export { traversalAvatarLayersV246 } from './app/game/homeworldTraversalAvatarV246';
export { getPitPersonalFighterArtPlan } from './app/game/pitPersonalFighterArt';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].text).toString("base64"));

test("direct anatomy entries choose the actual Hornhead, Spiked and Upgraded kits and survive the save codec", () => {
  for (const [family, profile, variant] of [
    ["hornhead", "hornhead-life-and-death", "observations-hornhead"],
    ["spiked", "spiked-tail-kenner", "observations-spiked-tail"],
    ["upgraded", "assassin-upgrade-screen", "observations-upgraded"],
  ]) {
    const source = api.defaultSave();
    const appearance = api.applyHunterWorkshopFamilyV264(source.appearance, family);
    assert.equal(appearance.morphologyProfileIdV185, profile);
    assert.equal(appearance.userVariant.variantId, variant);
    assert.equal(api.hunterWorkshopFamilyV264(appearance), family);
    const saved = api.normalizeSave({ ...source, appearance });
    assert.equal(saved.appearance.userVariant.variantId, variant);
    assert.deepEqual(saved.loadout, source.loadout);
    const native = api.applyHunterWorkshopFamilyV264(saved.appearance, "feral");
    assert.equal(native.bodyMorphId, "feral");
    assert.equal(native.userVariant, undefined);
  }
});

test("all workshop pigments persist while the legacy companion palette stays valid", () => {
  for (const option of api.DREAD_TINT_OPTIONS) {
    const save = api.defaultSave(); save.appearance.dreadTintId = option.id;
    assert.equal(api.normalizeSave(save).appearance.dreadTintId, option.id);
    const companion = api.companionWardrobeBaseV21(save.appearance);
    assert.deepEqual(api.normalizeCompanionWardrobeStyleV21(companion), companion);
  }
  for (const option of api.ARMOR_TINT_OPTIONS) {
    const save = api.defaultSave(); save.appearance.armorTintId = option.id;
    assert.equal(api.normalizeSave(save).appearance.armorTintId, option.id);
    const companion = api.companionWardrobeBaseV21(save.appearance);
    assert.deepEqual(api.normalizeCompanionWardrobeStyleV21(companion), companion);
  }
});

test("common skin pigments reach every modular anatomy segment and preserve equipment pigments", () => {
  const initial = api.applyHunterWorkshopFamilyV264(api.defaultSave().appearance, "hornhead");
  initial.userVariant.slotColors = { mask: { primary: "#abcdef", secondary: null, accent: null }, head: null };
  const colors = { primary: "#83906a", secondary: "#24382b", accent: "#bfad82" };
  const next = api.applyHunterWorkshopPigmentsV264(initial, "skin", colors);
  for (const slot of api.USER_HUNTER_BODY_SLOTS) assert.deepEqual(next.userVariant.slotColors[slot], colors);
  assert.deepEqual(next.userVariant.slotColors.mask, initial.userVariant.slotColors.mask);
  assert.equal(initial.userVariant.slotColors.head, null);
  const restored = api.normalizeSave({ ...api.defaultSave(), appearance: next });
  assert.deepEqual(restored.appearance.userVariant.slotColors.torso, colors);
  const native = api.applyHunterWorkshopPigmentsV264(api.defaultSave().appearance, "dreads", colors);
  assert.deepEqual(native.piecesV146.dreads, colors);
});

test("four additional predlock arrangements retain texture identity, motion roots and persistence", () => {
  const frame = api.solveHunterRig({ pose: "run", phase: .35, facing: -1, speed: 360 });
  const signatures = new Set();
  for (const style of api.HUNTER_DREAD_ARRANGEMENTS_V264) {
    assert.equal(api.hunterDreadPath(style.id), `/game/assets/v3/actors/yautja/hunter/dreads/registered/${style.texture}.webp`);
    const strands = api.solveHunterDreadsV63(frame, "classic", style.id, "reference", [.1, .2, .3, .2, .1, 0, -.1]);
    assert.ok(strands.length >= 5);
    signatures.add(JSON.stringify(strands.map(row => [row.scale, row.x, row.y, row.angle])));
    for (const strand of strands) {
      assert.ok(Object.values(strand.matrix).every(Number.isFinite));
      const actual = api.transformPoint(strand.matrix, { x: 143, y: 43 });
      assert.ok(Math.hypot(actual.x - strand.root.x, actual.y - strand.root.y) < 1e-8);
    }
    const save = api.defaultSave(); save.appearance.dreadStyleId = style.id;
    assert.equal(api.normalizeSave(save).appearance.dreadStyleId, style.id);
  }
  assert.equal(signatures.size, 4);
});

test("ornaments follow their moving strands and native/modular choices without changing saved equipment", () => {
  const appearance = { ...api.defaultSave().appearance, dreadAdornmentIdV180: "bronze-rings" };
  const rest = api.solveHunterRig({ pose: "idle", phase: 0, facing: 1 });
  const moving = api.solveHunterRig({ pose: "run", phase: .35, facing: -1, speed: 400 });
  const a = api.hunterDreadAdornmentLayersV264(appearance, rest, [0, 0, 0, 0, 0, 0, 0]);
  const b = api.hunterDreadAdornmentLayersV264(appearance, moving, [.2, .2, .2, .2, .2, .2, .2]);
  assert.ok(a.length > 0); assert.equal(a.length, b.length);
  assert.notDeepEqual(a[0].matrix, b[0].matrix);
  assert.deepEqual(api.hunterDreadAdornmentLayersV264({ ...appearance, dreadAdornmentIdV180: "none" }, moving), []);
  const modular = api.selectUserHunterPart(api.applyHunterWorkshopFamilyV264(appearance, "spiked"), "dreads",
    api.USER_HUNTER_PARTS.find(part => part.slot === "dreads").id);
  const pieces = api.userHunterVariantParts(modular);
  assert.ok(api.hunterDreadAdornmentLayersV264(modular, moving).every(row => row.width > 0 && row.height > 0));
  assert.deepEqual(api.userHunterVariantParts(modular), pieces);
  for (const selected of [appearance, modular]) {
    const world = api.traversalAvatarLayersV246({ appearance: selected, armorId: "hunter", weaponIds: [] }, moving);
    const ornaments = world.filter(layer => layer.id.startsWith("dread-adornment-"));
    assert.ok(ornaments.length > 0, "selected ornaments reach world traversal");
    const bare = api.traversalAvatarLayersV246({ appearance: selected, armorId: "hunter", weaponIds: [], inspectionMode: "biomask" }, moving);
    assert.ok(bare.every(layer => !layer.id.startsWith("dread-adornment-")), "clinical mask inspection excludes ornaments");
    const pit = api.getPitPersonalFighterArtPlan(selected);
    assert.ok(pit.layers.some(layer => layer.dreadAdornment));
    assert.ok(pit.requiredSources.includes("/assets/workshop-v264/ring-bronze.png"));
    const unadorned = api.getPitPersonalFighterArtPlan({ ...selected, dreadAdornmentIdV180: "none" });
    assert.notEqual(pit.key, unadorned.key, "changing parure refreshes the arena source cache");
    assert.ok(unadorned.layers.every(layer => !layer.dreadAdornment));
  }
});
