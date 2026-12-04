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
const result = await build({
  stdin: { contents: `
    export * from "./app/game/producedBodyStudies.ts";
    export { default as ProducedBodyStudy } from "./app/game/ProducedBodyStudy.tsx";
    export { applyHunterLookChoice } from "./app/game/hunterLookAppearance.ts";
    export { PHG_BODY_REFERENCES_V177, applyPhgBodyReferenceV177 } from "./app/game/phgCustomizationReferencesV177.ts";
    export { defaultSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", loader: { ".css": "empty" }, outfile: "body-study-test.cjs", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", result.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const raw = JSON.parse(readFileSync(root + "app/game/data/producedBodyStudies.json", "utf8"));

const fixture = (id, fields = {}) => ({
  ...raw.assets[0], id, studyId: id, src: `/assets/produced-bodies/${id}.png`,
  label: "Étude de contrôle", bodyMorphId: "classic", buildId: "balanced", profileIds: [],
  matchWithoutProfile: true, view: "front", ...fields,
});
const compile = assets => m.compileProducedBodyStudies({ schemaVersion: 1, assets });

test("body studies follow the exact morph and build and never borrow a missing body's illustration", () => {
  const catalogue = compile([fixture("classic-balanced"), fixture("classic-lean", { buildId: "lean" }),
    fixture("super-balanced", { bodyMorphId: "super", profileIds: ["super-berserker-screen"] })]);
  for (const [bodyMorphId, bodyBuildIdV180, expected] of [
    ["classic", "balanced", ["classic-balanced"]], ["classic", "lean", ["classic-lean"]],
    ["classic", "powerful", []], ["super", "balanced", ["super-balanced"]], ["young", "lean", []],
  ]) {
    assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId, bodyBuildIdV180 }, catalogue).map(study => study.id), expected);
  }
  assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId: "classic" }, catalogue).map(study => study.id), ["classic-balanced"]);
});

test("a named morphology profile cannot inherit an unrelated reference image", () => {
  const catalogue = compile([fixture("generic"), fixture("jungle", { profileIds: ["classic-jungle-screen"], matchWithoutProfile: false })]);
  assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId: "classic" }, catalogue).map(study => study.id), ["generic"]);
  assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId: "classic", morphologyProfileIdV185: "classic-jungle-screen" }, catalogue).map(study => study.id), ["jungle"]);
  assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId: "classic", morphologyProfileIdV185: "alpha-neca-founder" }, catalogue), []);
});

test("named Hunting Grounds references cannot inherit a generic body through their approximate morph", () => {
  for (const reference of m.PHG_BODY_REFERENCES_V177) {
    const appearance = m.applyPhgBodyReferenceV177(m.defaultSave().appearance, reference.id);
    for (const archetype of m.PRODUCED_BODY_ARCHETYPES.filter(item => item.bodyMorphId === appearance.bodyMorphId)) {
      assert.deepEqual(m.producedBodyStudiesFor({ ...appearance, bodyBuildIdV180: archetype.buildId }), [],
        `${reference.id} must not inherit ${archetype.key}`);
    }
  }
  assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId: "super", morphologyProfileIdV185: "super-berserker-screen",
    phgBodyReferenceIdV177: "berserker-m" }), [], "a film anatomy profile cannot bypass the PHG reference");

  const selected = m.applyPhgBodyReferenceV177(m.defaultSave().appearance, "valkyrie");
  const restored = m.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(selected)));
  assert.equal(restored.phgBodyReferenceIdV177, "valkyrie");
  assert.deepEqual(m.producedBodyStudiesFor(restored), []);
  const generic = m.applyHunterLookChoice(restored, "bodyMorphId", "huntress");
  assert.equal(generic.phgBodyReferenceIdV177, undefined);
  assert.ok(m.producedBodyStudiesFor(generic).some(study => study.id === "huntress-balanced-training"));
});

test("views retain their true angle and missing views do not become reflected profiles or a synthetic rear", () => {
  const catalogue = compile([fixture("study-front", { studyId: "study" }),
    fixture("study-three-quarter", { studyId: "study", view: "three-quarter" })]);
  const [study] = m.producedBodyStudiesFor({ bodyMorphId: "classic" }, catalogue);
  assert.deepEqual(study.views.map(asset => asset.view), ["front", "three-quarter"]);
  assert.equal(m.producedBodyStudyView(study, "three-quarter").id, "study-three-quarter");
  assert.equal(m.producedBodyStudyView(study, "rear").id, "study-front");
  assert.equal(m.producedBodyStudyView(study, "profile-left").view, "front");

  const turnedCatalogue = compile([
    fixture("turned-rear", { studyId: "turned", view: "rear" }),
    fixture("turned-right", { studyId: "turned", view: "profile-right" }),
    fixture("turned-front", { studyId: "turned", view: "front" }),
    fixture("turned-left", { studyId: "turned", view: "profile-left" }),
  ]);
  const [turned] = m.producedBodyStudiesFor({ bodyMorphId: "classic" }, turnedCatalogue);
  assert.deepEqual(turned.views.map(asset => asset.view), ["front", "profile-left", "profile-right", "rear"]);
  for (const [view, id] of [["front", "turned-front"], ["profile-left", "turned-left"], ["profile-right", "turned-right"], ["rear", "turned-rear"]]) {
    const asset = m.producedBodyStudyView(turned, view);
    assert.equal(asset.id, id);
    assert.equal(asset.src, `/assets/produced-bodies/${id}.png`);
    assert.equal(asset.view, view);
  }
});

test("invalid assets and ambiguous study or view identities are rejected", () => {
  assert.deepEqual(compile([fixture("x"), fixture("x")]), []);
  assert.deepEqual(compile([fixture("x", { src: "/assets/produced-bodies/../private.png" })]), []);
  assert.deepEqual(compile([fixture("x", { bodyMorphId: "young", buildId: "colossal" })]), []);
  assert.deepEqual(compile([fixture("x", { profileIds: ["feral-prey-screen"] })]), []);
  assert.deepEqual(compile([fixture("x", { studyId: "same" }), fixture("y", { studyId: "same" })]), []);
  assert.deepEqual(compile([fixture("x", { studyId: "same" }), fixture("y", { studyId: "same", view: "rear", buildId: "lean" })]), []);
  assert.deepEqual(m.compileProducedBodyStudies({ schemaVersion: 9, assets: [] }), []);
});

test("retained native PNGs are published with matching identities, dimensions and hashes", () => {
  assert.ok(raw.assets.length >= 2);
  assert.equal(m.PRODUCED_BODY_STUDIES.length, raw.assets.length, "no manifest row was silently discarded");
  for (const asset of m.PRODUCED_BODY_STUDIES) {
    const bytes = readFileSync(root + "public" + asset.src);
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], asset.id);
    assert.equal(bytes.readUInt32BE(16), asset.width, asset.id);
    assert.equal(bytes.readUInt32BE(20), asset.height, asset.id);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256, asset.id);
    assert.equal(asset.artStatus, "generated-unvalidated");
    assert.equal(asset.canonicalFidelity, "not-certified-1-to-1");
  }
  assert.equal(m.PRODUCED_BODY_ARCHETYPES.length, 17);
  assert.equal(new Set(m.PRODUCED_BODY_ARCHETYPES.map(item => item.key)).size, 17);
});

test("the actual rendered study uses native art dimensions and keeps its fixed-reference role clear", () => {
  for (const archetype of m.PRODUCED_BODY_ARCHETYPES) {
    const appearance = { bodyMorphId: archetype.bodyMorphId, bodyBuildIdV180: archetype.buildId };
    const [study] = m.producedBodyStudiesFor(appearance);
    const markup = renderToStaticMarkup(createElement(m.ProducedBodyStudy, { appearance }));
    if (!study) {
      assert.match(markup, /data-produced-body-empty/, archetype.key);
      assert.doesNotMatch(markup, /<img|<button/, archetype.key);
      continue;
    }
    const asset = m.producedBodyStudyView(study, "front");
    assert.equal(asset.bodyMorphId, appearance.bodyMorphId);
    assert.equal(asset.buildId, appearance.bodyBuildIdV180);
    assert.ok(markup.includes(`data-produced-body-study="${study.id}"`));
    assert.ok(markup.includes(`data-produced-body-view="${asset.view}"`));
    assert.ok(markup.includes(`src="${asset.src}"`));
    assert.ok(markup.includes(`width="${asset.width}" height="${asset.height}"`));
    assert.match(markup, /Étude visuelle fixe/);
    assert.match(markup, /fidélité 1:1 à vérifier/);
    assert.doesNotMatch(markup, />Équiper|scaleX\(-1\)|data-hunter-rig/);
    assert.equal([...markup.matchAll(/data-produced-body-asset=/g)].length, 1);
    assert.equal([...markup.matchAll(/aria-pressed="true"/g)].length, 1);
    for (const candidate of study.views) assert.ok(markup.includes(`>${m.PRODUCED_BODY_VIEW_LABELS[candidate.view]}</button>`));
  }
});

test("an unavailable named reference displays an empty state without broken images or active view buttons", () => {
  for (const appearance of [
    { bodyMorphId: "classic", bodyBuildIdV180: "balanced", morphologyProfileIdV185: "alpha-neca-founder" },
    { bodyMorphId: "huntress", phgBodyReferenceIdV177: "valkyrie" },
    { bodyMorphId: "huntress", phgBodyReferenceIdV177: "cleopatra" },
    { bodyMorphId: "super", phgBodyReferenceIdV177: "berserker-m" },
  ]) {
    const markup = renderToStaticMarkup(createElement(m.ProducedBodyStudy, { appearance }));
    assert.match(markup, /data-produced-body-empty/);
    assert.doesNotMatch(markup, /<img|<button/);
    if (appearance.phgBodyReferenceIdV177) assert.match(markup, /dédiée à cette référence Hunting Grounds/);
  }
});

test("existing saved body choices continue to round-trip with the equipped appearance and arsenal intact", () => {
  const base = m.defaultSave().appearance;
  const selected = { ...base, producedArsenalSelections: { rifle: "emissary-neca-rifle" } };
  const next = m.applyHunterLookChoice(m.applyHunterLookChoice(selected, "bodyMorphId", "classic"), "bodyBuildIdV180", "lean");
  const restored = m.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(next)));
  assert.equal(restored.bodyMorphId, "classic");
  assert.equal(restored.bodyBuildIdV180, "lean");
  assert.equal(restored.biomaskId, base.biomaskId);
  assert.equal(restored.armorStyleId, base.armorStyleId);
  assert.deepEqual(restored.producedArsenalSelections, selected.producedArsenalSelections);
  assert.equal(Object.hasOwn(restored, "studyId"), false, "inspection state is not added to the save");
});
