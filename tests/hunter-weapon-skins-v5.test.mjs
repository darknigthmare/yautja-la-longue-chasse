import assert from "node:assert/strict";
import { after, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const directory = await mkdtemp(join(tmpdir(), "hunter-weapon-skins-v5-"));
after(() => rm(directory, { recursive: true, force: true }));
const outfile = join(directory, "skins.mjs");
await build({ stdin: { contents: [
  'export * from "./app/game/hunterWeaponSkinsV5.ts";',
  'export { defaultSave, normalizeSave, normalizeHunterAppearanceV146, exportSave, parseSaveImport, writeSaveWithStatus, loadSaveWithStatus } from "./app/game/save.ts";',
  'export * from "./app/game/systems/hunterAppearanceIdentityV3.ts";',
  'export { emptyCustomizationV146, saveOutfitV146, assignModeOutfitV146, encodeOutfitShareCodeV146, decodeOutfitShareCodeV146 } from "./app/game/systems/hunterCustomizationV146.ts";',
  'export { HUNTER_APPEARANCE_VIEWS_V3, captureHunterAppearanceChoicesV3, resolveHunterAppearanceViewV3 } from "./app/game/hunterAppearanceViewsV3.ts";',
  'export { PRODUCED_ARSENAL, selectedProducedArsenal, producedArsenalEntryVisual } from "./app/game/producedArsenal.ts";',
  'export { producedArsenalZoneColors } from "./app/game/hunterEquipmentColors.ts";',
  'export { casterZoneColorsV188 } from "./app/game/hunterCasterColorsV188.ts";',
  'export { resolveWeaponModelGameplay } from "./app/game/systems/weaponModelGameplay.ts";',
  'export { WEAPON_BY_ID } from "./app/game/data.ts";',
  'export { buildIslesHunterAppearanceV269, parseIslesAppearancePacketV269 } from "./app/game/isles/islesHunterPresentationV269.ts";',
  'export { USER_HUNTER_PARTS } from "./app/game/userHunterVariants.ts";',
  'export { userHunterColorDescriptor } from "./app/game/userHunterColors.ts";',
].join("\n"), loader: "ts", resolveDir: root }, outfile,
bundle: true, platform: "node", format: "esm", logLevel: "silent" });
const api = await import(pathToFileURL(outfile).href);
const NOW = "2026-12-11T22:10:00.000Z";
const fixture = seed => api.defaultSave(NOW, api.createHunterAppearanceIdentityV3(seed ?? "weapon-skin-test"));
const colors = (primary, secondary = null, accent = null) => ({ primary, secondary, accent, light: null });
const present = (save, mode = "campaign") => api.resolveHunterPresentationV3(save, mode, api.normalizeHunterAppearanceV146);
const casters = api.PRODUCED_ARSENAL.filter(entry => entry.binding.id === "plasma-caster");
assert.ok(casters.length > 1, "two actual produced caster models exist");

test("legacy appearances keep their exact normalized shape when no skin was selected", () => {
  const raw = fixture().appearance;
  const expected = api.normalizeHunterAppearanceV146(raw);
  assert.equal(Object.hasOwn(expected, "weaponSkinsV5"), false);
  assert.deepEqual(api.normalizeHunterAppearanceV146({ ...raw, weaponSkinsV5: {} }), expected);
  assert.deepEqual(api.normalizeHunterAppearanceV146({ ...raw, weaponSkinsV5: { sword: "nonexistent-skin" } }), expected);
  assert.equal(api.normalizeHunterWeaponSkinsV5([]), undefined);
  const nullChoice = api.normalizeHunterAppearanceV146({ ...raw, weaponSkinsV5: { sword: null } });
  assert.equal(nullChoice.weaponSkinsV5.sword, null);
});

test("normalization admits only known equipment and skin IDs while retaining explicit original", () => {
  const raw = JSON.parse('{"sword":"field-patina","plasma-caster":null,"smart-disc":"tempered-steel","netgun":"clan-ochre","motion-sensor":"clan-ochre","invented":"field-patina","wristblades":42,"__proto__":"clan-ochre"}');
  assert.deepEqual(api.normalizeHunterWeaponSkinsV5(raw), {
    sword: "field-patina", "plasma-caster": null, "smart-disc": "tempered-steel", netgun: "clan-ochre",
  });
  assert.equal(api.hunterWeaponSkinV5("Obsidian"), null, "a PHG reference is not invented as an imported skin");
  assert.ok(api.HUNTER_WEAPON_SKINS_V5.every(skin => skin.provenance === "la-longue-chasse-original"));
});

test("choosing a finish never changes the weapon model, source, animation registration or combat profile", () => {
  const save = fixture();
  save.appearance.producedArsenalSelections = { "plasma-caster": casters[0].id };
  const model = api.selectedProducedArsenal(save.appearance, "plasma-caster");
  const visual = structuredClone(api.producedArsenalEntryVisual(model));
  const profile = api.resolveWeaponModelGameplay("plasma-caster", model.id);
  const weapon = JSON.stringify(api.WEAPON_BY_ID["plasma-caster"]);
  const loadout = JSON.stringify(save.loadout), before = JSON.stringify(save.appearance);
  for (const skin of api.HUNTER_WEAPON_SKINS_V5) {
    const changed = api.selectHunterWeaponSkinV5(save.appearance, "plasma-caster", skin.id);
    assert.equal(api.selectedProducedArsenal(changed, "plasma-caster"), model);
    assert.deepEqual(api.producedArsenalEntryVisual(model), visual);
    assert.deepEqual(api.resolveWeaponModelGameplay("plasma-caster", model.id), profile);
    assert.equal(JSON.stringify(api.WEAPON_BY_ID["plasma-caster"]), weapon);
    assert.deepEqual(changed.producedArsenalSelections, save.appearance.producedArsenalSelections);
    assert.notEqual(api.hunterAppearanceVisualKeyV3(changed), api.hunterAppearanceVisualKeyV3(save.appearance));
  }
  assert.equal(JSON.stringify(save.loadout), loadout);
  assert.equal(JSON.stringify(save.appearance), before, "selection is immutable");
  const legacy = fixture().appearance;
  assert.equal(api.selectedProducedArsenal(api.selectHunterWeaponSkinV5(legacy, "plasma-caster", "clan-ochre"), "plasma-caster"), null,
    "a finish does not silently equip a produced cannon over legacy native art");
});

test("manual colors and light remain authoritative; original and inheritance remove only the extra skin", () => {
  const appearance = api.selectHunterWeaponSkinV5(fixture().appearance, "plasma-caster", "field-patina");
  const manual = { ...colors("#aabbcc", null, "#ddeeff"), light: "#11ff88", finish: "polished" };
  const result = api.weaponSkinZoneColorsV5(appearance, "plasma-caster", manual);
  assert.equal(result.primary, "#aabbcc");
  assert.equal(result.accent, "#ddeeff");
  assert.equal(result.secondary, api.hunterWeaponSkinV5("field-patina").colors.secondary);
  assert.equal(result.light, "#11ff88");
  assert.equal(result.finish, "polished");
  const original = api.selectHunterWeaponSkinV5(appearance, "plasma-caster", null);
  assert.equal(api.resolveHunterWeaponSkinV5(original, "plasma-caster").mode, "original");
  assert.equal(api.weaponSkinZoneColorsV5(original, "plasma-caster", manual), manual);
  assert.equal(api.weaponSkinZoneColorsV5(original, "plasma-caster", null), null);
  const inherited = api.inheritHunterWeaponSkinV5(original, "plasma-caster");
  assert.equal(api.resolveHunterWeaponSkinV5(inherited, "plasma-caster").mode, "inherited");
  assert.equal(Object.hasOwn(inherited, "weaponSkinsV5"), false);
});

test("all 17 camera plans carry the same selected weapon finish and existing model IDs", () => {
  const save = fixture();
  const appearance = api.selectHunterWeaponSkinV5({ ...save.appearance,
    producedArsenalSelections: { "plasma-caster": casters[0].id } }, "plasma-caster", "clan-ochre");
  const choices = api.captureHunterAppearanceChoicesV3(appearance, save.loadout, { identity: save.appearanceIdentityV3 });
  const canonical = JSON.stringify(choices);
  for (const view of api.HUNTER_APPEARANCE_VIEWS_V3) {
    const plan = api.resolveHunterAppearanceViewV3({ choices, view, pieces: [], registry: { version: 1, assets: [] } });
    assert.equal(plan.choices, choices);
    assert.equal(JSON.stringify(plan.choices), canonical);
    assert.equal(plan.choices.appearance.weaponSkinsV5["plasma-caster"], "clan-ochre");
    assert.equal(plan.choices.appearance.producedArsenalSelections["plasma-caster"], casters[0].id);
  }
});

test("produced models use their real inventory binding and never tint effects or unrelated gear", () => {
  const a = fixture().appearance;
  a.weaponSkinsV5 = { "plasma-caster": "clan-ochre", wristblades: "tempered-steel", netgun: "field-patina" };
  const casterVisual = api.producedArsenalEntryVisual(casters[0]);
  const actual = api.producedArsenalZoneColors(a, casterVisual);
  assert.deepEqual(actual, api.hunterWeaponSkinV5("clan-ochre").colors);
  assert.deepEqual(api.producedArsenalZoneColors(a, api.producedArsenalEntryVisual(casters[1])), actual);
  const blades = api.PRODUCED_ARSENAL.find(entry => entry.binding.id === "wristblades");
  assert.deepEqual(api.producedArsenalZoneColors(a, api.producedArsenalEntryVisual(blades)), api.hunterWeaponSkinV5("tempered-steel").colors);
  const netgun = api.PRODUCED_ARSENAL.find(entry => entry.binding.id === "netgun");
  assert.ok(netgun);
  assert.deepEqual(api.producedArsenalZoneColors(a, api.producedArsenalEntryVisual(netgun)), api.hunterWeaponSkinV5("field-patina").colors);
  const unrelated = api.PRODUCED_ARSENAL.find(entry => entry.binding.id === "wolf-cleaner");
  assert.ok(unrelated);
  assert.equal(api.producedArsenalZoneColors(a, api.producedArsenalEntryVisual(unrelated)), null);
  const effect = api.PRODUCED_ARSENAL.flatMap(entry => entry.visuals).find(visual => visual.role === "effect");
  assert.ok(effect);
  assert.equal(api.producedArsenalZoneColors(a, effect), null);
  assert.equal(api.producedArsenalZoneColors(a, { id: "unknown-asset", role: "main" }), null);
});

test("native caster articulation overrides only its primary while retaining skin and manual zones", () => {
  const a = api.selectHunterWeaponSkinV5(fixture().appearance, "plasma-caster", "clan-ochre");
  a.piecesV146 = { caster: colors(null, "#123456") };
  a.assembliesV188 = { caster: { colors: { cannon: "#abcdef" } } };
  const cannon = api.casterZoneColorsV188(a, "caster-cannon");
  assert.equal(cannon.primary, "#abcdef");
  assert.equal(cannon.secondary, "#123456");
  assert.equal(cannon.accent, api.hunterWeaponSkinV5("clan-ochre").colors.accent);
  const mount = api.casterZoneColorsV188(a, "caster-mount");
  assert.equal(mount.primary, api.hunterWeaponSkinV5("clan-ochre").colors.primary);
  const articulationOnly = { ...a, assembliesV188: { caster: { colors: { articulation: "#abcdef" } } } };
  const wholeProduced = api.producedArsenalZoneColors(articulationOnly, api.producedArsenalEntryVisual(casters[0]));
  assert.equal(wholeProduced.primary, api.hunterWeaponSkinV5("clan-ochre").colors.primary,
    "native articulation does not recolor the monobloc model");
  assert.deepEqual(api.producedArsenalZoneColors(a, api.producedArsenalEntryVisual(casters[0])), cannon,
    "the monobloc takes the cannon pigment over the retained skin and manual zones");
});

test("an explicit finish without pigment remains stronger than the skin default finish", () => {
  const a = api.selectHunterWeaponSkinV5(fixture().appearance, "plasma-caster", "field-patina");
  a.piecesV146 = { caster: { ...colors(null), finish: "polished", light: "#11ff88" } };
  const actual = api.producedArsenalZoneColors(a, api.producedArsenalEntryVisual(casters[0]));
  assert.equal(actual.primary, api.hunterWeaponSkinV5("field-patina").colors.primary);
  assert.equal(actual.finish, "polished");
  assert.equal(actual.light, "#11ff88");
  const noSkin = api.inheritHunterWeaponSkinV5(a, "plasma-caster");
  assert.equal(api.producedArsenalZoneColors(noSkin, api.producedArsenalEntryVisual(casters[0])), null,
    "the historical no-pigment behavior stays unchanged when no skin is applied");
});

test("save storage and portable import retain finish IDs, explicit originals and actor identity", () => {
  const save = fixture();
  save.appearance = api.selectHunterWeaponSkinV5(save.appearance, "plasma-caster", "clan-ochre");
  save.appearance = api.selectHunterWeaponSkinV5(save.appearance, "wristblades", null);
  save.appearance.producedArsenalSelections = { "plasma-caster": casters[0].id };
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key), clear: () => values.clear(), key: index => [...values.keys()][index] ?? null,
    get length() { return values.size; } };
  const written = api.writeSaveWithStatus(save, storage, "weapon-finish-test");
  assert.equal(written.persisted, true);
  const loaded = api.loadSaveWithStatus(storage, "weapon-finish-test");
  assert.equal(loaded.loaded, true);
  const portable = api.parseSaveImport(api.exportSave(loaded.save));
  assert.ok(portable.save);
  for (const copy of [loaded.save, portable.save]) {
    assert.deepEqual(copy.appearance.weaponSkinsV5, { "plasma-caster": "clan-ochre", wristblades: null });
    assert.deepEqual(copy.appearance.producedArsenalSelections, save.appearance.producedArsenalSelections);
    assert.deepEqual(copy.appearanceIdentityV3, save.appearanceIdentityV3);
    assert.deepEqual(copy.loadout, save.loadout);
  }
});

test("outfit assignment and mission departure retain their own finish snapshot", () => {
  const save = fixture();
  const baseLook = api.selectHunterWeaponSkinV5(save.appearance, "plasma-caster", "tempered-steel");
  const wornLook = api.selectHunterWeaponSkinV5(save.appearance, "plasma-caster", "field-patina");
  let custom = api.saveOutfitV146(api.emptyCustomizationV146(), 1, "Finition de campagne", wornLook, NOW);
  custom = api.assignModeOutfitV146(custom, "campaign", 1);
  const dressed = api.normalizeSave({ ...save, appearance: baseLook, customizationV146: custom });
  const rendered = present(dressed);
  assert.equal(rendered.appearance.weaponSkinsV5["plasma-caster"], "field-patina");
  const departed = api.captureHunterAppearanceForDepartureV3(dressed, "campaign", api.normalizeHunterAppearanceV146);
  dressed.customizationV146.outfits[1].appearance.weaponSkinsV5["plasma-caster"] = "clan-ochre";
  assert.equal(departed.appearance.weaponSkinsV5["plasma-caster"], "field-patina");
  assert.equal(present(dressed).appearance.weaponSkinsV5["plasma-caster"], "clan-ochre");
  assert.notEqual(present(dressed).visualKey, rendered.visualKey);
  assert.deepEqual(present(dressed).identity, rendered.identity);
  assert.equal(dressed.appearance.weaponSkinsV5["plasma-caster"], "tempered-steel");
});

test("two actors using the same weapon image do not share mutable skin results", () => {
  const first = fixture("one"), second = fixture("two");
  first.appearance = api.selectHunterWeaponSkinV5(first.appearance, "plasma-caster", "field-patina");
  second.appearance = api.selectHunterWeaponSkinV5(second.appearance, "plasma-caster", "clan-ochre");
  const visual = api.producedArsenalEntryVisual(casters[0]);
  const one = api.producedArsenalZoneColors(first.appearance, visual);
  const two = api.producedArsenalZoneColors(second.appearance, visual);
  assert.notDeepEqual(one, two);
  one.primary = "#ffffff";
  assert.equal(api.producedArsenalZoneColors(first.appearance, visual).primary, api.hunterWeaponSkinV5("field-patina").colors.primary);
  assert.equal(two.primary, api.hunterWeaponSkinV5("clan-ochre").colors.primary);
  assert.notEqual(first.appearanceIdentityV3.actorInstanceId, second.appearanceIdentityV3.actorInstanceId);
});

test("the multiplayer appearance packet preserves selected skins and rejects forged skin IDs", () => {
  const save = fixture();
  save.appearance = api.selectHunterWeaponSkinV5(save.appearance, "plasma-caster", "clan-ochre");
  save.appearance = api.selectHunterWeaponSkinV5(save.appearance, "wristblades", null);
  save.appearance.producedArsenalSelections = { "plasma-caster": casters[0].id };
  const profile = api.buildIslesHunterAppearanceV269({ appearance: save.appearance, loadout: save.loadout });
  assert.ok(profile);
  assert.deepEqual(profile.appearance.weaponSkinsV5, save.appearance.weaponSkinsV5);
  assert.deepEqual(profile.appearance.producedArsenalSelections, save.appearance.producedArsenalSelections);
  const packet = { v: 1, session: "skins-test-session", revision: 1, profile };
  const received = api.parseIslesAppearancePacketV269(JSON.parse(JSON.stringify(packet)));
  assert.ok(received);
  assert.deepEqual(received.profile.appearance.weaponSkinsV5, save.appearance.weaponSkinsV5);
  const bad = structuredClone(packet);
  bad.profile.appearance.weaponSkinsV5["plasma-caster"] = "forged-external-skin";
  assert.equal(api.parseIslesAppearancePacketV269(bad), null);
  assert.equal(Object.hasOwn(received.profile, "inventory"), false);
});

test("the existing outfit share code includes original weapon finishes without granting locked materials", () => {
  const appearance = api.selectHunterWeaponSkinV5(fixture().appearance, "smart-disc", "tempered-steel");
  appearance.weaponSkinsV5.wristblades = null;
  appearance.piecesV146 = { weapons: { ...colors(null), finish: "gold" } };
  const shared = api.encodeOutfitShareCodeV146(appearance);
  const decoded = api.decodeOutfitShareCodeV146(shared, api.normalizeHunterAppearanceV146, []);
  assert.equal(decoded.ok, true);
  assert.deepEqual(decoded.appearance.weaponSkinsV5, appearance.weaponSkinsV5);
  assert.notEqual(decoded.appearance.piecesV146.weapons?.finish, "gold");
  assert.ok(decoded.replaced.includes("material:gold"));
});

test("a linked carried cannon inherits its real weapon skin while local custom and original retain priority", () => {
  const part = api.USER_HUNTER_PARTS.find(item => item.carriedWeaponEntryId && item.slot === "chest-accent");
  assert.ok(part, "the Narin carried cannon is an actual independent equipment cutout");
  const a = api.selectHunterWeaponSkinV5(fixture().appearance, "plasma-caster", "clan-ochre");
  a.userVariant = { variantId: part.variantId, partOverrides: {} };
  a.chromaticsV113 = { ...a.chromaticsV113, armorHex: "#2244bb" };
  const inherited = api.userHunterColorDescriptor(a, part);
  assert.equal(inherited.piece, "caster");
  assert.equal(inherited.colors.primary, api.hunterWeaponSkinV5("clan-ochre").colors.primary);
  a.piecesV146 = { caster: colors("#8822aa") };
  assert.equal(api.userHunterColorDescriptor(a, part).colors.primary, "#8822aa");
  a.userVariant.slotColors = { [part.slot]: { primary: "#aa2211", secondary: null, accent: null } };
  const local = api.userHunterColorDescriptor(a, part);
  assert.equal(local.mode, "custom");
  assert.deepEqual(local.colors, colors("#aa2211"));
  assert.equal(local.chromatics.armorHex, null);
  a.userVariant.slotColors[part.slot] = null;
  const original = api.userHunterColorDescriptor(a, part);
  assert.equal(original.mode, "original");
  assert.equal(original.colors, null);
  assert.equal(original.chromatics, undefined);
});

test("weapon skins never spread to an unlinked body or decorative part of a user character", () => {
  const base = fixture().appearance;
  const skinned = api.selectHunterWeaponSkinV5(base, "plasma-caster", "clan-ochre");
  for (const slot of ["head", "torso", "backpack", "chest-accent"]) {
    const part = api.USER_HUNTER_PARTS.find(item => item.slot === slot && !item.carriedWeaponEntryId);
    assert.ok(part);
    assert.deepEqual(api.userHunterColorDescriptor(skinned, part), api.userHunterColorDescriptor(base, part));
  }
  const part = api.USER_HUNTER_PARTS.find(item => item.carriedWeaponEntryId);
  const unknown = { ...part, carriedWeaponEntryId: "unknown-cannon-model" };
  assert.deepEqual(api.userHunterColorDescriptor(skinned, unknown), api.userHunterColorDescriptor(base, unknown),
    "an unregistered carried model is not silently assigned the plasma skin");
});
