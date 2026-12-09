import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterAppearanceControlsV178.ts";',
    'export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";',
    'export { HUNTER_ALLOWED_BUILDS_V180 } from "./app/game/hunterCustomizationV180.ts";',
    'export { HUNTER_MORPHOLOGY_PROFILES_V185 } from "./app/game/hunterMorphologyProfilesV185.ts";',
    'export { applyPhgBodyReferenceV177 } from "./app/game/phgCustomizationReferencesV177.ts";',
    'export { PRODUCED_ARSENAL } from "./app/game/producedArsenal.ts";',
    'export { defaultSave, normalizeSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

const editors = [
  ["Corps et tête", api.selectHunterBodyV178],
  ["Établi du clan", (appearance, morph) => api.applyHunterLookChoice(appearance, "bodyMorphId", morph)],
];
const anatomyFields = new Set(["bodyMorphId", "bodyBuildIdV180", "morphologyProfileIdV185", "phgBodyReferenceIdV177"]);
const cosmeticsAndKit = appearance => Object.fromEntries(Object.entries(appearance)
  .filter(([field]) => !anatomyFields.has(field)));
const baseSave = api.defaultSave();
const customized = api.normalizeHunterAppearanceV146({
  ...baseSave.appearance, presetId: "custom", headStyleId: "legacy-clan", biomaskId: null,
  chromaticsV113: { skinHex: "#314159", armorHex: "#314271", maskOriginId: "alpha" },
  piecesV146: { shoulder: { primary: "#abcdef", secondary: "#123456", accent: "#fedcba" } },
  backpackIdV180: "trophy-frame", cyberneticsV180: { leftArm: "relic" },
  assembliesV188: { wristblades: [{ side: "left", housingId: "housing-left", bladeIds: ["blade-left-1"],
    colors: { blade: "#bbccdd" } }] },
  producedArsenalSelections: Object.fromEntries(api.PRODUCED_ARSENAL.map(entry => [entry.binding.id, entry.id])),
});

test("LOT13 both anatomy editors clear an incompatible named profile before draft preview", () => {
  const greyback = { ...customized, bodyMorphId: "elder", bodyBuildIdV180: "balanced",
    morphologyProfileIdV185: "elder-greyback-screen" };
  const original = structuredClone(greyback);
  for (const [label, choose] of editors) {
    const next = choose(greyback, "super");
    assert.equal(next.bodyMorphId, "super", label);
    assert.equal(next.morphologyProfileIdV185, undefined, `${label}: Greyback must not label a Super body`);
    assert.equal(next.bodyBuildIdV180, "balanced", `${label}: a compatible build survives`);
    assert.deepEqual(cosmeticsAndKit(next), cosmeticsAndKit(greyback), label);
  }
  assert.deepEqual(greyback, original, "preview changes do not mutate the saved source");
});

test("LOT13 both editors keep only compatible builds and profiles across all installed anatomies", () => {
  const builds = [undefined, "lean", "balanced", "powerful", "colossal"];
  for (const profile of api.HUNTER_MORPHOLOGY_PROFILES_V185) {
    for (const bodyBuildIdV180 of builds.filter(build => !build || api.HUNTER_ALLOWED_BUILDS_V180[profile.bodyMorphId].includes(build))) {
      const before = { ...customized, bodyMorphId: profile.bodyMorphId, bodyBuildIdV180,
        morphologyProfileIdV185: profile.id };
      for (const target of api.HUNTER_BODY_OPTIONS_V178) {
        const expectedProfile = target.id === profile.bodyMorphId ? profile.id : undefined;
        const expectedBuild = api.HUNTER_ALLOWED_BUILDS_V180[target.id].includes(bodyBuildIdV180)
          ? bodyBuildIdV180 : undefined;
        for (const [label, choose] of editors) {
          const next = choose(before, target.id);
          const context = `${label}: ${profile.id}/${bodyBuildIdV180 ?? "default"} -> ${target.id}`;
          assert.equal(next.morphologyProfileIdV185, expectedProfile, context);
          assert.equal(next.bodyBuildIdV180, expectedBuild, context);
          assert.equal(next.bodyMorphId, target.id, context);
          assert.deepEqual(cosmeticsAndKit(next), cosmeticsAndKit(before), context);
        }
      }
    }
  }
});

test("LOT13 an explicit anatomy choice clears PHG identity even when the runtime body stays the same", () => {
  const phg = api.applyPhgBodyReferenceV177(customized, "hunter-m");
  assert.equal(phg.phgBodyReferenceIdV177, "hunter-m");
  for (const [label, choose] of editors) {
    const next = choose(phg, phg.bodyMorphId);
    assert.equal(next.phgBodyReferenceIdV177, undefined, label);
    assert.deepEqual(cosmeticsAndKit(next), cosmeticsAndKit(phg), label);
  }
  assert.equal(phg.phgBodyReferenceIdV177, "hunter-m", "the prior PHG appearance remains reusable");
});

test("LOT13 a Super Colossus to Young draft and its restored save have the same valid anatomy and equipment", () => {
  const superBody = { ...customized, bodyMorphId: "super", bodyBuildIdV180: "colossal",
    morphologyProfileIdV185: "super-berserker-screen" };
  for (const [label, choose] of editors) {
    const draft = choose(superBody, "young");
    assert.equal(draft.bodyBuildIdV180, undefined, `${label}: no invalid Colossus preview`);
    assert.equal(draft.morphologyProfileIdV185, undefined, label);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...baseSave, appearance: draft })));
    assert.equal(restored.appearance.bodyMorphId, draft.bodyMorphId, label);
    assert.equal(restored.appearance.bodyBuildIdV180, draft.bodyBuildIdV180, label);
    assert.equal(restored.appearance.morphologyProfileIdV185, draft.morphologyProfileIdV185, label);
    assert.deepEqual(restored.appearance.producedArsenalSelections, customized.producedArsenalSelections, label);
    assert.deepEqual(restored.appearance.assembliesV188, customized.assembliesV188, label);
    assert.deepEqual(restored.appearance.piecesV146, customized.piecesV146, label);
    assert.deepEqual(restored.loadout, baseSave.loadout, label);
    assert.deepEqual(restored.inventory, baseSave.inventory, label);
  }
});

test("LOT13 unknown anatomy identifiers leave the forge draft untouched", () => {
  for (const invalid of [undefined, null, "not-a-real-rig", {}, 7]) {
    assert.strictEqual(api.selectHunterBodyV178(customized, invalid), customized);
  }
});
