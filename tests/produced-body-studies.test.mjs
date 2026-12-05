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
    export { HUNTER_MORPHOLOGY_PROFILES_V185, applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185.ts";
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
const compile = (assets, studyPolicies = []) => m.compileProducedBodyStudies({ schemaVersion: 1, assets, studyPolicies });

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

test("named Hunting Grounds references require a dedicated identity and an exact build", () => {
  const dedicated = fixture("valkyrie-only", { bodyMorphId: "huntress", phgReferenceIds: ["valkyrie"], matchWithoutProfile: false });
  const catalogue = compile([fixture("generic"), dedicated,
    fixture("film-berserker", { bodyMorphId: "super", profileIds: ["super-berserker-screen"] })]);
  for (const reference of m.PHG_BODY_REFERENCES_V177) {
    const appearance = m.applyPhgBodyReferenceV177(m.defaultSave().appearance, reference.id);
    for (const archetype of m.PRODUCED_BODY_ARCHETYPES.filter(item => item.bodyMorphId === appearance.bodyMorphId)) {
      assert.deepEqual(m.producedBodyStudiesFor({ ...appearance, bodyBuildIdV180: archetype.buildId }, catalogue).map(study => study.id),
        reference.id === "valkyrie" && archetype.buildId === "balanced" ? ["valkyrie-only"] : [],
        `${reference.id} must not inherit ${archetype.key}`);
    }
  }
  assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId: "super", morphologyProfileIdV185: "super-berserker-screen",
    phgBodyReferenceIdV177: "berserker-m" }, catalogue), [], "a film anatomy profile cannot bypass the PHG reference");

  const selected = m.applyPhgBodyReferenceV177(m.defaultSave().appearance, "valkyrie");
  const restored = m.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(selected)));
  assert.equal(restored.phgBodyReferenceIdV177, "valkyrie");
  assert.deepEqual(m.producedBodyStudiesFor(restored, catalogue).map(study => study.id), ["valkyrie-only"]);
  const generic = m.applyHunterLookChoice(restored, "bodyMorphId", "huntress");
  assert.equal(generic.phgBodyReferenceIdV177, undefined);
  assert.deepEqual(m.producedBodyStudiesFor(generic, catalogue), [], "a named PHG image is never a generic huntress template");
  assert.deepEqual(m.producedBodyStudiesFor(generic), [], "retired training clothing is not offered as a replacement");
});

test("archived clothing remains in the catalogue but cannot be selected as a body reference", () => {
  const reason = "Tenue originale non canonique conservée uniquement dans les archives.";
  const catalogue = compile([fixture("retired", { bodyRole: "neutral-working-template" }), fixture("equipped")],
    [{ studyId: "retired", disposition: "archived-noncanonical-clothing", reason }]);
  assert.equal(catalogue.length, 2, "archiving does not delete the authored asset");
  assert.equal(catalogue[0].disposition, "archived-noncanonical-clothing");
  assert.equal(catalogue[0].dispositionReason, reason);
  assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId: "classic" }, catalogue).map(study => study.id), ["equipped"]);
  const archived = m.PRODUCED_BODY_STUDIES.filter(asset => asset.disposition === "archived-noncanonical-clothing");
  assert.equal(archived.length, 20);
  assert.deepEqual([...new Set(archived.map(asset => asset.studyId))].sort(), [
    "elder-balanced-training", "elder-powerful-training", "huntress-balanced-training",
    "huntress-lean-training", "super-balanced-training", "young-lean-training",
  ]);
  for (const archetype of m.PRODUCED_BODY_ARCHETYPES) {
    const appearance = { bodyMorphId: archetype.bodyMorphId, bodyBuildIdV180: archetype.buildId };
    const markup = renderToStaticMarkup(createElement(m.ProducedBodyStudy, { appearance }));
    for (const asset of archived) assert.ok(!markup.includes(asset.src) && !markup.includes(`value="${asset.studyId}"`), asset.id);
  }
});

test("equipped references take priority over any active original working template", () => {
  const catalogue = compile([fixture("working", { bodyRole: "neutral-working-template" }), fixture("equipped")]);
  assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId: "classic" }, catalogue).map(study => study.id), ["equipped", "working"]);
});

test("the retained Greyback study is dedicated while the mismatched Berserker attempt stays archived", () => {
  const greyback = m.PRODUCED_BODY_STUDIES.find(asset => asset.id === "elder-balanced-greyback-equipped-front-lot12");
  const berserker = m.PRODUCED_BODY_STUDIES.find(asset => asset.id === "berserker-neca-equipped-front-lot12");
  assert.equal(greyback?.disposition, "active");
  assert.deepEqual(greyback.profileIds, ["elder-greyback-screen"]);
  assert.equal(greyback.matchWithoutProfile, false);
  assert.equal(berserker?.disposition, "archived-reference-mismatch");
  assert.ok(berserker.dispositionReason);
  const named = { bodyMorphId: "elder", bodyBuildIdV180: "balanced", morphologyProfileIdV185: "elder-greyback-screen" };
  assert.deepEqual(m.producedBodyStudiesFor(named).map(study => study.id), ["elder-greyback-equipped-lot12"]);
  for (const appearance of [
    { ...named, bodyBuildIdV180: "lean" }, { ...named, bodyBuildIdV180: "powerful" },
    { ...named, phgBodyReferenceIdV177: "elder" }, { bodyMorphId: "elder", bodyBuildIdV180: "balanced" },
  ]) assert.ok(!m.producedBodyStudiesFor(appearance).some(study => study.id === greyback.studyId));
  const markup = renderToStaticMarkup(createElement(m.ProducedBodyStudy, { appearance: named }));
  assert.ok(markup.includes(`data-produced-body-asset="${greyback.id}"`));
  assert.ok(markup.includes(`width="${greyback.width}" height="${greyback.height}"`));
  assert.match(markup, /Étude de référence/);
  assert.match(markup, /fidélité 1:1 à vérifier/);
  assert.equal([...markup.matchAll(/aria-pressed=/g)].length, 1, "only the real front view is offered");
  for (const appearance of [
    { bodyMorphId: "super", bodyBuildIdV180: "balanced" },
    { bodyMorphId: "super", bodyBuildIdV180: "balanced", morphologyProfileIdV185: "super-berserker-screen" },
    { bodyMorphId: "super", bodyBuildIdV180: "balanced", phgBodyReferenceIdV177: "berserker-m" },
  ]) {
    assert.ok(!m.producedBodyStudiesFor(appearance).some(study => study.id === berserker.studyId));
    assert.ok(!renderToStaticMarkup(createElement(m.ProducedBodyStudy, { appearance })).includes(berserker.src));
  }
});

test("named Greyback selection persists without absorbing an unrelated PHG identity", () => {
  const base = { ...m.defaultSave().appearance, producedArsenalSelections: { rifle: "emissary-neca-rifle" } };
  for (const [id, bodyMorphId] of [["elder-greyback-screen", "elder"]]) {
    const reference = m.HUNTER_MORPHOLOGY_PROFILES_V185.find(profile => profile.id === id);
    assert.equal(reference?.classType, "screen-individual");
    assert.equal(reference?.assetStatus, "reference-only-no-certified-1to1-rig");
    const fromPhg = m.applyPhgBodyReferenceV177(base, "valkyrie");
    const chosen = m.applyHunterLookChoice(fromPhg, "morphologyProfileIdV185", id);
    assert.equal(chosen.phgBodyReferenceIdV177, undefined);
    assert.equal(chosen.morphologyProfileIdV185, id);
    assert.equal(chosen.bodyMorphId, bodyMorphId);
    const restored = m.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(chosen)));
    assert.equal(restored.morphologyProfileIdV185, id);
    assert.equal(restored.biomaskId, base.biomaskId);
    assert.equal(restored.armorStyleId, base.armorStyleId);
    assert.deepEqual(restored.producedArsenalSelections, base.producedArsenalSelections);
    const backToPhg = m.applyPhgBodyReferenceV177(restored, "valkyrie");
    assert.equal(backToPhg.morphologyProfileIdV185, undefined);
    assert.equal(backToPhg.phgBodyReferenceIdV177, "valkyrie");
    const catalogue = compile([fixture("named", { bodyMorphId, profileIds: [id], matchWithoutProfile: false })]);
    assert.deepEqual(m.producedBodyStudiesFor({ bodyMorphId }, catalogue), []);
    assert.deepEqual(m.producedBodyStudiesFor({ ...restored, bodyBuildIdV180: "balanced" }, catalogue).map(study => study.id), ["named"]);
    assert.deepEqual(m.producedBodyStudiesFor({ ...restored, bodyBuildIdV180: "lean" }, catalogue), []);
  }
});

test("LOT13 Alpha is a dedicated front study and never substitutes another profile, build or PHG class", () => {
  const alpha = m.PRODUCED_BODY_STUDIES.find(asset => asset.id === "classic-balanced-alpha-equipped-front-lot13");
  assert.equal(alpha?.disposition, "active");
  assert.equal(alpha.bodyRole, "equipped-study");
  assert.deepEqual(alpha.profileIds, ["alpha-neca-founder"]);
  assert.deepEqual(alpha.phgReferenceIds, []);
  assert.equal(alpha.matchWithoutProfile, false);
  assert.equal(alpha.view, "front");
  const base = { ...m.defaultSave().appearance, producedArsenalSelections: { rifle: "emissary-neca-rifle" } };
  const phg = m.applyPhgBodyReferenceV177(base, "hunter-m");
  const chosen = m.applyHunterLookChoice(phg, "morphologyProfileIdV185", "alpha-neca-founder");
  const restored = m.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(chosen)));
  assert.equal(restored.phgBodyReferenceIdV177, undefined);
  assert.equal(restored.bodyMorphId, "classic");
  assert.equal(restored.morphologyProfileIdV185, "alpha-neca-founder");
  assert.deepEqual(restored.producedArsenalSelections, base.producedArsenalSelections);
  assert.deepEqual(m.producedBodyStudiesFor(restored).map(study => study.id), ["alpha-neca-equipped-lot13"]);
  const markup = renderToStaticMarkup(createElement(m.ProducedBodyStudy, { appearance: restored }));
  assert.ok(markup.includes(`data-produced-body-asset="${alpha.id}"`));
  assert.ok(markup.includes(`width="1024" height="1536"`));
  assert.match(markup, /Étude visuelle fixe/);
  assert.match(markup, /fidélité 1:1 à vérifier/);
  assert.equal([...markup.matchAll(/aria-pressed=/g)].length, 1, "only the real front view exists");
  for (const appearance of [
    { ...restored, bodyBuildIdV180: "lean" }, { ...restored, bodyBuildIdV180: "powerful" },
    { ...restored, bodyMorphId: "super" }, { ...restored, morphologyProfileIdV185: "classic-jungle-screen" },
    { ...restored, morphologyProfileIdV185: undefined }, { ...restored, phgBodyReferenceIdV177: "hunter-m" },
  ]) {
    assert.ok(!m.producedBodyStudiesFor(appearance).some(study => study.id === alpha.studyId));
    assert.ok(!renderToStaticMarkup(createElement(m.ProducedBodyStudy, { appearance })).includes(alpha.src));
  }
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
  assert.deepEqual(compile([fixture("x", { phgReferenceIds: ["unknown-phg"], matchWithoutProfile: false })]), []);
  assert.deepEqual(compile([fixture("x", { phgReferenceIds: ["valkyrie"], matchWithoutProfile: false })]), []);
  assert.deepEqual(compile([fixture("x", { bodyMorphId: "huntress", phgReferenceIds: ["valkyrie"] })]), []);
  assert.deepEqual(compile([fixture("x", { studyId: "same" }), fixture("y", { studyId: "same" })]), []);
  assert.deepEqual(compile([fixture("x", { studyId: "same" }), fixture("y", { studyId: "same", view: "rear", buildId: "lean" })]), []);
  assert.deepEqual(m.compileProducedBodyStudies({ schemaVersion: 9, assets: [] }), []);
  assert.deepEqual(compile([fixture("x")], [{ studyId: "missing", disposition: "archived-noncanonical-clothing", reason: "Retirée" }]), []);
  assert.deepEqual(compile([fixture("x")], [{ studyId: "x", disposition: "unrecognized", reason: "Retirée" }]), []);
  const retired = { studyId: "x", disposition: "archived-noncanonical-clothing", reason: "Retirée" };
  assert.deepEqual(compile([fixture("x")], [retired, retired]), []);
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
    { bodyMorphId: "classic", bodyBuildIdV180: "balanced", morphologyProfileIdV185: "classic-jungle-screen" },
    { bodyMorphId: "huntress", bodyBuildIdV180: "powerful", phgBodyReferenceIdV177: "valkyrie" },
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
