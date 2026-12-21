import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const outputDirectory = await mkdtemp(join(tmpdir(), "yautja-hunter-identity-v3-"));
const outputFile = join(outputDirectory, "identity-fixture.mjs");
after(() => rm(outputDirectory, { recursive: true, force: true }));
await build({
  stdin: { contents: [
    'export * from "./app/game/systems/hunterAppearanceIdentityV3.ts";',
    'export { defaultSave, normalizeSave, normalizeHunterAppearanceV146, writeSaveWithStatus, loadSaveWithStatus, exportSave, parseSaveImport } from "./app/game/save.ts";',
    'export { emptyCustomizationV146, saveOutfitV146, assignModeOutfitV146 } from "./app/game/systems/hunterCustomizationV146.ts";',
    'export { USER_HUNTER_VARIANTS } from "./app/game/userHunterVariants.ts";',
    'export { FERAL_BACKPACK_V253, selectFeralBackpackV253, clearFeralBackpackV253, feralBackpackAssetsV253, feralBackpackV253 } from "./app/game/hunterFeralBackpackV253.ts";',
    'export { GOLDEN_ANGEL_SCABBARD_V252, selectGoldenAngelScabbardV252, goldenAngelScabbardAssetsV252, goldenAngelScabbardV252 } from "./app/game/hunterGoldenAngelScabbardV252.ts";',
    'export { PRODUCED_ARSENAL } from "./app/game/producedArsenal.ts";',
    'export { producedBodyStudiesFor } from "./app/game/producedBodyStudies.ts";',
    'export { solveHunterRig } from "./app/game/hunterRig.ts";',
  ].join("\n"), loader: "ts", resolveDir: root },
  bundle: true, outfile: outputFile, platform: "node", format: "esm", logLevel: "silent",
});
// Import one file instead of retaining multiple full text/base64 copies of the
// real save graph. This remains the production code, without stubbed imports.
const api = await import(pathToFileURL(outputFile).href);
const OWNER = "2026-12-11T09:00:00.000Z";
const fixture = (seed = "first") => api.defaultSave(OWNER, api.createHunterAppearanceIdentityV3(seed));
const resolve = (save, mode = "campaign") => api.resolveHunterPresentationV3(save, mode, api.normalizeHunterAppearanceV146);
const key = (appearance, loadout, options) => api.hunterAppearanceVisualKeyV3(appearance, loadout, options);
function storage() {
  const values = new Map();
  return { values, getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key), clear: () => values.clear(), key: index => [...values.keys()][index] ?? null,
    get length() { return values.size; } };
}

test("new actors have distinct instance and profile IDs even with identical creation time and look", () => {
  const first = api.defaultSave(OWNER), second = api.defaultSave(OWNER);
  assert.notEqual(first.appearanceIdentityV3.actorInstanceId, second.appearanceIdentityV3.actorInstanceId);
  assert.notEqual(first.appearanceIdentityV3.appearanceProfileId, second.appearanceIdentityV3.appearanceProfileId);
  assert.notEqual(first.appearanceIdentityV3.actorInstanceId, first.appearanceIdentityV3.appearanceProfileId);
  assert.deepEqual(first.appearance, second.appearance);
  assert.equal(resolve(first).visualKey, resolve(second).visualKey, "identical art can share a content cache without sharing mutable actor state");
  const before = JSON.stringify(second);
  first.appearance = { ...first.appearance, piecesV146: { chest: { primary: "#1133aa" } } };
  assert.equal(JSON.stringify(second), before);
  assert.notEqual(resolve(first).visualKey, resolve(second).visualKey);
});

test("legacy migration is deterministic, read-only and never requests randomness", () => {
  const legacy = fixture();
  delete legacy.appearanceIdentityV3;
  legacy.profile.honor = 83;
  legacy.appearance.piecesV146 = { chest: { primary: "#1155aa" } };
  const before = JSON.stringify(legacy), cryptoDescriptor = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  Object.defineProperty(globalThis, "crypto", { configurable: true, value: {
    randomUUID() { throw new Error("a save read must not mint a UUID"); },
    getRandomValues() { throw new Error("a save read must not request entropy"); },
  } });
  try {
    const first = api.normalizeSave(legacy);
    const later = api.normalizeSave({ ...legacy, updatedAt: "2027-01-02T00:00:00.000Z" });
    const recolored = api.normalizeSave({ ...legacy, appearance: { ...legacy.appearance, armorTintId: "obsidian" } });
    assert.deepEqual(first.appearanceIdentityV3, later.appearanceIdentityV3);
    assert.deepEqual(first.appearanceIdentityV3, recolored.appearanceIdentityV3);
    assert.equal(first.profile.honor, 83);
    assert.deepEqual(first.appearance.piecesV146, api.normalizeHunterAppearanceV146(legacy.appearance).piecesV146);
    // Another owner date is another campaign: its planetary clock belongs to
    // the original owner, so main's ownership check must not see it here.
    const otherOwner = { ...legacy };
    delete otherOwner.planetaryClockV1;
    assert.notEqual(first.appearanceIdentityV3.actorInstanceId,
      api.normalizeSave({ ...otherOwner, createdAt: "2026-12-11T09:00:01.000Z" }).appearanceIdentityV3.actorInstanceId);
    const imported = api.parseSaveImport(api.exportSave(legacy));
    assert.ok(imported.save);
    assert.deepEqual(imported.save.appearanceIdentityV3, first.appearanceIdentityV3);
    assert.equal(JSON.stringify(legacy), before);
  } finally {
    if (cryptoDescriptor) Object.defineProperty(globalThis, "crypto", cryptoDescriptor);
    else delete globalThis.crypto;
  }
});

test("save V14 migrates a V13 campaign to its deterministic owner identity and keeps an existing one", () => {
  assert.equal(api.defaultSave(OWNER).version, 14);
  const v13 = fixture();
  delete v13.appearanceIdentityV3;
  v13.version = 13;
  const migrated = api.normalizeSave(v13);
  assert.equal(migrated.version, 14);
  assert.deepEqual(migrated.appearanceIdentityV3, api.normalizeHunterAppearanceIdentityV3(undefined, OWNER));
  assert.deepEqual(api.normalizeSave(v13).appearanceIdentityV3, migrated.appearanceIdentityV3, "the migration is repeatable");
  const kept = fixture("kept");
  const v13WithIdentity = { ...kept, version: 13 };
  assert.deepEqual(api.normalizeSave(v13WithIdentity).appearanceIdentityV3, kept.appearanceIdentityV3);
  assert.equal(api.normalizeSave({ ...kept, version: 15 }).appearanceIdentityV3.actorInstanceId === kept.appearanceIdentityV3.actorInstanceId, false,
    "a save from a newer build is never reinterpreted as this campaign");
});

test("write, reload and portable import retain identity, exact local null overrides and the visual revision", () => {
  const save = fixture(), variant = api.USER_HUNTER_VARIANTS[0];
  save.appearance = { ...save.appearance, presetId: "custom", userVariant: {
    variantId: variant.id, partOverrides: { mask: null }, slotColors: { chest: null, dreads: { primary: "#172b54" } },
  }, piecesV146: { chest: { primary: "#ca4422" } } };
  const original = resolve(save), disk = storage();
  const written = api.writeSaveWithStatus(save, disk, "identity-test");
  assert.equal(written.persisted, true);
  const loaded = api.loadSaveWithStatus(disk, "identity-test");
  assert.equal(loaded.loaded, true);
  assert.deepEqual(loaded.save.appearanceIdentityV3, save.appearanceIdentityV3);
  assert.equal(loaded.save.appearance.userVariant.slotColors.chest, null);
  assert.equal(loaded.save.appearance.userVariant.partOverrides.mask, null);
  assert.equal(resolve(loaded.save).visualKey, original.visualKey);
  assert.equal(resolve(loaded.save).visualSignature, original.visualSignature);
  const imported = api.parseSaveImport(api.exportSave(loaded.save));
  assert.ok(imported.save);
  assert.deepEqual(imported.save.appearanceIdentityV3, original.identity);
  assert.equal(resolve(imported.save).visualKey, original.visualKey);
});

test("camera, pose, timestamps and account progress cannot change an actor's profile or appearance key", () => {
  const save = fixture(), original = resolve(save), before = JSON.stringify(save);
  for (const view of ["SR", "SL", "F", "B", "T", "T25", "FPS-HANDS", "FPS-ENEMY"]) {
    const presentation = resolve({ ...save, view, pose: "attack", updatedAt: "2029-01-01T00:00:00.000Z",
      profile: { ...save.profile, hunterName: "Autre libellé", honor: 500 } });
    assert.deepEqual(presentation.identity, original.identity, view);
    assert.equal(presentation.visualKey, original.visualKey, view);
    assert.equal(presentation.visualSignature, original.visualSignature, view);
  }
  assert.equal(JSON.stringify(save), before);
});

test("pigment, part, actual equipment and worn surface changes invalidate content without replacing actor IDs", () => {
  const save = fixture(), original = resolve(save);
  for (const appearance of [
    { ...save.appearance, piecesV146: { chest: { primary: "#00cc88" } } },
    { ...save.appearance, lightsV146: { plasma: "#aa33ee" } },
    { ...save.appearance, biomaskId: null },
    { ...save.appearance, userVariant: { variantId: api.USER_HUNTER_VARIANTS[0].id, partOverrides: {} } },
  ]) {
    const changed = resolve({ ...save, appearance });
    assert.deepEqual(changed.identity, original.identity);
    assert.notEqual(changed.visualKey, original.visualKey);
    assert.notEqual(changed.visualSignature, original.visualSignature);
  }
  const equipped = resolve({ ...save, loadout: { ...save.loadout, weaponIds: ["wristblades", "plasma-caster"] } });
  assert.deepEqual(equipped.identity, original.identity);
  assert.notEqual(equipped.visualKey, original.visualKey);
  assert.notEqual(key(original.appearance, save.loadout, { gauntletVariantId: "classic" }),
    key(original.appearance, save.loadout, { gauntletVariantId: "elder" }));
  assert.notEqual(key(original.appearance, save.loadout, { heavyWearV146: { chest: 1 } }),
    key(original.appearance, save.loadout, { heavyWearV146: { chest: 2 } }));
});

test("canonical keys ignore object ordering while retaining array order and explicit null inheritance choices", () => {
  const a = { userVariant: { variantId: "fixture", partOverrides: { mask: null, chest: "plate-1" },
    slotColors: { chest: { primary: "#113355", accent: "#aa8844" }, mask: null } } };
  const b = { userVariant: { slotColors: { mask: null, chest: { accent: "#aa8844", primary: "#113355" } },
    partOverrides: { chest: "plate-1", mask: null }, variantId: "fixture" } };
  assert.equal(key(a), key(b));
  assert.notEqual(key(a), key({ userVariant: { ...a.userVariant, slotColors: { chest: a.userVariant.slotColors.chest } } }));
  assert.notEqual(key(a), key({ userVariant: { ...a.userVariant, partOverrides: { chest: "plate-1" } } }));
  assert.notEqual(key(a, { weaponIds: ["a", "b"] }), key(a, { weaponIds: ["b", "a"] }));
  assert.equal(JSON.parse(key(a)).appearance.userVariant.slotColors.mask, null);
});

test("the resolved outfit slot owns its profile across modes; explicit outfit snapshots keep their priority", () => {
  const save = fixture(), main = resolve(save);
  let custom = api.emptyCustomizationV146();
  const campaignLook = { ...save.appearance, biomaskId: null, piecesV146: { chest: { primary: "#1155bb" } } };
  const pitLook = { ...save.appearance, piecesV146: { chest: { primary: "#bb5511" } } };
  custom = api.saveOutfitV146(custom, 2, "Campagne", campaignLook, OWNER);
  custom = api.saveOutfitV146(custom, 5, "Arène", pitLook, OWNER);
  custom = api.assignModeOutfitV146(custom, "campaign", 2);
  const assigned = { ...save, customizationV146: custom }, before = JSON.stringify(assigned);
  const campaign = resolve(assigned), inheritedPit = resolve(assigned, "pit"), inheritedMulti = resolve(assigned, "multiplayer");
  assert.equal(campaign.outfitSlot, 2);
  assert.equal(campaign.appearanceSource, "campaign-outfit");
  assert.deepEqual(campaign.identity, inheritedPit.identity);
  assert.deepEqual(campaign.identity, inheritedMulti.identity);
  assert.equal(campaign.visualKey, inheritedPit.visualKey);
  assert.equal(campaign.identity.actorInstanceId, main.identity.actorInstanceId);
  assert.notEqual(campaign.identity.appearanceProfileId, main.identity.appearanceProfileId);
  const ownSame = resolve({ ...assigned, customizationV146: api.assignModeOutfitV146(custom, "pit", 2) }, "pit");
  assert.equal(ownSame.appearanceSource, "mode-outfit");
  assert.deepEqual(ownSame.identity, campaign.identity, "the same slot keeps its ID even with an explicit mode assignment");
  const ownOther = resolve({ ...assigned, customizationV146: api.assignModeOutfitV146(custom, "pit", 5) }, "pit");
  assert.equal(ownOther.outfitSlot, 5);
  assert.notEqual(ownOther.identity.appearanceProfileId, campaign.identity.appearanceProfileId);
  assert.equal(ownOther.identity.actorInstanceId, campaign.identity.actorInstanceId);
  const editedBase = resolve({ ...assigned, appearance: { ...save.appearance, armorTintId: "obsidian" } }, "pit");
  assert.deepEqual(editedBase.identity, inheritedPit.identity);
  assert.equal(editedBase.visualKey, inheritedPit.visualKey, "editing the base does not overwrite a saved outfit");
  const renamed = api.saveOutfitV146(custom, 2, "Renommée", campaignLook, "2027-01-01T00:00:00.000Z");
  const afterRename = resolve({ ...assigned, customizationV146: renamed });
  assert.deepEqual(afterRename.identity, campaign.identity);
  assert.equal(afterRename.visualKey, campaign.visualKey);
  assert.equal(JSON.stringify(assigned), before);
});

test("unchanged presentations keep appearance references so parent renders do not restart gameplay", () => {
  const save = fixture(), first = resolve(save);
  assert.equal(first.appearance, save.appearance, "the campaign's actual appearance object remains authoritative");
  assert.equal(resolve(save).appearance, first.appearance);
  assert.equal(resolve({ ...save, updatedAt: "2027-01-01T00:00:00.000Z" }).appearance, first.appearance);
  assert.equal(resolve(save, "pit").appearance, first.appearance);
  const look = { ...save.appearance, biomaskId: null };
  let custom = api.saveOutfitV146(api.emptyCustomizationV146(), 1, "Stable", look, OWNER);
  custom = api.assignModeOutfitV146(custom, "campaign", 1);
  const assigned = { ...save, customizationV146: custom }, outfit = resolve(assigned);
  assert.equal(resolve(assigned).appearance, outfit.appearance);
  assert.equal(resolve({ ...assigned, profile: { ...save.profile, honor: 500 } }).appearance, outfit.appearance);
  assert.equal(resolve(assigned, "pit").appearance, outfit.appearance, "the same outfit snapshot shares its normalization across modes");
  assert.equal(resolve(assigned, "multiplayer").appearance, outfit.appearance);
  const replaced = api.saveOutfitV146(custom, 1, "Edited", { ...look, biomaskId: "jungle" }, OWNER);
  const changed = resolve({ ...save, customizationV146: replaced });
  assert.notEqual(changed.appearance, outfit.appearance);
  assert.deepEqual(changed.identity, outfit.identity);
});

test("normalization cache observes actual snapshot edits and never crosses normalizer rules", () => {
  const save = fixture();
  let custom = api.saveOutfitV146(api.emptyCustomizationV146(), 0, "Editable fixture", save.appearance, OWNER);
  custom = api.assignModeOutfitV146(custom, "campaign", 0);
  const assigned = { ...save, customizationV146: custom }, before = resolve(assigned);
  // Runtime updates normally replace objects; imported/test snapshots may not.
  custom.outfits[0].appearance.biomaskId = null;
  const changed = resolve(assigned);
  assert.notEqual(changed.appearance, before.appearance);
  assert.notEqual(changed.visualKey, before.visualKey);
  assert.equal(changed.appearance.biomaskId, null);
  assert.equal(resolve(assigned).appearance, changed.appearance);
  const alternativeNormalizer = raw => ({ ...api.normalizeHunterAppearanceV146(raw), dreadTintId: "umber" });
  const alternative = api.resolveHunterPresentationV3(assigned, "campaign", alternativeNormalizer);
  assert.notEqual(alternative.appearance, changed.appearance);
  assert.equal(alternative.appearance.dreadTintId, "umber");
  assert.equal(resolve(assigned).appearance, changed.appearance);
});

test("selecting or removing the real Feral backpack changes the complete visual key, not the actor or camera identity", () => {
  const save = fixture();
  save.appearance = api.normalizeHunterAppearanceV146({ ...save.appearance, presetId: "custom" });
  const original = resolve(save), spec = api.FERAL_BACKPACK_V253;
  const selectedAppearance = api.selectFeralBackpackV253(save.appearance, spec.referenceId);
  const selected = resolve({ ...save, appearance: selectedAppearance });
  assert.equal(original.appearance.presetId, selected.appearance.presetId, "only the real backpack selector changes");
  assert.deepEqual(api.feralBackpackAssetsV253(original.appearance), []);
  assert.deepEqual(api.feralBackpackAssetsV253(selected.appearance).map(asset => asset.id), [spec.source.assetId]);
  assert.notEqual(selected.visualKey, original.visualKey, "the source loaded by the production renderer must invalidate the full content key");
  assert.equal(JSON.parse(selected.visualKey).appearance.officialSelectionsV181.dos, spec.referenceId);
  assert.deepEqual(selected.identity, original.identity);
  for (const facing of [-1, 1]) {
    const frame = api.solveHunterRig({ pose: "idle", facing });
    assert.equal(api.feralBackpackV253(original.appearance, frame), null);
    const layer = api.feralBackpackV253(selected.appearance, frame);
    assert.ok(layer);
    assert.equal(layer.visual.id, spec.source.assetId);
    assert.equal(layer.visual.src, spec.source.src);
    assert.equal(layer.ownerBone, "torso");
    assert.equal(resolve({ ...save, appearance: selectedAppearance, facing }).visualKey, selected.visualKey,
      "camera orientation belongs to the layer transform, not the shared appearance key");
  }
  const removed = resolve({ ...save, appearance: api.clearFeralBackpackV253(selectedAppearance) });
  assert.deepEqual(api.feralBackpackAssetsV253(removed.appearance), []);
  assert.notEqual(removed.visualKey, selected.visualKey);
  assert.equal(removed.visualKey, original.visualKey);
  assert.deepEqual(removed.identity, original.identity);
});

test("a cached outfit observes V181 backpack edits and removals while a captured departure keeps its original layer", () => {
  const save = fixture();
  const look = { ...save.appearance, presetId: "custom" };
  let custom = api.saveOutfitV146(api.emptyCustomizationV146(), 4, "Sac dorsal", look, OWNER);
  custom = api.assignModeOutfitV146(custom, "campaign", 4);
  save.customizationV146 = custom;
  const without = resolve(save), raw = custom.outfits[4].appearance;
  raw.officialSelectionsV181 = { dos: api.FERAL_BACKPACK_V253.referenceId };
  const equipped = resolve(save);
  assert.notEqual(equipped.appearance, without.appearance);
  assert.notEqual(equipped.visualKey, without.visualKey);
  assert.equal(resolve(save).appearance, equipped.appearance, "unchanged snapshots retain stable render references");
  assert.equal(resolve(save, "pit").appearance, equipped.appearance);
  assert.deepEqual(equipped.identity, without.identity);
  assert.equal(api.feralBackpackAssetsV253(equipped.appearance).length, 1);
  const departure = api.captureHunterAppearanceForDepartureV3(save, "campaign", api.normalizeHunterAppearanceV146);
  delete raw.officialSelectionsV181.dos;
  const removed = resolve(save);
  assert.notEqual(removed.appearance, equipped.appearance);
  assert.equal(removed.visualKey, without.visualKey);
  assert.deepEqual(api.feralBackpackAssetsV253(removed.appearance), []);
  assert.equal(api.feralBackpackAssetsV253(departure.appearance).length, 1);
  assert.equal(departure.visualKey, equipped.visualKey);
});

test("PHG references that choose distinct installed body-study images are retained in the visual key", () => {
  const save = fixture();
  const anatomy = { ...save.appearance, presetId: "custom", bodyMorphId: "huntress", bodyBuildIdV180: "balanced" };
  const valkyrie = resolve({ ...save, appearance: { ...anatomy, phgBodyReferenceIdV177: "valkyrie" } });
  const cleopatra = resolve({ ...save, appearance: { ...anatomy, phgBodyReferenceIdV177: "cleopatra" } });
  const valkyrieImages = api.producedBodyStudiesFor(valkyrie.appearance).flatMap(study => study.views.map(asset => asset.src));
  const cleopatraImages = api.producedBodyStudiesFor(cleopatra.appearance).flatMap(study => study.views.map(asset => asset.src));
  assert.ok(valkyrieImages.length > 0);
  assert.ok(cleopatraImages.length > 0);
  assert.notDeepEqual(valkyrieImages, cleopatraImages, "the production study resolver changes actual image sources at identical morph/build");
  assert.equal(valkyrie.appearance.bodyMorphId, cleopatra.appearance.bodyMorphId);
  assert.equal(valkyrie.appearance.bodyBuildIdV180, cleopatra.appearance.bodyBuildIdV180);
  assert.notEqual(valkyrie.visualKey, cleopatra.visualKey);
  assert.equal(JSON.parse(valkyrie.visualKey).appearance.phgBodyReferenceIdV177, "valkyrie");
  assert.equal(JSON.parse(cleopatra.visualKey).appearance.phgBodyReferenceIdV177, "cleopatra");
  assert.deepEqual(valkyrie.identity, cleopatra.identity);
});

test("Golden Angel rendering remains keyed by its actual sword model and equipped weapon, without a phantom scabbard", () => {
  const save = fixture(), spec = api.GOLDEN_ANGEL_SCABBARD_V252;
  const selected = api.selectGoldenAngelScabbardV252({ ...save.appearance, presetId: "custom" }, spec.referenceId);
  const otherSword = api.PRODUCED_ARSENAL.find(entry => entry.binding.kind === "weapon" && entry.binding.id === "sword" && entry.id !== spec.entryId);
  assert.ok(otherSword);
  const referenceOnly = { ...selected, producedArsenalSelections: { ...selected.producedArsenalSelections, sword: otherSword.id } };
  const swordKit = { ...save.loadout, weaponIds: ["wristblades", "sword"] };
  const noSwordKit = { ...save.loadout, weaponIds: ["wristblades", "combistick"] };
  const frame = api.solveHunterRig({ pose: "idle", facing: 1 });
  assert.deepEqual(referenceOnly.officialSelectionsV181, selected.officialSelectionsV181);
  assert.equal(api.goldenAngelScabbardV252(referenceOnly, swordKit.weaponIds, frame), null,
    "a remembered dorsal reference cannot equip the Golden Angel model");
  assert.deepEqual(api.goldenAngelScabbardAssetsV252(referenceOnly, swordKit.weaponIds), []);
  assert.equal(api.goldenAngelScabbardV252(selected, noSwordKit.weaponIds, frame), null,
    "a selected model cannot invent an equipped sword");
  const assembly = api.goldenAngelScabbardV252(selected, swordKit.weaponIds, frame);
  assert.ok(assembly);
  assert.equal(assembly.layers[0].visual.id, spec.sheath.assetId);
  assert.notEqual(key(selected, swordKit), key(referenceOnly, swordKit));
  assert.notEqual(key(selected, swordKit), key(selected, noSwordKit));
});

test("departure captures the worn outfit and equipment once, isolated from all later live edits", () => {
  const save = fixture();
  const wornLook = { ...save.appearance, biomaskId: null, piecesV146: { chest: { primary: "#114488" } } };
  let custom = api.saveOutfitV146(api.emptyCustomizationV146(), 3, "Au départ", wornLook, OWNER);
  custom = api.assignModeOutfitV146(custom, "campaign", 3);
  custom.heavyWear = { chest: 1 };
  save.customizationV146 = custom;
  const sourceBefore = JSON.stringify(save), resolved = resolve(save);
  const departure = api.captureHunterAppearanceForDepartureV3(save, "campaign", api.normalizeHunterAppearanceV146);
  assert.equal(JSON.stringify(save), sourceBefore, "capture writes nothing to the campaign");
  assert.deepEqual(departure.identity, resolved.identity);
  assert.equal(departure.identity.appearanceProfileId.endsWith(":outfit-3"), true);
  assert.equal(departure.appearance.biomaskId, null, "capture the worn outfit rather than the editable base profile");
  assert.equal(departure.visualKey, resolved.visualKey);
  assert.equal(departure.visualSignature, resolved.visualSignature);
  assert.notEqual(departure.appearance, resolved.appearance);
  assert.notEqual(departure.loadout, save.loadout);
  assert.notEqual(departure.heavyWearV146, custom.heavyWear);
  const capturedBytes = JSON.stringify(departure);

  // These changes happen after departure, including in-place array/map edits.
  save.appearance.dreadTintId = "umber";
  custom.outfits[3].appearance.biomaskId = "jungle";
  custom.outfits[3].appearance.piecesV146.chest.primary = "#ee9922";
  custom.modeOutfits.campaign = null;
  custom.heavyWear.chest = 3;
  save.loadout.weaponIds[0] = "smart-disc";
  save.loadout.gearIds[0] = "netgun";
  save.gauntletV134.equippedId = "city-hunter";
  save.appearanceIdentityV3 = api.createHunterAppearanceIdentityV3("a-different-live-actor");
  assert.equal(JSON.stringify(departure), capturedBytes);
  assert.notEqual(resolve(save).visualKey, departure.visualKey);
  assert.equal(departure.heavyWearV146.chest, 1);
  assert.equal(departure.appearance.piecesV146.chest.primary, "#114488");

  const arrival = JSON.parse(capturedBytes), hunt = JSON.parse(JSON.stringify(arrival));
  assert.deepEqual(arrival, departure, "all captured fields survive JSON persistence");
  assert.deepEqual(hunt.identity, departure.identity, "arrival and hunt keep the departure actor and outfit profile");
  assert.equal(hunt.visualKey, departure.visualKey);
  assert.equal(hunt.visualSignature, departure.visualSignature);
  assert.deepEqual(hunt.loadout, departure.loadout);
});

test("base-profile departure stays JSON-safe with absent optional wear and does not share nested paint data", () => {
  const save = fixture();
  save.appearance.piecesV146 = { chest: { primary: "#668833" } };
  const departure = api.captureHunterAppearanceForDepartureV3(save, "campaign", api.normalizeHunterAppearanceV146);
  assert.equal(Object.hasOwn(departure, "heavyWearV146"), false);
  assert.deepEqual(JSON.parse(JSON.stringify(departure)), departure);
  assert.deepEqual(departure.identity, save.appearanceIdentityV3);
  save.appearance.piecesV146.chest.primary = "#338866";
  assert.equal(departure.appearance.piecesV146.chest.primary, "#668833");
  departure.loadout.weaponIds[0] = "sword";
  assert.notEqual(save.loadout.weaponIds[0], "sword", "snapshot editing cannot edit the live loadout either");
});

test("malformed identity metadata repairs deterministically without changing appearance or campaign progress", () => {
  const save = fixture(), before = JSON.stringify(save.appearance);
  const broken = { ...save, appearanceIdentityV3: { version: 1, actorInstanceId: "jungle-hunter", appearanceProfileId: "../../mask.png" } };
  const first = api.normalizeSave(broken), second = api.normalizeSave(broken);
  assert.deepEqual(first.appearanceIdentityV3, second.appearanceIdentityV3);
  assert.match(first.appearanceIdentityV3.actorInstanceId, /^hunter-actor-v3:legacy-/);
  assert.deepEqual(first.appearance, api.normalizeHunterAppearanceV146(save.appearance));
  assert.deepEqual(first.missionProgress, save.missionProgress);
  assert.equal(JSON.stringify(save.appearance), before);
});
