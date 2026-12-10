import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterMorphologyProfilesV185.ts";',
    'export * from "./app/game/hunterMorphologyProfilesV249.ts";',
    'export * from "./app/game/hunterCustomizationCoverageV249.ts";',
    'export * from "./app/game/hunterAssemblyEditingV249.ts";',
    'export { validateAssembliesV188, normalizeAssembliesV188 } from "./app/game/hunterAssembliesV188.ts";',
    'export { HUNTER_OFFICIAL_SLOTS_V181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 } from "./app/game/hunterOfficialVariantsV181.ts";',
    'export { defaultSave, normalizeSave } from "./app/game/save.ts";',
    'export { selectHunterBodyV178 } from "./app/game/hunterAppearanceControlsV178.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

test("named film morphologies reuse source IDs and survive save normalization without granting equipment", () => {
  const original = api.defaultSave();
  for (const profile of api.HUNTER_MORPHOLOGY_PROFILES_V249) {
    const appearance = api.applyHunterMorphologyProfileV185(original.appearance, profile.id);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance })));
    assert.equal(restored.appearance.morphologyProfileIdV185, profile.id);
    assert.equal(restored.appearance.bodyMorphId, profile.bodyMorphId);
    assert.equal(restored.appearance.biomaskId, original.appearance.biomaskId);
    assert.deepEqual(restored.loadout, original.loadout);
    assert.deepEqual(restored.inventory, original.inventory);
    assert.equal(profile.assetStatus, "reference-only-no-certified-1to1-rig");
    assert.ok(api.HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.some(part => api.hunterPartMatchesMorphologyV185(part, profile.id)), profile.id);
  }
  assert.equal(original.appearance.morphologyProfileIdV185, undefined);
});

test("unconfirmed aliases do not become invented species or silently modify old saves", () => {
  assert.equal(api.hunterMorphologyProfileV185("Spiked One"), null);
  assert.equal(api.hunterMorphologyProfileV185("Augmented One"), null);
  const assassin = api.applyHunterMorphologyProfileV185(api.defaultSave().appearance, "assassin-upgrade-screen");
  assert.equal(assassin.bodyMorphId, "super");
  assert.equal(api.selectHunterBodyV178(assassin, "classic").morphologyProfileIdV185, undefined);
  assert.equal(api.hunterMorphologyProfileV185("bionic-phg").classType, "game-class");
});

test("coverage accounts for all source categories and never promotes a fixed study to a runtime module", () => {
  const base = api.HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.find(part => part.integration === "reference-a-illustrer");
  const rows = api.hunterCustomizationCoverageV249([base, base], [base.id, base.id, "unrelated-study"]);
  assert.deepEqual(rows.map(row => row.slot), [...api.HUNTER_OFFICIAL_SLOTS_V181]);
  const row = rows.find(row => row.slot === base.slot);
  assert.equal(row.referenceCount, 1);
  assert.equal(row.runtimeModuleCount, 0);
  assert.equal(row.referenceOnlyCount, 1);
  assert.equal(row.producedStudyCount, 1);
  assert.equal(row.missingArtCount, 0);
  const real = api.hunterCustomizationCoverageV249();
  assert.equal(real.reduce((sum, item) => sum + item.referenceCount, 0), new Set(api.HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.map(part => part.id)).size);
  for (const item of real) {
    assert.equal(item.referenceCount, item.runtimeModuleCount + item.modularReferenceCount + item.arsenalReferenceCount
      + item.accessoryReferenceCount + item.tintStudyCount + item.materialStudyCount + item.referenceOnlyCount);
    assert.ok(item.missingArtCount >= 0 && item.missingArtCount <= item.referenceOnlyCount);
  }
});

test("editing either belt position preserves the neighbour, authored IDs, colors and other mounts", () => {
  const assemblies = { belt: { beltId: "clan-belt", colors: { strap: "#112233" }, items: [
    { mount: "hip-left", kind: "medicomp", itemId: "earned-medical-case", color: "#aabbcc" },
    { mount: "hip-left", kind: "pouch", itemId: "ancestral-pouch", color: "#223344" },
    { mount: "back", kind: "combistick", itemId: "earned-spear" },
  ] }, triLaser: { color: "#ff0000" } };
  const edited = api.setBeltItemV249(assemblies, "hip-left", 0, "knife");
  assert.deepEqual(edited.belt.items[1], assemblies.belt.items[1]);
  assert.deepEqual(edited.belt.items[2], assemblies.belt.items[2]);
  assert.equal(edited.belt.items[0].color, "#aabbcc");
  assert.deepEqual(edited.belt.colors, assemblies.belt.colors);
  assert.deepEqual(edited.triLaser, assemblies.triLaser);
  assert.equal(assemblies.belt.items[0].kind, "medicomp");
  const removed = api.setBeltItemV249(edited, "hip-left", 0, "");
  assert.equal(removed.belt.items.find(item => item.mount === "hip-left").itemId, "ancestral-pouch");
  assert.equal(api.setBeltItemV249(assemblies, "hip-left", 2, "knife"), assemblies);
  assert.equal(api.setBeltItemV249(assemblies, "front", 0, "combistick"), assemblies);
  assert.deepEqual(api.validateAssembliesV188(edited), []);
});

test("backpack edits obey capacity and compartment compatibility without discarding other contents", () => {
  const assemblies = { backpack: { modelId: "field-pack", state: "open", colors: { shell: "#123456" }, contents: {
    main: [{ itemId: "kit", kind: "medicomp" }], side: [{ itemId: "cell", kind: "cell" }],
  } } };
  const added = api.setBackpackItemV249(assemblies, "side", 1, "injector");
  assert.deepEqual(added.backpack.contents.main, assemblies.backpack.contents.main);
  assert.deepEqual(added.backpack.contents.side[0], assemblies.backpack.contents.side[0]);
  assert.equal(added.backpack.contents.side.length, 2);
  assert.deepEqual(added.backpack.colors, assemblies.backpack.colors);
  assert.equal(api.setBackpackItemV249(added, "side", 2, "cell"), added);
  assert.equal(api.setBackpackItemV249(added, "side", 1, "medicomp"), added);
  assert.equal(api.setBackpackItemV249(added, "missing", 0, "cell"), added);
  assert.deepEqual(api.validateAssembliesV188(added), []);
  const removed = api.setBackpackItemV249(added, "side", 0, "");
  assert.equal(removed.backpack.contents.side[0].kind, "injector");
  assert.equal(assemblies.backpack.contents.side.length, 1);
  const roundTrip = api.normalizeAssembliesV188(JSON.parse(JSON.stringify(removed)));
  assert.deepEqual(roundTrip, removed);
});

test("all fine assembly fields persist together with an existing campaign without changing combat inventory", () => {
  const original = api.defaultSave();
  const assembliesV188 = {
    triLaser: { color: "#ff0000", dotColors: [null, "#00ff00", null], intensity: 0.6 },
    wristblades: [{ side: "left", housingId: "owned-housing", bladeIds: ["owned-a", "owned-b"], bladeStaggerMs: [0, 40], colors: { edge: "#abcdef" } }],
    backpack: { modelId: "field-pack", state: "open", contents: { main: [{ kind: "tool", itemId: "display-tool" }] }, colors: { shell: "#123456" } },
    belt: { beltId: "standard", items: [{ mount: "hip-left", kind: "pouch", itemId: "display-pouch", color: "#555555" }], colors: { strap: "#222222", "loincloth-back": "#444444" } },
    maskAttachments: [{ socket: "chin", attachmentId: "teeth-row", color: "#cccccc" }],
    dreadColors: { hair: "#111111", tips: "#333333", ornament: "#555555" },
  };
  const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance: { ...original.appearance, assembliesV188 } })));
  assert.deepEqual(restored.appearance.assembliesV188, assembliesV188);
  assert.deepEqual(restored.loadout, original.loadout);
  assert.deepEqual(restored.inventory, original.inventory);
});
