import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: [
    'export * from "./app/game/userHunterVariants.ts";',
    'export * from "./app/game/hunterMorphologyAssetsV250.ts";',
    'export * from "./app/game/hunterMorphologyProfilesV185.ts";',
    'export * from "./app/game/hunterWorldMorphologyV1.ts";',
    'export * from "./app/game/hunterFeralBackpackV253.ts";',
    'export { PHG_BODY_REFERENCES_V177, applyPhgBodyReferenceV177 } from "./app/game/phgCustomizationReferencesV177.ts";',
    'export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";',
    'export { defaultSave, normalizeSave, normalizeHunterAppearanceV146, writeSaveWithStatus, loadSave } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022", jsx: "automatic",
  outfile: "body-identity-v253.cjs", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const clone = value => JSON.parse(JSON.stringify(value));
const base = () => m.normalizeSave(m.defaultSave("2026-12-09T00:00:00.000Z"));
const withoutAppearance = save => { const result = clone(save); delete result.appearance; return result; };
const store = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
};
const assassin = () => m.applyHunterMorphologyProfileV185(base().appearance, "assassin-upgrade-screen");
const nativeSuperReference = m.PHG_BODY_REFERENCES_V177.find(value => value.closestRuntimeMorph === "super");
assert(nativeSuperReference, "The native PHG Super reference used by the real normalizer must exist");

test("every installed whole-body selection drops unrelated Assassin and PHG identities without changing native controls or equipment", () => {
  const before = { ...assassin(), phgBodyReferenceIdV177: nativeSuperReference.id,
    producedArsenalSelections: { rifle: "fugitive-lab-rifle-neca" },
    piecesV146: { chest: { primary: "#456789", secondary: null, accent: null, light: null } } };
  const source = clone(before);
  assert.equal(m.hunterWorldMorphologyV1(before).heightScale, 1.46);
  for (const variant of m.USER_HUNTER_VARIANTS) {
    const selected = m.selectUserHunterVariant(before, variant.id);
    assert.equal(selected.userVariant.variantId, variant.id);
    assert.deepEqual(selected.userVariant.partOverrides, {});
    assert.equal(selected.bodyMorphId, "super", "historical native control is retained");
    const matches = variant.id === "observations-upgraded";
    assert.equal(selected.morphologyProfileIdV185, matches ? "assassin-upgrade-screen" : undefined, variant.id);
    assert.equal(selected.phgBodyReferenceIdV177, undefined, variant.id);
    for (const [key, value] of Object.entries(before)) {
      if (!["presetId", "morphologyProfileIdV185", "phgBodyReferenceIdV177", "userVariant"].includes(key)) assert.deepEqual(selected[key], value, key);
    }
    const world = m.hunterWorldMorphologyV1(selected);
    assert.equal(world.heightScale, matches ? 1.46 : m.HUNTER_WORLD_STATURE_V1.super);
    assert.equal(world.widthScale, matches ? 1.46 : m.HUNTER_WORLD_STATURE_V1.super);
    assert.equal(world.artStatus, "modular-body-with-authored-world-scale");
  }
  assert.deepEqual(before, source, "selection never mutates the previous appearance");
});

test("the installed profile/body links survive matching reselection and reject cross-body identities", () => {
  assert.deepEqual(m.HUNTER_MORPHOLOGY_ASSETS_V250, {
    "spiked-tail-kenner": "observations-spiked-tail",
    "hornhead-life-and-death": "observations-hornhead",
    "assassin-upgrade-screen": "observations-upgraded",
    "bone-crown-user-reference": "observations-bone-crown",
  });
  for (const [profileId, variantId] of Object.entries(m.HUNTER_MORPHOLOGY_ASSETS_V250)) {
    const chosen = m.applyHunterMorphologyProfileV185(assassin(), profileId);
    assert.equal(chosen.userVariant.variantId, variantId);
    const same = m.selectUserHunterVariant(chosen, variantId);
    assert.equal(same.morphologyProfileIdV185, profileId);
    assert.equal(m.hunterWorldMorphologyV1(same).profileId, profileId);
    assert.equal(m.normalizeHunterAppearanceV146(clone(same)).morphologyProfileIdV185, profileId);
    const otherId = m.USER_HUNTER_VARIANTS.find(value => value.id !== variantId).id;
    const other = m.selectUserHunterVariant(same, otherId);
    assert.equal(other.morphologyProfileIdV185, undefined);
    assert.equal(other.userVariant.variantId, otherId);
    assert.equal(other.bodyMorphId, chosen.bodyMorphId);
    const restoredProfile = m.applyHunterMorphologyProfileV185(other, profileId);
    assert.equal(restoredProfile.userVariant.variantId, variantId);
    assert.equal(restoredProfile.morphologyProfileIdV185, profileId);
  }
});

test("returning explicitly to native bodies removes source-bound profiles and Assassin reselection restores its dedicated kit", () => {
  for (const profileId of Object.keys(m.HUNTER_MORPHOLOGY_ASSETS_V250)) {
    const chosen = m.applyHunterMorphologyProfileV185(base().appearance, profileId);
    const removed = m.selectUserHunterVariant(chosen, null);
    assert.equal(removed.userVariant, undefined);
    assert.equal(removed.morphologyProfileIdV185, undefined);
    assert.equal(removed.bodyMorphId, chosen.bodyMorphId);
    assert.deepEqual(m.normalizeHunterAppearanceV146(clone(removed)), removed);
  }
  const native = assassin();
  assert.strictEqual(m.selectUserHunterVariant(native, "not-installed"), native);
  assert.equal(m.selectUserHunterVariant(native, null).morphologyProfileIdV185, undefined);
  const restored = m.applyHunterMorphologyProfileV185(
    m.selectUserHunterVariant(native, "observations-spiked-tail"), "assassin-upgrade-screen");
  assert.equal(restored.userVariant.variantId, "observations-upgraded");
  assert.equal(m.hunterWorldMorphologyV1(restored).heightScale, 1.46);
});

test("raw legacy saves repair only an admitted modular body and preserve all nonappearance campaign state through real persistence", () => {
  const campaign = base();
  const foreignHand = m.USER_HUNTER_PARTS.find(part => part.slot === "hand-front" && part.variantId !== "observations-spiked-tail");
  const raw = { ...campaign, appearance: { ...assassin(), phgBodyReferenceIdV177: nativeSuperReference.id,
    userVariant: { variantId: "observations-spiked-tail", partOverrides: { "hand-front": foreignHand.id, mask: null } } } };
  const before = clone(raw);
  const expectedNativeScale = m.hunterWorldMorphologyV1({ ...raw.appearance, morphologyProfileIdV185: undefined });
  assert.deepEqual(m.hunterWorldMorphologyV1(raw.appearance), expectedNativeScale,
    "the renderer guard also works before the old appearance is normalized");
  const restored = m.normalizeSave(clone(raw));
  assert.equal(restored.appearance.morphologyProfileIdV185, undefined);
  assert.equal(restored.appearance.phgBodyReferenceIdV177, undefined);
  assert.deepEqual(restored.appearance.userVariant, raw.appearance.userVariant);
  assert.deepEqual(withoutAppearance(restored), withoutAppearance(campaign));
  const storage = store();
  assert.equal(m.writeSaveWithStatus(restored, storage, "body-identity-v253").persisted, true);
  const reloaded = m.loadSave(storage, "body-identity-v253");
  assert.deepEqual(reloaded.appearance, restored.appearance);
  assert.deepEqual(reloaded.inventory, campaign.inventory);
  assert.deepEqual(reloaded.loadout, campaign.loadout);
  assert.deepEqual(raw, before, "normalization and persistence do not mutate the source save");
});

test("invalid, missing and accessory-only preset IDs keep the legitimate native Assassin proportions", () => {
  const native = { ...assassin(), userVariant: undefined, phgBodyReferenceIdV177: nativeSuperReference.id };
  const expected = m.hunterWorldMorphologyV1(native);
  const invalid = ["not-installed", "__proto__", "constructor", "", m.USER_HUNTER_ACCESSORY_COLLECTIONS[0]?.id];
  for (const variantId of invalid) {
    const raw = { ...native, userVariant: { variantId, partOverrides: {} } };
    assert.deepEqual(m.hunterWorldMorphologyV1(raw), expected, String(variantId));
    const restored = m.normalizeHunterAppearanceV146(clone(raw));
    assert.equal(restored.userVariant, undefined);
    assert.equal(restored.morphologyProfileIdV185, "assassin-upgrade-screen");
    assert.equal(restored.phgBodyReferenceIdV177, nativeSuperReference.id);
    assert.equal(m.hunterWorldMorphologyV1(restored).heightScale, 1.46);
  }
});

test("individual grafts preserve their source-bound base identity and measured parts through normalization", () => {
  for (const [profileId, variantId] of Object.entries(m.HUNTER_MORPHOLOGY_ASSETS_V250)) {
    const original = m.applyHunterMorphologyProfileV185(base().appearance, profileId);
    const donor = m.USER_HUNTER_PARTS.find(part => part.slot === "forearm-front" && part.variantId !== variantId);
    const selected = m.selectUserHunterPart(original, donor.slot, donor.id);
    assert.equal(selected.userVariant.variantId, variantId);
    assert.equal(selected.morphologyProfileIdV185, profileId);
    assert.equal(m.hunterWorldMorphologyV1(selected).profileId, profileId);
    const actual = m.userHunterVariantParts(selected);
    assert.equal(actual.find(part => part.slot === donor.slot).id, donor.id);
    assert.deepEqual(actual.filter(part => part.slot !== donor.slot), m.userHunterVariantParts(original).filter(part => part.slot !== donor.slot));
    assert.deepEqual(m.normalizeHunterAppearanceV146(clone(selected)).userVariant, selected.userVariant);
    assert.equal(m.selectUserHunterPart(selected, donor.slot, undefined).userVariant.variantId, variantId);
  }
});

test("the real DOM world preview reports the effective modular proportions for a stale Assassin save", () => {
  const before = assassin();
  const raw = { ...before, userVariant: { variantId: "observations-spiked-tail", partOverrides: {} } };
  const render = appearance => renderToStaticMarkup(createElement(m.HunterRigPreview, {
    appearance, armorId: "hunter", weaponIds: [], pose: "idle", phase: 0, facing: 1, worldMorphologyV246: true,
  }));
  assert.match(render(before), /data-world-stature-v246="1\.46"/);
  const markup = render(raw);
  assert.match(markup, /data-world-stature-v246="1\.18"/);
  assert.match(markup, /data-world-morphology-v246="modular-body-with-authored-world-scale"/);
  assert.ok(markup.includes("observations-spiked-tail"));
  assert.doesNotMatch(markup, /(?:matrix|left|top|width|height)[^"<]*(?:NaN|Infinity)/);
});

test("each actual PHG reference replaces the masking modular body and round-trips before a new modular selection", () => {
  const campaign = base();
  const source = m.applyHunterMorphologyProfileV185(campaign.appearance, "spiked-tail-kenner");
  const before = clone(source);
  for (const reference of m.PHG_BODY_REFERENCES_V177) {
    const native = m.applyPhgBodyReferenceV177(source, reference.id);
    assert.equal(native.userVariant, undefined, reference.id);
    assert.equal(native.morphologyProfileIdV185, undefined, reference.id);
    assert.equal(native.bodyMorphId, reference.closestRuntimeMorph);
    assert.equal(native.phgBodyReferenceIdV177, reference.id);
    for (const [key, value] of Object.entries(source)) {
      if (!["presetId", "bodyMorphId", "morphologyProfileIdV185", "userVariant"].includes(key)) assert.deepEqual(native[key], value, key);
    }
    const saved = m.normalizeSave({ ...campaign, appearance: native });
    assert.equal(saved.appearance.phgBodyReferenceIdV177, reference.id);
    assert.equal(saved.appearance.userVariant, undefined);
    assert.deepEqual(withoutAppearance(saved), withoutAppearance(campaign));
    const selected = m.selectUserHunterVariant(saved.appearance, "observations-spiked-tail");
    assert.equal(selected.userVariant.variantId, "observations-spiked-tail");
    assert.equal(selected.phgBodyReferenceIdV177, undefined);
    assert.equal(selected.bodyMorphId, reference.closestRuntimeMorph, "the historical native control remains available");
    assert.equal(m.normalizeHunterAppearanceV146(clone(selected)).phgBodyReferenceIdV177, undefined);
  }
  assert.deepEqual(source, before);
  assert.strictEqual(m.applyPhgBodyReferenceV177(source, "not-installed"), source);
  const noReference = m.applyPhgBodyReferenceV177(source, "");
  assert.deepEqual(noReference.userVariant, source.userVariant);
  assert.equal(noReference.morphologyProfileIdV185, source.morphologyProfileIdV185);
});

test("an explicit valid modular backpack takes over Feral while invalid choices and other slots preserve it", () => {
  const original = m.applyHunterMorphologyProfileV185(base().appearance, "spiked-tail-kenner");
  const backpack = m.USER_HUNTER_PARTS.find(part => part.slot === "backpack" && part.variantId !== "observations-spiked-tail");
  assert(backpack);
  const priorOverride = m.selectUserHunterPart(original, "backpack", backpack.id);
  const feral = m.selectFeralBackpackV253(priorOverride, "v185-feral-prey-screen-dos-feral-camo-reveal-backpack-magnetique");
  assert.equal(m.feralBackpackSelectedV253(feral), true);
  assert.deepEqual(feral.userVariant.partOverrides, priorOverride.userVariant.partOverrides);
  const removed = m.clearFeralBackpackV253(feral);
  assert.deepEqual(removed.userVariant.partOverrides, priorOverride.userVariant.partOverrides);
  assert.equal(m.userHunterVariantParts(removed).find(part => part.slot === "backpack").id, backpack.id);
  assert.strictEqual(m.selectUserHunterPart(feral, "backpack", "not-installed"), feral);
  assert.strictEqual(m.selectUserHunterPart(feral, "backpack", m.USER_HUNTER_PARTS.find(part => part.slot === "head").id), feral);
  const hand = m.USER_HUNTER_PARTS.find(part => part.slot === "hand-front");
  assert.equal(m.feralBackpackSelectedV253(m.selectUserHunterPart(feral, "hand-front", hand.id)), true);
  assert.equal(m.feralBackpackSelectedV253(m.selectUserHunterVariant(feral, "observations-hornhead")), true,
    "whole-body selection can retain a separate cosmetic backpack");
  const anotherReference = { ...feral, officialSelectionsV181: { ...feral.officialSelectionsV181,
    arme: "v182-golden-arme-golden-angel-epee" } };
  for (const choice of [backpack.id, null, undefined]) {
    const chosen = m.selectUserHunterPart(anotherReference, "backpack", choice);
    assert.equal(m.feralBackpackSelectedV253(chosen), false);
    assert.equal(chosen.officialSelectionsV181?.dos, undefined);
    assert.equal(chosen.officialSelectionsV181?.arme, anotherReference.officialSelectionsV181.arme);
    const saved = m.normalizeSave({ ...base(), appearance: chosen });
    const storage = store();
    assert.equal(m.writeSaveWithStatus(saved, storage, "feral-backpack-choice-v253").persisted, true);
    assert.deepEqual(m.loadSave(storage, "feral-backpack-choice-v253").appearance.userVariant, chosen.userVariant);
  }
});
