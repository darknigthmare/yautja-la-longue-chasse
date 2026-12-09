import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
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
    'export * from "./app/game/producedBodyStudies.ts";',
    'export { default as ProducedBodyStudy } from "./app/game/ProducedBodyStudy.tsx";',
    'export { HUNTER_MORPHOLOGY_PROFILES_V185, applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185.ts";',
    'export { PHG_BODY_REFERENCES_V177, applyPhgBodyReferenceV177 } from "./app/game/phgCustomizationReferencesV177.ts";',
    'export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";',
    'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", loader: { ".css": "empty" }, outfile: "body-study-lot16.cjs", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", outputFiles[0].text)(require, loaded, loaded.exports);
const api = loaded.exports;
const targets = [
  { id: "cleopatra-phg-equipped-lot16", reference: "cleopatra", morph: "huntress" },
];
const has = (appearance, id) => api.producedBodyStudiesFor(appearance).some(study => study.id === id);
const markup = appearance => renderToStaticMarkup(createElement(api.ProducedBodyStudy, { appearance }));
const initial = api.defaultSave("2026-12-05T12:00:00.000Z");

test("LOT16 the unreceived Samurai image adds no study and keeps the existing PHG reference fallback", () => {
  assert.ok(!api.PRODUCED_BODY_STUDIES.some(asset => asset.studyId === "samurai-phg-equipped-lot16"));
  const selected = api.applyPhgBodyReferenceV177(initial.appearance, "samurai");
  assert.equal(selected.bodyMorphId, "classic");
  assert.equal(selected.phgBodyReferenceIdV177, "samurai");
  assert.deepEqual(api.producedBodyStudiesFor(selected), []);
  assert.match(markup(selected), /Aucune étude/);
});

for (const target of targets) {
  test(`LOT16 ${target.reference} accepts only its exact PHG identity, anatomy and balanced build`, () => {
    const assets = api.PRODUCED_BODY_STUDIES.filter(asset => asset.studyId === target.id);
    assert.ok(assets.length > 0, `${target.id} must have received native artwork before being installed`);
    for (const asset of assets) {
      assert.equal(asset.disposition, "active");
      assert.equal(asset.bodyMorphId, target.morph);
      assert.equal(asset.buildId, "balanced");
      assert.deepEqual(asset.profileIds, []);
      assert.deepEqual(asset.phgReferenceIds, [target.reference]);
      assert.equal(asset.matchWithoutProfile, false);
      assert.equal(asset.bodyRole, "equipped-study");
      assert.equal(asset.artStatus, "generated-unvalidated");
      assert.equal(asset.canonicalFidelity, "not-certified-1-to-1");
    }
    for (const reference of api.PHG_BODY_REFERENCES_V177) {
      for (const archetype of api.PRODUCED_BODY_ARCHETYPES) {
        const selected = { bodyMorphId: archetype.bodyMorphId, bodyBuildIdV180: archetype.buildId,
          phgBodyReferenceIdV177: reference.id };
        const expected = reference.id === target.reference && archetype.key === `${target.morph}-balanced`;
        assert.equal(has(selected, target.id), expected, reference.id + " / " + archetype.key);
      }
    }
    const selected = api.applyPhgBodyReferenceV177(initial.appearance, target.reference);
    assert.ok(has({ ...selected, bodyBuildIdV180: undefined }, target.id), "an absent build means balanced");
    assert.equal(has({ ...selected, phgBodyReferenceIdV177: undefined }, target.id), false);
    for (const profile of api.HUNTER_MORPHOLOGY_PROFILES_V185) {
      assert.equal(has({ ...selected, phgBodyReferenceIdV177: undefined, morphologyProfileIdV185: profile.id }, target.id), false,
        `a named profile cannot borrow ${target.reference}: ${profile.id}`);
    }
  });

  test(`LOT16 ${target.reference} renders the received native study and falls back only to a real available view`, () => {
    const selected = api.applyPhgBodyReferenceV177(initial.appearance, target.reference);
    const study = api.producedBodyStudiesFor(selected).find(item => item.id === target.id);
    assert.ok(study);
    const html = markup(selected);
    for (const asset of study.views) {
      const bytes = readFileSync(root + "public" + asset.src);
      assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], asset.src);
      assert.equal(bytes.readUInt32BE(16), asset.width, asset.id + " native width");
      assert.equal(bytes.readUInt32BE(20), asset.height, asset.id + " native height");
      assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256, asset.id + " exact source bytes");
    }
    const shown = api.producedBodyStudyView(study, "front");
    assert.ok(html.includes(shown.src));
    assert.match(html, /Étude visuelle fixe/);
    assert.match(html, /fidélité 1:1 à vérifier/);
    for (const requested of Object.keys(api.PRODUCED_BODY_VIEW_LABELS)) {
      const actual = api.producedBodyStudyView(study, requested);
      assert.strictEqual(actual, study.views.find(asset => asset.view === requested) ?? study.views[0]);
      assert.ok(study.views.includes(actual), `${requested} cannot synthesize or mirror an unreceived view`);
    }
    for (const appearance of [
      { ...selected, bodyBuildIdV180: "powerful" },
      { ...selected, phgBodyReferenceIdV177: "unknown-phg-reference" },
      { ...selected, phgBodyReferenceIdV177: undefined },
    ]) {
      const unmatched = markup(appearance);
      assert.ok(study.views.every(asset => !unmatched.includes(asset.src)), "no mismatched native study leaks into the fallback");
    }
  });

  test(`LOT16 ${target.reference} remains selectable through a corrected PHG draft, save and build changes`, () => {
    const base = api.normalizeSave({ ...initial, appearance: {
      ...initial.appearance, presetId: "custom", bodyMorphId: "super", bodyBuildIdV180: "colossal",
      morphologyProfileIdV185: "super-berserker-screen",
      piecesV146: { chest: { primary: "#456789", secondary: "#123456", accent: "#abcdef", light: null } },
      assembliesV188: { dreadColors: { hair: "#112233", ornament: "#ad8234", tips: "#223344" } },
      producedArsenalSelections: { "heavy-melee": "viking-battle-axe-phg" },
    } });
    const draft = api.applyPhgBodyReferenceV177(base.appearance, target.reference);
    assert.equal(draft.bodyMorphId, target.morph);
    assert.equal(draft.bodyBuildIdV180, undefined);
    assert.equal(draft.morphologyProfileIdV185, undefined);
    assert.ok(has(draft, target.id), "the exact fixed study is available in the draft before committing");
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...base, appearance: draft })));
    assert.deepEqual(restored.appearance, draft);
    assert.ok(has(restored.appearance, target.id));
    for (const field of ["piecesV146", "assembliesV188", "producedArsenalSelections"]) {
      assert.deepEqual(restored.appearance[field], base.appearance[field], field);
    }
    for (const field of ["profile", "inventory", "loadout", "missionProgress", "trophies"]) {
      assert.deepEqual(restored[field], base[field], field);
    }
    const powerful = api.applyHunterLookChoice(restored.appearance, "bodyBuildIdV180", "powerful");
    assert.equal(powerful.phgBodyReferenceIdV177, target.reference);
    assert.equal(has(powerful, target.id), false, "unsupported study proportions have an explicit empty fallback");
    const balanced = api.applyHunterLookChoice(powerful, "bodyBuildIdV180", "balanced");
    assert.ok(has(balanced, target.id));
    const named = api.applyHunterMorphologyProfileV185(balanced, "feral-prey-screen");
    assert.equal(named.phgBodyReferenceIdV177, undefined);
    assert.equal(has(named, target.id), false);
  });
}
