import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterOfficialNativeSelectionV251.ts";',
    'export { HUNTER_OFFICIAL_VARIANTS_V181 as sources, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references, applyHunterOfficialVariantV181, officialVariantByIdV181 } from "./app/game/hunterOfficialVariantsV181.ts";',
    'export { hunterOfficialModularPartV250 } from "./app/game/hunterOfficialModularPartsV250.ts";',
    'export { findBiomaskEdition } from "./app/game/biomaskEditions.ts";',
    'export { hunterMaskRigPath } from "./app/game/hunterVisuals.ts";',
    'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185.ts";',
    'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const masks = [
  ["v182-viper-masque-accessoire-viper-biomask-amovible", "neca-viper-series-12", "ba40599969dc0d9710585a428d764a8d37437dd393303bccad63f7016853a2b0"],
  ["v182-kenner13-masque-accessoire-scavage-biomask-amovible", "neca-scavage-series-13-2015", "4ae3f2a726bd5adb671fe17407aa1b365914ee16f8492f90a42eec03e5c21b0b"],
  ["v185-spiked-tail-kenner-masque-accessoire-spiked-tail-biomask-orne-de-pointes", "neca-spiked-tail-series-16-2016", "87c186760c8ed51db73ad6ebbab18f060d87a2e62c3abb1bb40587af4ca3f956"],
  ["v185-stalker-kenner-glow-masque-accessoire-stalker-kenner-biomask-amovible", "neca-stalker-kenner-series-16", "589462c2e37fb77d83014cc233151de9f5ee48b9cfcfdd0f9ac50a11e6d00a84"],
  ["v185-ghost-kenner-series16-masque-accessoire-ghost-kenner-biomask-amovible", "neca-ghost-series-16-2016", "e5f9d35929280d41149d1a5ad8cabe15d812aaf55d5da7e6fa94de95c0ee902d"],
];

test("five removable mask references use their existing registered edition and exact PNG, without rewriting historical sources", () => {
  for (const [id, editionName, sha256] of masks) {
    const source = api.sources.find(item => item.id === id);
    const reference = api.officialVariantByIdV181(id);
    const key = `mask-edition-archive-${editionName}-archive-b`;
    assert.equal(source.integration, "reference-a-illustrer");
    assert.equal(source.native, undefined);
    assert.equal(reference.integration, "reuse-module");
    assert.deepEqual(reference.native, { field: "biomaskId", value: key });
    assert.ok(api.findBiomaskEdition(key).officialIds.includes(id));
    assert.equal(api.hunterMaskRigPath(key), `/game/customisation/biomasks/archives/${editionName}/b-rig.png`);
    const bytes = readFileSync(root + "public" + api.hunterMaskRigPath(key));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), sha256);
    assert.equal(api.hunterOfficialModularPartV250(id), null, "native masks have no invented cross-body modular registration");
  }
});

test("explicit native selection replaces the modular body, cleans its profile and persists without granting gear", () => {
  const save = api.defaultSave();
  const before = {
    ...api.applyHunterMorphologyProfileV185(save.appearance, "hornhead-life-and-death"),
    phgBodyReferenceIdV177: "valkyrie",
    piecesV146: { chest: { primary: "#456789", secondary: "#918273", accent: null, light: null } },
    producedArsenalSelections: { "heavy-melee": "warrior-flail-neca" },
  };
  const snapshot = structuredClone(before);
  for (const reference of api.references.filter(item => item.native)) {
    const target = api.hunterOfficialNativeBodyTargetV251(before, reference);
    assert.equal(target.id, before.bodyMorphId);
    const after = api.applyHunterOfficialVariantV181(before, reference.id);
    assert.equal(after.userVariant, undefined);
    assert.equal(after.morphologyProfileIdV185, undefined);
    assert.equal(after.phgBodyReferenceIdV177, undefined);
    assert.equal(after.bodyMorphId, before.bodyMorphId);
    assert.equal(after[reference.native.field], reference.native.value);
    assert.deepEqual(after.piecesV146, before.piecesV146);
    assert.deepEqual(after.producedArsenalSelections, before.producedArsenalSelections);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance: after })));
    assert.equal(restored.appearance.userVariant, undefined);
    assert.equal(restored.appearance.morphologyProfileIdV185, undefined);
    assert.equal(restored.appearance[reference.native.field], reference.native.value);
    assert.equal(restored.appearance.officialSelectionsV181[reference.slot], reference.id);
    assert.deepEqual(restored.inventory, save.inventory);
    assert.deepEqual(restored.loadout, save.loadout);
  }
  assert.deepEqual(before, snapshot, "selection does not mutate the source appearance");
});

test("the pre-existing native-body action preserves its gabarit, profile and unrelated controls", () => {
  const before = {
    ...api.applyHunterMorphologyProfileV185(api.defaultSave().appearance, "elder-greyback-screen"),
    bodyBuildIdV180: "balanced",
    piecesV146: { chest: { primary: "#456789", secondary: null, accent: null, light: null } },
    producedArsenalSelections: { "heavy-melee": "scarface-maul" },
  };
  for (const reference of api.references.filter(item => item.native)) {
    assert.equal(api.hunterOfficialNativeBodyTargetV251(before, reference), null);
    assert.strictEqual(api.prepareHunterOfficialNativeBodyV251(before, reference), before);
    const after = api.applyHunterOfficialVariantV181(before, reference.id);
    assert.equal(after.morphologyProfileIdV185, "elder-greyback-screen");
    assert.equal(after.bodyMorphId, before.bodyMorphId);
    assert.equal(after.bodyBuildIdV180, before.bodyBuildIdV180);
    assert.deepEqual(after.piecesV146, before.piecesV146);
    assert.deepEqual(after.producedArsenalSelections, before.producedArsenalSelections);
    assert.equal(after[reference.native.field], reference.native.value);
  }
});

test("a remembered reference can restore a changed native mask and never reports an invisible modular-body mask as applied", () => {
  for (const [id] of masks) {
    const reference = api.officialVariantByIdV181(id);
    let appearance = api.applyHunterOfficialVariantV181(api.defaultSave().appearance, id);
    assert.equal(api.hunterOfficialNativePartAppliedV251(appearance, reference), true);
    appearance = { ...appearance, biomaskId: "jungle" };
    assert.equal(appearance.officialSelectionsV181[reference.slot], id);
    assert.equal(api.hunterOfficialNativePartAppliedV251(appearance, reference), false);
    appearance = api.applyHunterOfficialVariantV181(appearance, id);
    assert.equal(api.hunterOfficialNativePartAppliedV251(appearance, reference), true);
    appearance = api.applyHunterMorphologyProfileV185(appearance, "spiked-tail-kenner");
    assert.equal(api.hunterOfficialNativePartAppliedV251(appearance, reference), false);
    appearance = api.applyHunterOfficialVariantV181(appearance, id);
    assert.equal(api.hunterOfficialNativePartAppliedV251(appearance, reference), true);
  }
});

test("loading a legacy modular appearance keeps its body; missing art and unknown references do not force a native conversion", () => {
  const save = api.defaultSave();
  const [id] = masks[0];
  const reference = api.officialVariantByIdV181(id);
  const before = {
    ...api.applyHunterMorphologyProfileV185(save.appearance, "hornhead-life-and-death"),
    biomaskId: reference.native.value,
    officialSelectionsV181: { [reference.slot]: id },
  };
  const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance: before })));
  assert.deepEqual(restored.appearance.userVariant, before.userVariant);
  assert.equal(restored.appearance.morphologyProfileIdV185, before.morphologyProfileIdV185);
  const unknown = api.applyHunterOfficialVariantV181(before, "not-a-real-reference");
  assert.strictEqual(unknown, before);
  const missing = api.officialVariantByIdV181("v185-spiked-tail-kenner-predlocks-spiked-tail-dreadlocks-en-grosse-tresse");
  assert.equal(api.hunterOfficialNativeBodyTargetV251(before, missing), null);
  assert.strictEqual(api.prepareHunterOfficialNativeBodyV251(before, missing), before);
  const kept = api.applyHunterOfficialVariantV181(before, missing.id);
  assert.deepEqual(kept.userVariant, before.userVariant);
  assert.equal(kept.morphologyProfileIdV185, before.morphologyProfileIdV185);
});
