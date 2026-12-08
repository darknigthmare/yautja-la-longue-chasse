import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterOfficialModularPartsV250.ts";',
    'export * from "./app/game/userHunterVariants.ts";',
    'export * from "./app/game/hunterCustomizationCoverageV249.ts";',
    'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185.ts";',
    'export { applyHunterOfficialVariantV181, officialVariantByIdV181 } from "./app/game/hunterOfficialVariantsV181.ts";',
    'export { solveHunterRig } from "./app/game/hunterRig.ts";',
    'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const links = api.HUNTER_OFFICIAL_MODULAR_PART_LINKS_V250;
const expected = new Map([
  ["v185-spiked-tail-kenner-tete-alternative-spiked-tail-crete-et-pointes-craniennes", ["head"]],
  ["v185-spiked-tail-kenner-visage-spiked-tail-masque-respiratoire-inferieur", ["mask"]],
  ["v185-spiked-tail-kenner-armure-piece-spiked-tail-armure-de-jambe-a-pistons", ["thigh-armor-back", "thigh-armor-front", "knee-back", "knee-front", "greave-back", "greave-front", "foot-armor-back", "foot-armor-front"]],
  ["v185-hornhead-life-and-death-tete-alternative-hornhead-tete-demasquee-de-figurine", ["head"]],
  ["v185-hornhead-life-and-death-masque-accessoire-hornhead-biomask-amovible", ["mask"]],
  ["v185-hornhead-life-and-death-dos-ornement-hornhead-fourreau-dorsal-de-l-epee", ["backpack"]],
]);
const controls = { piecesV146: { chest: { primary: "#123456", secondary: "#654321", accent: null, light: null } },
  assembliesV188: { triLaser: { color: "#12ab34", intensity: .6 },
    belt: { beltId: "standard", items: [{ mount: "hip-left", kind: "pouch", itemId: "kept-pouch" }] } } };

test("six exact historical references resolve only to their source body's real exported pieces", () => {
  assert.equal(links.length, 6);
  assert.deepEqual(new Set(links.map(link => link.referenceId)), new Set(expected.keys()));
  for (const link of links) {
    const source = api.officialVariantByIdV181(link.referenceId);
    assert.equal(source.morphologyRefV185, link.profileId);
    assert.equal(source.slot, link.officialSlot);
    assert.equal(source.integration, "reference-a-illustrer", "historical source readiness is not rewritten");
    const resolved = api.hunterOfficialModularPartV250(link.referenceId);
    assert.equal(resolved.variant.id, link.variantId);
    assert.deepEqual(resolved.parts.map(part => part.slot), expected.get(link.referenceId));
    for (const part of resolved.parts) {
      assert.equal(part.variantId, link.variantId);
      assert.ok(resolved.variant.defaultPartIds.includes(part.id));
      const bytes = readFileSync(root + "public" + part.src);
      assert.equal(bytes.subarray(1, 4).toString(), "PNG");
      assert.ok(bytes.length > 1000);
    }
  }
});

for (const link of links) {
  test(`${link.referenceId}: same body restores actual layers and preserves unrelated edits`, () => {
    let before = { ...api.applyHunterMorphologyProfileV185(api.defaultSave().appearance, link.profileId), ...controls };
    before = api.selectUserHunterPart(before, "chest", null);
    for (const target of link.bindings) {
      before = api.selectUserHunterPart(before, target.slot, target.slot === "head"
        ? (link.variantId === "observations-hornhead" ? "observations-spiked-tail-head" : "observations-hornhead-head") : null);
    }
    // A saved source reference must not disable restoration after its pixels were removed/replaced.
    before = { ...before, officialSelectionsV181: { [link.officialSlot]: link.referenceId } };
    const snapshot = structuredClone(before);
    assert.equal(api.hunterOfficialModularPartAppliedV250(before, link.referenceId), false);
    const after = api.applyHunterOfficialVariantV181(before, link.referenceId);
    assert.equal(after.userVariant.variantId, link.variantId);
    assert.equal(after.morphologyProfileIdV185, before.morphologyProfileIdV185);
    assert.equal(after.userVariant.partOverrides.chest, null);
    assert.deepEqual(after.piecesV146, before.piecesV146);
    assert.deepEqual(after.assembliesV188, before.assembliesV188);
    const unaffected = Object.fromEntries(Object.entries(before.userVariant.partOverrides)
      .filter(([slot]) => !link.bindings.some(target => target.slot === slot)));
    assert.deepEqual(after.userVariant.partOverrides, unaffected);
    const layers = api.userHunterVariantLayers(after, api.solveHunterRig({ pose: "walk", facing: 1, phase: .25 }));
    for (const target of link.bindings) assert.ok(layers.some(layer => layer.part.id === target.partId));
    assert.equal(api.hunterOfficialModularPartAppliedV250(after, link.referenceId), true);
    assert.deepEqual(before, snapshot, "input appearance is immutable");
  });

  test(`${link.referenceId}: another body becomes the correct source body and persists without granting inventory`, () => {
    const save = api.defaultSave();
    const otherProfile = link.variantId === "observations-hornhead" ? "spiked-tail-kenner" : "hornhead-life-and-death";
    const before = { ...api.applyHunterMorphologyProfileV185(save.appearance, otherProfile), ...controls };
    const after = api.applyHunterOfficialVariantV181(before, link.referenceId);
    assert.notEqual(after.userVariant.variantId, before.userVariant.variantId);
    assert.equal(after.userVariant.variantId, link.variantId);
    assert.equal(after.morphologyProfileIdV185, link.profileId);
    assert.deepEqual(after.piecesV146, before.piecesV146);
    assert.deepEqual(after.assembliesV188, before.assembliesV188);
    for (const key of ["skinId", "skinToneId", "biomaskId", "armorStyleId", "dreadStyleId", "laserColorId"])
      assert.equal(after[key], before[key], key);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance: after })));
    assert.equal(restored.appearance.userVariant.variantId, link.variantId);
    for (const target of link.bindings)
      assert.ok(api.userHunterVariantParts(restored.appearance).some(part => part.id === target.partId));
    assert.equal(restored.appearance.officialSelectionsV181[link.officialSlot], link.referenceId);
    assert.deepEqual(restored.inventory, save.inventory);
    assert.deepEqual(restored.loadout, save.loadout);
  });
}

test("the absent large braid, spiked biomask and terminal mace have no guessed modular link", () => {
  const before = api.applyHunterMorphologyProfileV185(api.defaultSave().appearance, "hornhead-life-and-death");
  for (const id of [
    "v185-spiked-tail-kenner-predlocks-spiked-tail-dreadlocks-en-grosse-tresse",
    "v185-spiked-tail-kenner-masque-accessoire-spiked-tail-biomask-orne-de-pointes",
    "v185-spiked-tail-kenner-dos-ornement-spiked-tail-masse-terminale-fixee-aux-meches",
  ]) {
    assert.equal(api.hunterOfficialModularPartV250(id), null);
    assert.strictEqual(api.applyHunterOfficialModularPartV250(before, id), before);
    const after = api.applyHunterOfficialVariantV181(before, id);
    assert.deepEqual(after.userVariant, before.userVariant);
    assert.equal(after.morphologyProfileIdV185, before.morphologyProfileIdV185);
  }
  for (const id of [undefined, null, "Hornhead", "observations-spiked-tail-mask", "v185-spiked-tail-kenner-visage"]) {
    assert.equal(api.hunterOfficialModularPartV250(id), null);
  }
});

test("coverage counts six modular references once, including the eight-piece leg set, outside missing art", () => {
  const sources = links.map(link => api.officialVariantByIdV181(link.referenceId));
  const rows = api.hunterCustomizationCoverageV249([...sources, ...sources], []);
  const total = key => rows.reduce((sum, row) => sum + row[key], 0);
  assert.equal(total("referenceCount"), 6);
  assert.equal(total("modularReferenceCount"), 6);
  assert.equal(total("runtimeModuleCount"), 0);
  assert.equal(total("referenceOnlyCount"), 0);
  assert.equal(total("missingArtCount"), 0);
  assert.equal(rows.find(row => row.slot === "armure-piece").modularReferenceCount, 1);
});
