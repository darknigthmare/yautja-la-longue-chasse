import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialArsenalReferencesV265";',
  'export * from "./app/game/hunterOfficialArsenalReferencesV260";',
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/producedArsenal";',
  'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185";',
  'export { hunterCustomizationCoverageTotalsV258 } from "./app/game/hunterCustomizationCoverageV249";',
  'export { HUNTER_OFFICIAL_PART_ART_STUDIES_V215 } from "./app/game/hunterOfficialPartArtV215";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
// Parallel branches shared a version number; retain this exact historical cohort.
const historicalReferenceIds = [
  "official-v181-arme-witch-drone",
  "gauntlet-necalaser-lasershot-bouclier-de-poignet-detachable",
  "v182-viper-bras-droit-viper-gauntlet-lame-droit",
  "v182-viper-bras-gauche-viper-gauntlet-lame-gauche",
  "v182-kwei-bouclier-kwei-bouclier",
  "v182-illfonic-arme-secondaire-cleopatra-skin-de-smart-disc",
  "v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche"
];
const specs = api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V265
  .filter(spec => historicalReferenceIds.includes(spec.referenceId));
assert.deepEqual(specs.map(spec => spec.referenceId).sort(), [...historicalReferenceIds].sort(),
  "every original reference remains registered exactly once");

test("seven same-edition catalogue choices expose their installed models without replacing source identities", () => {
  const links = api.hunterOfficialArsenalReferenceLinksV265().filter(link => historicalReferenceIds.includes(link.referenceId));
  assert.equal(links.length, 7);
  assert.deepEqual(specs.map(spec => spec.referenceId).sort(), [
  "gauntlet-necalaser-lasershot-bouclier-de-poignet-detachable",
  "official-v181-arme-witch-drone",
  "v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche",
  "v182-illfonic-arme-secondaire-cleopatra-skin-de-smart-disc",
  "v182-kwei-bouclier-kwei-bouclier",
  "v182-viper-bras-droit-viper-gauntlet-lame-droit",
  "v182-viper-bras-gauche-viper-gauntlet-lame-gauche"
]);
  for (const spec of specs) {
    const reference = api.references.find(item => item.id === spec.referenceId);
    const link = links.find(item => item.referenceId === spec.referenceId);
    assert.equal(reference.integration, "reference-a-illustrer");
    assert.equal(reference.slot, spec.slot);
    assert.equal(reference.sourceUrl, spec.referenceSourceUrl);
    assert.ok(link.visuals[0].sourceUrls.includes(spec.assetSourceUrl), "exact source URL is pinned, including edition-specific aliases");
    assert.ok(spec.primaryEvidenceUrl.startsWith("https://"));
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

test("all seven real catalogue actions survive normalization on native and modular bodies without granting gear", () => {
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

test("stale fingerprints, other states and editions cannot pass the V265 source and placement bridge", () => {
  for (const spec of specs) {
    const model = api.producedArsenalById(spec.modelId);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265([model, model], [spec]), []);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265([model], [spec, spec]), []);
    for (const delta of [{ assetSha256: "0".repeat(64) }, { assetSourceUrl: "https://example.invalid/similar" },
      { sourceReferenceId: "other-edition" }, { modelId: "jungle-plasmacaster" },
      { weaponId: "plasma-caster" }, { state: "folded" }])
      assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265(api.PRODUCED_ARSENAL, [{ ...spec, ...delta }]), []);
  }
  for (const rejected of ["v186-armored-lost-neca-variant-arme-armored-lost-armement-series-11-a-preciser",
    "v182-kenner13-arme-renegade-armes-kenner-reinventees"])
    assert.deepEqual(api.hunterOfficialArsenalLinksV251(rejected), [], "another edition is not silently substituted");

});

test("the seven original masters retain exact bytes, usable alpha and an unclipped visible silhouette", async () => {
  for (const link of api.hunterOfficialArsenalReferenceLinksV265().filter(link => historicalReferenceIds.includes(link.referenceId))) {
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


test("a shifted pivot, opposite wrist, changed anchor or malformed placement fails closed", () => {
  for (const spec of specs) {
    const accepted = api.hunterOfficialArsenalReferenceLinksV265(api.PRODUCED_ARSENAL, [spec]);
    assert.equal(accepted.length, 1);
    const placement = spec.placement, registration = placement.registration;
    const changedPlacements = [
      undefined, null, {}, { ...placement, registration: null }, { ...placement, width: placement.width + 1 },
      { ...placement, height: placement.height + 1 }, { ...placement, bounds: null },
      ...["x", "y", "width", "height"].map(key => ({ ...placement,
        bounds: { ...placement.bounds, [key]: placement.bounds[key] + 1 } })),
      { ...placement, pivot: null },
      { ...placement, pivot: { ...placement.pivot, x: placement.pivot.x + 1 } },
      { ...placement, muzzle: { x: 0, y: 0 } },
      ...[{ anchor: "shoulder-cannon" }, { wristSide: registration.wristSide === "left" ? "right" : "left" },
        { rigPivot: { x: registration.rigPivot.x + 1, y: registration.rigPivot.y } },
        { longSideRigPx: registration.longSideRigPx + 1 }, { rotationDegrees: registration.rotationDegrees + 1 },
        { status: "validated" }, { flipX: !registration.flipX }, { shoulderBone: "armBackUpper" }]
        .map(delta => ({ ...placement, registration: { ...registration, ...delta } })),
    ];
    for (const changed of changedPlacements)
      assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265(api.PRODUCED_ARSENAL, [{ ...spec, placement: changed }]), []);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265(api.PRODUCED_ARSENAL,
      [{ ...spec, identityKind: "new-equipment" }]), []);
  }
});

test("changed visible bounds cannot silently rescale an otherwise identical pinned master", () => {
  for (const spec of specs) {
    const model = api.producedArsenalById(spec.modelId);
    const original = model.visuals.find(visual => visual.id === spec.assetId);
    assert.deepEqual(spec.placement.bounds, original.bounds);
    for (const delta of [{ width: original.bounds.width - 1 }, { height: original.bounds.height - 1 },
      { x: original.bounds.x + 1 }, { y: original.bounds.y + 1 }]) {
      const visual = { ...original, bounds: { ...original.bounds, ...delta } };
      const changed = { ...model, visuals: model.visuals.map(item => item.id === visual.id ? visual : item) };
      assert.equal(api.hunterOfficialArsenalReferenceLinksV260([changed], [spec]).length, 1,
        "the negative keeps valid unchanged source identity and SHA pins");
      assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265([changed], [spec]), [],
        "a changed source silhouette bound is part of the placement contract");
    }
    const smaller = { ...original, bounds: { ...original.bounds,
      width: original.bounds.width / 2, height: original.bounds.height / 2 } };
    assert.equal(api.producedArsenalRigPlacement(smaller).scale, api.producedArsenalRigPlacement(original).scale * 2,
      "bounds dimensions affect the actual renderer scale, not merely metadata");
  }
});

test("existing production specifications and modular kits retain edition, side, master and placement pins", async () => {
  const kits = JSON.parse(await readFile(new URL("../app/game/data/modularWeaponKits.json", import.meta.url), "utf8")).kits;
  for (const spec of specs) {
    const source = JSON.parse(await readFile(new URL("../production/modular-weapons-20261207/specs/" + spec.assetId + ".json", import.meta.url), "utf8"));
    const kit = kits.find(item => item.id === spec.assetId);
    assert.equal(source.id, spec.modelId);
    assert.equal(source.binding, spec.weaponId);
    assert.ok(source.sourceUrls.includes(spec.assetSourceUrl));
    assert.deepEqual(source.pivot, spec.placement.pivot);
    assert.deepEqual(source.registration, spec.placement.registration);
    assert.equal(kit.modelId, spec.modelId);
    assert.equal(kit.visualId, spec.assetId);
    assert.equal(kit.masterSha256, spec.assetSha256);
    assert.equal(kit.width, spec.placement.width);
    assert.equal(kit.height, spec.placement.height);
    assert.equal(kit.sourceScale, 1);
    assert.equal(kit.artStatus, "generated-unvalidated");
    assert.equal(kit.canonicalFidelity, "not-certified-1-to-1");
  }
});

test("Viper sides remain alternative choices in one family and Cleopatra remains an appearance", () => {
  const left = specs.find(spec => spec.modelId === "viper-wrist-gauntlet-left-neca");
  const right = specs.find(spec => spec.modelId === "viper-wrist-gauntlet-right-neca");
  const base = api.defaultSave();
  const selectedLeft = api.applyHunterOfficialVariantV181(base.appearance, left.referenceId, left.modelId);
  const selectedRight = api.applyHunterOfficialVariantV181(selectedLeft, right.referenceId, right.modelId);
  assert.equal(selectedLeft.producedArsenalSelections.wristblades, left.modelId);
  assert.equal(selectedRight.producedArsenalSelections.wristblades, right.modelId);
  assert.equal(api.hunterOfficialArsenalSelectedV251(selectedRight, api.hunterOfficialArsenalLinksV251(left.referenceId)[0]), false);
  assert.equal(api.hunterOfficialArsenalSelectedV251(selectedRight, api.hunterOfficialArsenalLinksV251(right.referenceId)[0]), true);
  const normalized = api.normalizeSave({ ...base, appearance: selectedRight });
  assert.equal(normalized.appearance.producedArsenalSelections.wristblades, right.modelId);
  assert.deepEqual(normalized.inventory, base.inventory);
  assert.deepEqual(normalized.loadout, base.loadout);
  assert.equal(left.placement.registration.wristSide, "left");
  assert.equal(right.placement.registration.wristSide, "right");
  assert.equal(api.producedArsenalWristbladeBone(api.hunterOfficialArsenalLinksV251(left.referenceId)[0].visuals[0]), "armFrontLower");
  assert.equal(api.producedArsenalWristbladeBone(api.hunterOfficialArsenalLinksV251(right.referenceId)[0].visuals[0]), "armBackLower");
  assert.equal(specs.find(spec => spec.modelId === "cleopatra-ancient-disc-phg").identityKind, "existing-appearance");
  assert.equal(specs.filter(spec => spec.identityKind === "existing-appearance").length, 1);
});

test("seven references are deduplicated from PR318 while V263, V264 and unresolved studies retain their identities", () => {
  assert.equal(new Set(specs.map(spec => spec.referenceId)).size, 7);
  for (const id of ["arme-phganubis-anubis-eye-of-ra", "arme-necadek-neca-dek-fouet-de-razor-grass",
    "v185-feral-prey-screen-gauntlet-feral-camo-reveal-gauntlet-a-attaches",
    "v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames"]) {
    assert.equal(specs.some(spec => spec.referenceId === id), false, "previous layers own their source links");
    assert.equal(api.hunterOfficialArsenalLinksV251(id).length, 1);
  }
  const subset = specs.map(spec => api.references.find(reference => reference.id === spec.referenceId));
  const subsetTotals = api.hunterCustomizationCoverageTotalsV258([...subset, ...subset]);
  assert.equal(subsetTotals.referenceCount, 7);
  assert.equal(subsetTotals.arsenalReferenceCount, 7);
  assert.equal(subsetTotals.referenceOnlyCount, 0);
  const totals = api.hunterCustomizationCoverageTotalsV258();
  assert.equal(totals.referenceCount, 408);
  assert.equal(totals.arsenalReferenceCount, 73);
  assert.equal(totals.referenceOnlyCount, 224);
  assert.equal(totals.producedStudyCount, 4);
  assert.equal(totals.missingArtCount, 220);
  assert.equal(totals.referenceOnlyCount, totals.producedStudyCount + totals.missingArtCount);
  assert.equal(api.HUNTER_OFFICIAL_PART_ART_STUDIES_V215.length, 6);
  for (const study of api.HUNTER_OFFICIAL_PART_ART_STUDIES_V215) {
    assert.equal(study.status, "generated-study");
    assert.equal(study.rigReady, false);
    assert.equal(study.humanArtValidated, false);
    assert.equal(study.canonicalFidelity, "not-certified-1-to-1");
  }
});

test("the V265 placement contract cannot bypass the V264 incomplete Exalted-pair refusal", () => {
  const model = api.producedArsenalById("exalted-dual-swords-phg"), visual = model.visuals.find(item => item.id === model.defaultAssetId);
  const reference = api.references.find(item => item.id === "official-v181-arme-exalted-dual-swords");
  const incomplete = { referenceId: reference.id, slot: reference.slot, modelId: model.id, assetId: visual.id,
    assetSha256: visual.sha256, sourceReferenceId: model.referenceIds[0], referenceSourceUrl: reference.sourceUrl,
    assetSourceUrl: visual.sourceUrls[0], primaryEvidenceUrl: reference.sourceUrl, weaponId: "sword", state: "default",
    identityKind: "existing-equipment", placement: { width: visual.width, height: visual.height,
      bounds: visual.bounds, pivot: visual.pivot, muzzle: visual.muzzle, registration: visual.registration }, note: "one blade is not a complete pair" };
  assert.equal(api.hunterOfficialArsenalReferenceLinksV260([model], [incomplete]).length, 1);
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265([model], [incomplete]), []);
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV265([model], [{ ...incomplete, referenceId: "renamed-incomplete-pair" }]), []);
  assert.deepEqual(api.hunterOfficialArsenalLinksV251(reference.id), []);
});
