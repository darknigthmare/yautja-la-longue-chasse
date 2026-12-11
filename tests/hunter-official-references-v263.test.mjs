import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialArsenalReferencesV263";',
  'export * from "./app/game/hunterOfficialArsenalReferencesV260";',
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/producedArsenal";',
  'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185";',
  'export { hunterCustomizationCoverageTotalsV258 } from "./app/game/hunterCustomizationCoverageV249";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
// Parallel branches shared a version number; retain this exact historical cohort.
const historicalReferenceIds = [
  "v185-feral-prey-screen-gauntlet-feral-camo-reveal-gauntlet-a-attaches",
  "arme-necadek-neca-dek-fouet-de-razor-grass"
];
const specs = api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263
  .filter(spec => historicalReferenceIds.includes(spec.referenceId));
assert.deepEqual(specs.map(spec => spec.referenceId).sort(), [...historicalReferenceIds].sort(),
  "every original reference remains registered exactly once");

test("two same-edition catalogue choices expose their installed models without replacing source identities", () => {
  const links = api.hunterOfficialArsenalReferenceLinksV263().filter(link => historicalReferenceIds.includes(link.referenceId));
  assert.equal(links.length, 2);
  for (const spec of specs) {
    const reference = api.references.find(item => item.id === spec.referenceId);
    const link = links.find(item => item.referenceId === spec.referenceId);
    assert.equal(reference.integration, "reference-a-illustrer");
    assert.equal(reference.slot, spec.slot);
    assert.equal(reference.sourceUrl, spec.referenceSourceUrl);
    assert.equal(spec.referenceSourceUrl, spec.assetSourceUrl, "same manufacturer edition, not a name-only match");
    assert.equal(link.entry.id, spec.modelId);
    assert.equal(link.entry.binding.id, spec.weaponId);
    assert.ok(link.entry.referenceIds.includes(spec.sourceReferenceId));
    assert.equal(link.entry.referenceIds.includes(spec.referenceId), false, "historical model identity is retained");
    assert.deepEqual(api.hunterOfficialArsenalLinksV251(spec.referenceId).map(item => item.entry.id), [spec.modelId]);
    assert.equal(link.visuals.length, 1);
    assert.equal(link.visuals[0].id, spec.assetId);
    assert.equal(link.visuals[0].state, spec.state);
    assert.equal(link.visuals[0].artStatus, "generated-unvalidated");
    assert.equal(link.visuals[0].canonicalFidelity, "not-certified-1-to-1");
    const base = api.defaultSave().appearance;
    assert.strictEqual(api.applyHunterOfficialVariantV181(base, spec.referenceId, "jungle-plasmacaster"),
      base, "invalid model must preserve the caller object");
  }
});

test("both real catalogue actions survive normalization on native and modular bodies without granting gear", () => {
  const base = api.defaultSave();
  for (const body of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"]) for (const spec of specs) {
    const appearance = api.applyHunterMorphologyProfileV185(base.appearance, body);
    const before = structuredClone(appearance);
    const chosen = api.applyHunterOfficialVariantV181(appearance, spec.referenceId, spec.modelId);
    assert.equal(chosen.officialSelectionsV181[spec.slot], spec.referenceId);
    assert.equal(chosen.producedArsenalSelections[spec.weaponId], spec.modelId);
    const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...base, appearance: chosen })));
    assert.equal(restored.appearance.officialSelectionsV181[spec.slot], spec.referenceId);
    assert.equal(restored.appearance.producedArsenalSelections[spec.weaponId], spec.modelId);
    assert.equal(restored.appearance.morphologyProfileIdV185, appearance.morphologyProfileIdV185);
    assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
    assert.deepEqual(restored.inventory, base.inventory);
    assert.deepEqual(restored.loadout, base.loadout);
    assert.deepEqual(appearance, before, "selection leaves its input unchanged");
    const referenceOnly = api.applyHunterOfficialVariantV181(appearance, spec.referenceId);
    assert.deepEqual(referenceOnly.producedArsenalSelections, appearance.producedArsenalSelections);
    const locked = { ...restored, inventory: { ...restored.inventory,
      unlockedWeaponIds: restored.inventory.unlockedWeaponIds.filter(id => id !== spec.weaponId) } };
    const attempt = api.equipProducedArsenal(locked, spec.modelId);
    assert.equal(attempt.ok, false);
    assert.equal(attempt.failure, "locked");
    assert.strictEqual(attempt.save, locked);
  }
});

test("stale fingerprints, other states and editions cannot pass either source bridge", () => {
  for (const spec of specs) {
    const model = api.producedArsenalById(spec.modelId);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV263([model, model], [spec]), []);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV263([model], [spec, spec]), []);
    for (const delta of [{ assetSha256: "0".repeat(64) }, { assetSourceUrl: "https://example.invalid/similar" },
      { sourceReferenceId: "other-edition" }, { modelId: "jungle-plasmacaster" },
      { weaponId: "plasma-caster" }, { state: "folded" }])
      assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV263(api.PRODUCED_ARSENAL, [{ ...spec, ...delta }]), []);
  }
  assert.deepEqual(api.hunterOfficialArsenalLinksV251("gauntlet-phgsteam-feral-avant-bras-et-mecanisme-de-bouclier"), [],
    "NECA Camo Reveal does not claim the PHG edition");
});

test("the two original masters retain exact bytes, usable alpha and an unclipped visible silhouette", async () => {
  for (const link of api.hunterOfficialArsenalReferenceLinksV263().filter(link => historicalReferenceIds.includes(link.referenceId))) {
    const visual = link.visuals[0], bytes = readPublicAssetV252(root, visual.src);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), visual.sha256);
    assert.equal(bytes.length, visual.bytes);
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.width, visual.width);
    assert.equal(metadata.height, visual.height);
    assert.equal(metadata.hasAlpha, true);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let visible = 0, transparent = 0, minX = info.width, minY = info.height, maxX = -1, maxY = -1;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const alpha = data[(y * info.width + x) * info.channels + info.channels - 1];
      if (alpha === 0) transparent++;
      if (alpha > 2) { visible++; minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
    }
    assert.ok(visible > 0 && transparent > 0);
    assert.ok(minX > 0 && minY > 0 && maxX < info.width - 1 && maxY < info.height - 1,
      "alpha 1/2 source residue is preserved but cannot be mistaken for a clipped opaque contour");
    assert.ok(visual.pivot.x >= 0 && visual.pivot.x <= info.width && visual.pivot.y >= 0 && visual.pivot.y <= info.height);
  }
});

test("the added references count once each while their other states remain the same existing model", () => {
  const references = specs.map(spec => api.references.find(item => item.id === spec.referenceId));
  const totals = api.hunterCustomizationCoverageTotalsV258([...references, ...references]);
  assert.equal(totals.referenceCount, 408);
  assert.equal(totals.arsenalReferenceCount, 73);
  assert.equal(totals.referenceOnlyCount, 224);
  assert.equal(totals.missingArtCount, 220);
  const whip = api.producedArsenalById("dek-whip-neca");
  assert.deepEqual(whip.visuals.map(visual => visual.state).sort(), ["coiled", "extended"]);
});

test("Crossbolt's existing reference follows the corrected V280 master and refuses its stale source calibration", () => {
  const id = "v184-feral-arme-feral-crossbolt-gun";
  const spec = api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V260.find(row => row.referenceId === id);
  const links = api.hunterOfficialArsenalLinksV251(id);
  assert.equal(links.length, 1);
  assert.equal(spec.assetId, "feral-crossbolt-gun-phg-v280");
  assert.equal(spec.sourceReferenceId, "phg-feral-crossbolt-official-v280");
  assert.equal(spec.assetSha256, "d12932916f1fe79fa17d402deedb8767c7065cfa0506e48da4f9b560bfb78fd4");
  assert.equal(spec.assetSourceUrl, "https://store.steampowered.com/app/3189160/Predator_Hunting_Grounds_Feral_Predator/");
  assert.equal(links[0].entry.id, "feral-crossbolt-gun-phg");
  assert.equal(links[0].entry.binding.id, "spear-gun");
  assert.equal(links[0].visuals[0].id, spec.assetId);
  assert.equal(links[0].visuals[0].muzzle.x, 2115);
  assert.equal(links[0].visuals[0].muzzle.y, 260);
  const stale = { ...spec, assetId: "feral-crossbolt-gun-phg",
    assetSha256: "21cbe057d9c577abb1e4a713f8a8862eb5b7c50990b418463a3ddca09fdf28f0",
    sourceReferenceId: "v275-feral-crossbolt-gun-phg-reference",
    assetSourceUrl: "https://forum.predator.illfonic.com/uploads/default/original/3X/7/6/76d1b2b8944eddf7bbf1e15b84e1db82dbfed04e.jpeg" };
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV260(api.PRODUCED_ARSENAL, [stale]), []);
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV260(api.PRODUCED_ARSENAL,
    [{ ...spec, assetSha256: stale.assetSha256 }]), []);
});
