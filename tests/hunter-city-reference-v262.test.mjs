import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialCityReferenceV262";',
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/producedArsenal";',
  'export { modularWeaponKit } from "./app/game/modularWeapons";',
  'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185";',
  'export { hunterCustomizationCoverageTotalsV258 } from "./app/game/hunterCustomizationCoverageV249";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const referenceId = "v182-illfonic-gauntlet-city-hunter-97-wrist-launcher";
const modelId = "city-wrist-launcher-phg";

test("the City PHG reference exposes only its exact existing wrist launcher and preserves its source identity", () => {
  const links = api.hunterOfficialCityReferenceLinksV262();
  assert.equal(links.length, 1);
  const [link] = links, ref = api.references.find(row => row.id === referenceId);
  assert.equal(ref.slot, "gauntlet");
  assert.equal(ref.integration, "reference-a-illustrer");
  assert.equal(link.referenceId, referenceId);
  assert.equal(link.sourceLinkV260.referenceSourceUrl, ref.sourceUrl);
  assert.equal(link.entry.id, modelId);
  assert.equal(link.entry.binding.id, "wrist-cannon");
  assert.deepEqual(link.entry.referenceIds, ["v275-city-wrist-launcher-phg-reference"]);
  assert.deepEqual(api.hunterOfficialArsenalLinksV251(referenceId).map(row => row.entry.id), [modelId]);
  assert.equal(link.visuals.length, 1);
  assert.equal(link.visuals[0].artStatus, "generated-unvalidated");
  assert.equal(link.visuals[0].canonicalFidelity, "not-certified-1-to-1");
  const base = api.defaultSave();
  for (const other of ["assassin-wrist-cannon-neca", "city-plasma-caster", "city-neca-short-mount-study-v261", "city-net-launcher"])
    assert.strictEqual(api.applyHunterOfficialVariantV181(base.appearance, referenceId, other), base.appearance);
  assert.deepEqual(api.hunterOfficialArsenalLinksV251("v182-illfonic-arme-secondaire-city-hunter-97-classic-combistick"), [],
    "an exact PHG launcher link does not borrow the NECA combistick");
});

test("City selection restores appearance on three bodies without granting equipment or altering inventory", () => {
  const base = api.defaultSave(), link = api.hunterOfficialArsenalLinksV251(referenceId)[0];
  for (const body of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"]) {
    const appearance = api.applyHunterMorphologyProfileV185(base.appearance, body), before = structuredClone(appearance);
    const chosen = api.applyHunterOfficialVariantV181(appearance, referenceId, modelId);
    assert.equal(chosen.officialSelectionsV181.gauntlet, referenceId);
    assert.equal(chosen.producedArsenalSelections["wrist-cannon"], modelId);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...base, appearance: chosen })));
    assert.equal(restored.appearance.officialSelectionsV181.gauntlet, referenceId);
    assert.equal(api.producedArsenalVisualFor(restored.appearance, "wrist-cannon").id, modelId);
    assert.equal(api.hunterOfficialArsenalSelectedV251(restored.appearance, link), true);
    assert.equal(restored.appearance.morphologyProfileIdV185, appearance.morphologyProfileIdV185);
    assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
    assert.deepEqual(restored.inventory, base.inventory);
    assert.deepEqual(restored.loadout, base.loadout);
    assert.deepEqual(appearance, before);
    const referenceOnly = api.applyHunterOfficialVariantV181(appearance, referenceId);
    assert.deepEqual(referenceOnly.producedArsenalSelections, appearance.producedArsenalSelections);
    const locked = { ...restored, inventory: { ...restored.inventory,
      unlockedWeaponIds: restored.inventory.unlockedWeaponIds.filter(id => id !== "wrist-cannon") } };
    const attempt = api.equipProducedArsenal(locked, modelId);
    assert.equal(attempt.ok, false); assert.equal(attempt.failure, "locked");
    assert.strictEqual(attempt.save, locked);
  }
});

test("City's sole master retains its bytes, native aperture and placement without becoming a modular kit", async () => {
  const visual = api.hunterOfficialCityReferenceLinksV262()[0].visuals[0];
  assert.equal(api.modularWeaponKit(modelId), null);
  const bytes = readPublicAssetV252(root, visual.src);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "5d56fa4c9cc5bd23be4cddaaac1f7a8b343515edfbd041ac322d6444e05f6a55");
  assert.equal(bytes.length, 1755081);
  const image = await sharp(bytes).metadata(), alpha = await sharp(bytes).extractChannel("alpha").stats();
  assert.equal(image.width, 1774); assert.equal(image.height, 887); assert.equal(image.hasAlpha, true);
  assert.ok(alpha.channels[0].max > 0 && alpha.channels[0].min < 255);
  assert.deepEqual(visual.muzzle, { x: 1650, y: 448 });
  assert.deepEqual(visual.pivot, { x: 850, y: 530 });
  assert.deepEqual(visual.registration, { anchor: "wrist-cannon", rigPivot: { x: 197.2, y: 185.8 },
    longSideRigPx: 80, rotationDegrees: 0, status: "working-placement" });
});

test("stale source registrations fail closed and one missing reference becomes one existing-model link", () => {
  const spec = api.HUNTER_OFFICIAL_CITY_REFERENCE_V262[0], model = api.producedArsenalById(modelId);
  assert.deepEqual(api.hunterOfficialCityReferenceLinksV262([model, model], [spec]), []);
  assert.deepEqual(api.hunterOfficialCityReferenceLinksV262([model], [spec, spec]), []);
  for (const delta of [{ assetSha256: "0".repeat(64) }, { assetSourceUrl: "https://example.invalid/similar-city" },
    { sourceReferenceId: "city-plasma-caster-reference" }, { modelId: "assassin-wrist-cannon-neca" },
    { weaponId: "plasma-caster" }, { state: "folded" }])
    assert.deepEqual(api.hunterOfficialCityReferenceLinksV262(api.PRODUCED_ARSENAL, [{ ...spec, ...delta }]), []);
  const totals = api.hunterCustomizationCoverageTotalsV258();
  assert.equal(totals.referenceCount, 408);
  assert.equal(totals.arsenalReferenceCount, 69);
  assert.equal(totals.referenceOnlyCount, 228);
  assert.equal(totals.producedStudyCount, 5);
  assert.equal(totals.missingArtCount, 223);
});
