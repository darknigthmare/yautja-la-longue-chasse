import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialCityCasterV259";',
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/producedArsenal";',
  'export { modularWeaponKit } from "./app/game/modularWeapons";',
  'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const referenceId = "city-plasma-caster-reference";
const modelId = "city-plasma-caster";

test("City's new catalogue row resolves its existing cannon, never Jungle or the separate blast accessory", () => {
  const rows = api.references.filter(row => row.id === referenceId);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].slot, "plasmacaster");
  assert.equal(rows[0].sourceLevel, "catalogue-secondaire");
  const links = api.hunterOfficialArsenalLinksV251(referenceId);
  assert.deepEqual(links.map(link => link.entry.id), [modelId]);
  assert.deepEqual(links[0].visuals.map(visual => visual.id), [modelId]);
  assert.equal(links[0].visuals[0].role, "main");
  assert.equal(links[0].visuals[0].artStatus, "generated-unvalidated");
  assert.equal(links[0].visuals[0].canonicalFidelity, "not-certified-1-to-1");
  assert.deepEqual(api.hunterOfficialArsenalLinksV251("v183-city-plasmacaster-city-hunter-effet-d-explosion-du-canon"), []);
});

test("the preserved City master and two fixed pieces retain their source identities and have no claimed City mount", async () => {
  const visual = api.producedArsenalById(modelId).visuals[0];
  const kit = api.modularWeaponKit(modelId);
  assert.equal(visual.sha256, "001d3efae407cb918fa20507e8386dc2707c4ddf43d85e67e6aa0c59ed98922c");
  assert.equal(kit.masterSha256, visual.sha256);
  assert.equal(kit.includesMount, false);
  assert.equal(api.producedArsenalCasterIncludesMount(visual), false);
  assert.deepEqual(kit.parts.map(part => [part.id, part.joint.type]), [["housing", "fixed"], ["muzzle-section", "fixed"]]);
  for (const asset of [visual, ...kit.parts]) {
    const bytes = readPublicAssetV252(root, asset.src);
    assert.ok(bytes, asset.src);
    assert.equal(bytes.length, asset.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.hasAlpha, true);
  }
  const master = readPublicAssetV252(root, visual.src);
  const metadata = await sharp(master).metadata();
  assert.equal(metadata.width, 1536); assert.equal(metadata.height, 1024);
  assert.deepEqual(visual.muzzle, { x: 1478, y: 510 });
});

test("the actual catalogue action survives save normalization without changing body, inventory or loadout", () => {
  const save = api.defaultSave();
  for (const morphology of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"]) {
    const appearance = api.applyHunterMorphologyProfileV185(save.appearance, morphology);
    const before = structuredClone(appearance);
    const selected = api.applyHunterOfficialVariantV181(appearance, referenceId, modelId);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...save, appearance: selected })));
    assert.equal(restored.appearance.officialSelectionsV181.plasmacaster, referenceId);
    assert.equal(restored.appearance.producedArsenalSelections["plasma-caster"], modelId);
    assert.equal(restored.appearance.morphologyProfileIdV185, appearance.morphologyProfileIdV185);
    assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
    assert.deepEqual(restored.inventory, save.inventory);
    assert.deepEqual(restored.loadout, save.loadout);
    assert.deepEqual(appearance, before);
    assert.equal(api.producedArsenalVisualFor(restored.appearance, "plasma-caster").id, modelId);
  }
});

test("a source-only choice does not equip City, invalid alternatives are rejected and campaign acquisition still gates equip", () => {
  const save = api.defaultSave();
  const sourceOnly = api.applyHunterOfficialVariantV181(save.appearance, referenceId);
  assert.equal(sourceOnly.officialSelectionsV181.plasmacaster, referenceId);
  assert.deepEqual(sourceOnly.producedArsenalSelections, save.appearance.producedArsenalSelections);
  for (const wrong of ["jungle-plasmacaster", "city-plasmacaster-blast-effect", "unknown-caster"]) {
    assert.strictEqual(api.applyHunterOfficialVariantV181(save.appearance, referenceId, wrong), save.appearance);
  }
  const locked = { ...save, inventory: { ...save.inventory,
    unlockedWeaponIds: save.inventory.unlockedWeaponIds.filter(id => id !== "plasma-caster") } };
  const result = api.equipProducedArsenal(locked, modelId);
  assert.equal(result.ok, false); assert.equal(result.failure, "locked");
  assert.strictEqual(result.save, locked);
});
