import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const { outputFiles } = await build({
  stdin: { contents: [
    'export * from "./app/game/phgCustomizationReferencesV177.ts";',
    'export { HUNTER_ALLOWED_BUILDS_V180 } from "./app/game/hunterCustomizationV180.ts";',
    'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185.ts";',
    'export { selectHunterBodyV178 } from "./app/game/hunterAppearanceControlsV178.ts";',
    'export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";',
    'export { PRODUCED_BODY_STUDIES, producedBodyStudiesFor } from "./app/game/producedBodyStudies.ts";',
    'export { default as ProducedBodyStudy } from "./app/game/ProducedBodyStudy.tsx";',
    'export { PRODUCED_ARSENAL } from "./app/game/producedArsenal.ts";',
    'export { defaultSave, normalizeSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
    'export { emptyCustomizationV146, saveOutfitV146, assignModeOutfitV146, outfitForModeV146 } from "./app/game/systems/hunterCustomizationV146.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", loader: { ".css": "empty" }, outfile: "phg-body-lot16.cjs", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", outputFiles[0].text)(require, loaded, loaded.exports);
const api = loaded.exports;
const date = "2026-12-05T12:00:00.000Z";
const initial = api.defaultSave(date);
const save = api.normalizeSave({ ...initial, appearance: {
  ...initial.appearance, presetId: "custom", headStyleId: "legacy-clan", biomaskId: null,
  chromaticsV113: { skinHex: "#314159", armorHex: "#314271", maskOriginId: "alpha" },
  piecesV146: { shoulder: { primary: "#abcdef", secondary: "#123456", accent: "#fedcba" } },
  backpackIdV180: "trophy-frame", cyberneticsV180: { leftArm: "relic" },
  assembliesV188: {
    caster: { baseId: "authored-base", articulationIds: ["authored-joint"], cannonSegmentIds: ["authored-barrel"],
      mountSide: "left", colors: { base: "#123456", articulation: "#abcdef", cannon: "#443322", energy: "#00ffcc" } },
    backpack: { modelId: "field-pack", state: "open", colors: { shell: "#112233", lid: "#334455" },
      contents: { main: [{ itemId: "authored-medicomp", kind: "medicomp" }], side: [{ itemId: "authored-cell", kind: "cell" }] } },
    wristblades: [{ side: "left", housingId: "authored-housing", bladeIds: ["authored-blade"], colors: { blade: "#bbccdd" } }],
    dreadColors: { hair: "#223344", ornament: "#bbaa55", tips: "#000011" },
  },
  producedArsenalSelections: Object.fromEntries(api.PRODUCED_ARSENAL.map(entry => [entry.binding.id, entry.id])),
} });
const identityFields = new Set(["presetId", "bodyMorphId", "bodyBuildIdV180", "morphologyProfileIdV185", "phgBodyReferenceIdV177"]);
const cosmetics = appearance => Object.fromEntries(Object.entries(appearance).filter(([field]) => !identityFields.has(field)));
const studyIds = appearance => api.producedBodyStudiesFor(appearance).map(study => study.id);
const markup = appearance => renderToStaticMarkup(createElement(api.ProducedBodyStudy, { appearance }));

test("LOT16 Super Colossus to Valkyrie removes the incompatible build before the fixed-study preview", () => {
  const before = { ...save.appearance, bodyMorphId: "super", bodyBuildIdV180: "colossal",
    morphologyProfileIdV185: "super-berserker-screen" };
  const snapshot = structuredClone(before);
  const draft = api.applyPhgBodyReferenceV177(before, "valkyrie");
  assert.equal(draft.bodyMorphId, "huntress");
  assert.equal(draft.bodyBuildIdV180, undefined, "Colossus cannot remain on the Huntress draft");
  assert.equal(draft.morphologyProfileIdV185, undefined);
  assert.equal(draft.phgBodyReferenceIdV177, "valkyrie");
  assert.deepEqual(studyIds(draft), ["valkyrie-phg-equipped-lot14"]);
  const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance: draft })));
  assert.deepEqual(restored.appearance, draft, "saving must not change the anatomy or study visible in the draft");
  const asset = api.PRODUCED_BODY_STUDIES.find(item => item.studyId === "valkyrie-phg-equipped-lot14");
  assert.ok(markup(draft).includes(asset.src));
  assert.ok(markup(restored.appearance).includes(asset.src));
  assert.deepEqual(cosmetics(draft), cosmetics(before));
  assert.deepEqual(before, snapshot, "selection does not mutate the previous reusable appearance");
});

test("LOT16 a lean Classic to Berserker PHG removes only its invalid build and preserves the exact identity", () => {
  const before = { ...save.appearance, bodyMorphId: "classic", bodyBuildIdV180: "lean" };
  const draft = api.applyPhgBodyReferenceV177(before, "berserker-m");
  assert.equal(draft.bodyMorphId, "super");
  assert.equal(draft.bodyBuildIdV180, undefined, "Super does not support Lean");
  assert.equal(draft.phgBodyReferenceIdV177, "berserker-m");
  assert.deepEqual(api.normalizeHunterAppearanceV146(draft), draft);
  assert.deepEqual(studyIds(draft), [], "an absent dedicated PHG image must not borrow a generic Super study");
  assert.deepEqual(cosmetics(draft), cosmetics(before));
});

test("LOT16 every valid source anatomy and build gives the same PHG draft and normalized appearance", () => {
  for (const [bodyMorphId, builds] of Object.entries(api.HUNTER_ALLOWED_BUILDS_V180)) {
    for (const bodyBuildIdV180 of [undefined, ...builds]) {
      const before = { ...save.appearance, bodyMorphId, bodyBuildIdV180 };
      for (const reference of api.PHG_BODY_REFERENCES_V177) {
        const draft = api.applyPhgBodyReferenceV177(before, reference.id);
        const context = `${bodyMorphId}/${bodyBuildIdV180 ?? "default"} -> ${reference.id}`;
        const expectedBuild = api.HUNTER_ALLOWED_BUILDS_V180[reference.closestRuntimeMorph].includes(bodyBuildIdV180)
          ? bodyBuildIdV180 : undefined;
        assert.equal(draft.bodyMorphId, reference.closestRuntimeMorph, context);
        assert.equal(draft.bodyBuildIdV180, expectedBuild, context);
        assert.equal(draft.phgBodyReferenceIdV177, reference.id, context);
        assert.deepEqual(JSON.parse(JSON.stringify(api.normalizeHunterAppearanceV146(draft))),
          JSON.parse(JSON.stringify(draft)), context);
        assert.deepEqual(cosmetics(draft), cosmetics(before), context);
      }
    }
  }
});

test("LOT16 a compatible powerful build survives PHG selection without acquiring a balanced study", () => {
  const before = { ...save.appearance, bodyMorphId: "super", bodyBuildIdV180: "powerful" };
  const draft = api.applyPhgBodyReferenceV177(before, "valkyrie");
  assert.equal(draft.bodyBuildIdV180, "powerful");
  assert.deepEqual(studyIds(draft), [], "a balanced image cannot represent a powerful body");
  const balanced = api.applyHunterLookChoice(draft, "bodyBuildIdV180", "balanced");
  assert.equal(balanced.phgBodyReferenceIdV177, "valkyrie", "changing build keeps the selected identity");
  assert.deepEqual(studyIds(balanced), ["valkyrie-phg-equipped-lot14"]);
  const free = api.applyPhgBodyReferenceV177(draft, "");
  assert.equal(free.phgBodyReferenceIdV177, undefined);
  assert.equal(free.bodyMorphId, draft.bodyMorphId);
  assert.equal(free.bodyBuildIdV180, "powerful");
  assert.deepEqual(cosmetics(free), cosmetics(draft));
  for (const invalid of ["unknown-phg", undefined, null, {}, 7]) {
    assert.strictEqual(api.applyPhgBodyReferenceV177(draft, invalid), draft);
  }
});

test("LOT16 PHG, named profile and anatomy transitions stay exclusive through saved outfits and reload", () => {
  const phg = api.applyPhgBodyReferenceV177({ ...save.appearance, bodyMorphId: "super", bodyBuildIdV180: "colossal" }, "valkyrie");
  const named = api.applyHunterMorphologyProfileV185(phg, "feral-prey-screen");
  assert.equal(named.phgBodyReferenceIdV177, undefined);
  assert.equal(named.morphologyProfileIdV185, "feral-prey-screen");
  const free = api.selectHunterBodyV178(named, "classic");
  assert.equal(free.phgBodyReferenceIdV177, undefined);
  assert.equal(free.morphologyProfileIdV185, undefined);
  for (const [slot, appearance] of [phg, named, free].entries()) {
    let customization = api.saveOutfitV146(api.emptyCustomizationV146(), slot, `LOT16 identity ${slot}`, appearance, date);
    customization = api.assignModeOutfitV146(customization, "campaign", slot);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance, customizationV146: customization })));
    const outfit = api.outfitForModeV146(restored.customizationV146, "campaign");
    assert.deepEqual(outfit.appearance, restored.appearance);
    assert.deepEqual(studyIds(outfit.appearance), studyIds(appearance));
    assert.deepEqual(cosmetics(restored.appearance), cosmetics(save.appearance));
    for (const field of ["profile", "inventory", "loadout", "missionProgress", "trophies"]) {
      assert.deepEqual(restored[field], save[field], `${field} survives identity changes`);
    }
  }
});
