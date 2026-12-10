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
  stdin: { contents: `
    export * from "./app/game/producedBodyStudies.ts";
    export { default as ProducedBodyStudy } from "./app/game/ProducedBodyStudy.tsx";
    export { HUNTER_MORPHOLOGY_PROFILES_V185, applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185.ts";
    export { PHG_BODY_REFERENCES_V177, applyPhgBodyReferenceV177 } from "./app/game/phgCustomizationReferencesV177.ts";
    export { defaultSave, normalizeSave } from "./app/game/save.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", loader: { ".css": "empty" }, outfile: "body-study-lot14-test.cjs", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const has = (appearance, id) => m.producedBodyStudiesFor(appearance).some(study => study.id === id);
const markup = appearance => renderToStaticMarkup(createElement(m.ProducedBodyStudy, { appearance }));

test("LOT14 Valkyrie is the dedicated PHG study only at its exact morph and build", () => {
  const asset = m.PRODUCED_BODY_STUDIES.find(item => item.studyId === "valkyrie-phg-equipped-lot14");
  assert.ok(asset);
  assert.equal(asset.disposition, "active");
  assert.equal(asset.matchWithoutProfile, false);
  assert.deepEqual(asset.profileIds, []);
  assert.deepEqual(asset.phgReferenceIds, ["valkyrie"]);
  assert.equal(asset.view, "three-quarter");
  for (const reference of m.PHG_BODY_REFERENCES_V177) {
    const appearance = m.applyPhgBodyReferenceV177(m.defaultSave().appearance, reference.id);
    for (const archetype of m.PRODUCED_BODY_ARCHETYPES) {
      const selected = { ...appearance, bodyMorphId: archetype.bodyMorphId, bodyBuildIdV180: archetype.buildId };
      const expected = reference.id === "valkyrie" && archetype.key === "huntress-balanced";
      assert.equal(has(selected, asset.studyId), expected, reference.id + " / " + archetype.key);
      assert.equal(markup(selected).includes(asset.src), expected);
    }
  }
  assert.equal(has({ bodyMorphId: "huntress", bodyBuildIdV180: "balanced" }, asset.studyId), false);
  const appearance = m.applyPhgBodyReferenceV177(m.defaultSave().appearance, "valkyrie");
  const [study] = m.producedBodyStudiesFor(appearance);
  assert.equal(study.views.length, 1);
  assert.equal(m.producedBodyStudyView(study, "rear").view, "three-quarter", "no synthetic rear or mirrored profile");
});

test("LOT14 Feral stays dedicated to the Prey profile and cannot supply generic or PHG anatomy", () => {
  const asset = m.PRODUCED_BODY_STUDIES.find(item => item.studyId === "feral-neca-equipped-lot14");
  assert.ok(asset);
  assert.equal(asset.disposition, "active");
  assert.equal(asset.matchWithoutProfile, false);
  assert.deepEqual(asset.profileIds, ["feral-prey-screen"]);
  assert.deepEqual(asset.phgReferenceIds, []);
  for (const profile of m.HUNTER_MORPHOLOGY_PROFILES_V185) {
    const appearance = m.applyHunterMorphologyProfileV185(m.defaultSave().appearance, profile.id);
    for (const archetype of m.PRODUCED_BODY_ARCHETYPES) {
      const selected = { ...appearance, bodyMorphId: archetype.bodyMorphId, bodyBuildIdV180: archetype.buildId };
      const expected = profile.id === "feral-prey-screen" && archetype.key === "feral-balanced";
      assert.equal(has(selected, asset.studyId), expected, profile.id + " / " + archetype.key);
    }
  }
  const selected = m.applyHunterMorphologyProfileV185(m.defaultSave().appearance, "feral-prey-screen");
  assert.ok(markup(selected).includes(asset.src));
  assert.equal(has({ ...selected, morphologyProfileIdV185: undefined }, asset.studyId), false);
  for (const reference of m.PHG_BODY_REFERENCES_V177) {
    assert.equal(has({ ...selected, phgBodyReferenceIdV177: reference.id }, asset.studyId), false);
  }
});

test("LOT14 named and PHG study selections round-trip without replacing cosmetics, assemblies or arsenal", () => {
  const initial = m.defaultSave();
  const base = m.normalizeSave({ ...initial, appearance: { ...initial.appearance,
    piecesV146: { chest: { primary: "#456789", secondary: null, accent: null, light: null } },
    assembliesV188: { dreadColors: { hair: "#112233", ornament: "#ad8234", tips: "#223344" } },
    producedArsenalSelections: { "heavy-melee": "viking-battle-axe-phg" },
  } });
  for (const [select, expectedId] of [
    [appearance => m.applyPhgBodyReferenceV177(appearance, "valkyrie"), "valkyrie-phg-equipped-lot14"],
    [appearance => m.applyHunterMorphologyProfileV185(appearance, "feral-prey-screen"), "feral-neca-equipped-lot14"],
  ]) {
    const changed = select(base.appearance);
    const restored = m.normalizeSave(JSON.parse(JSON.stringify({ ...base, appearance: changed })));
    assert.equal(has(restored.appearance, expectedId), true);
    for (const field of ["piecesV146", "assembliesV188", "producedArsenalSelections"]) {
      assert.deepEqual(restored.appearance[field], base.appearance[field], field);
    }
    assert.deepEqual(restored.inventory, base.inventory);
    assert.deepEqual(restored.loadout, base.loadout);
    assert.deepEqual(restored.profile, base.profile);
    assert.match(markup(restored.appearance), /Étude visuelle fixe/);
    assert.match(markup(restored.appearance), /fidélité 1:1 à vérifier/);
  }
});
