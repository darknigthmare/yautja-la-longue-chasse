import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialArsenalReferencesV264";',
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
  "arme-phganubis-anubis-eye-of-ra",
  "v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames"
];
const specs = api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V264
  .filter(spec => historicalReferenceIds.includes(spec.referenceId));
assert.deepEqual(specs.map(spec => spec.referenceId).sort(), [...historicalReferenceIds].sort(),
  "every original reference remains registered exactly once");

test("two same-edition catalogue choices expose their installed models without replacing source identities", () => {
  const links = api.hunterOfficialArsenalReferenceLinksV264().filter(link => historicalReferenceIds.includes(link.referenceId));
  assert.equal(links.length, 2);
  assert.deepEqual(specs.map(spec => spec.referenceId).sort(), [
    "arme-phganubis-anubis-eye-of-ra", "v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames",
  ].sort());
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
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV264([model, model], [spec]), []);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV264([model], [spec, spec]), []);
    for (const delta of [{ assetSha256: "0".repeat(64) }, { assetSourceUrl: "https://example.invalid/similar" },
      { sourceReferenceId: "other-edition" }, { modelId: "jungle-plasmacaster" },
      { weaponId: "plasma-caster" }, { state: "folded" }])
      assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV264(api.PRODUCED_ARSENAL, [{ ...spec, ...delta }]), []);
  }
  for (const rejected of ["v186-armored-lost-neca-variant-arme-armored-lost-armement-series-11-a-preciser",
    "v182-kenner13-arme-renegade-armes-kenner-reinventees"])
    assert.deepEqual(api.hunterOfficialArsenalLinksV251(rejected), [], "another edition is not silently substituted");
  const ahab = specs.find(spec => spec.modelId === "ahab-wrist-blades-three-neca");
  const two = api.producedArsenalById("ahab-wrist-blades-neca");
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV264(api.PRODUCED_ARSENAL,
    [{ ...ahab, modelId: two.id, assetId: two.defaultAssetId }]), [], "two blades cannot impersonate the three-blade source");
});

test("the two original masters retain exact bytes, usable alpha and an unclipped visible silhouette", async () => {
  for (const link of api.hunterOfficialArsenalReferenceLinksV264().filter(link => historicalReferenceIds.includes(link.referenceId))) {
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
  assert.equal(new Set(specs.map(spec => spec.modelId)).size, 2);
  const studies = api.HUNTER_OFFICIAL_PART_ART_STUDIES_V215;
  assert.equal(studies.length, 6, "no original study record is deleted or promoted");
  for (const study of studies) {
    assert.equal(study.status, "generated-study");
    assert.equal(study.rigReady, false);
    assert.equal(study.humanArtValidated, false);
    assert.equal(study.canonicalFidelity, "not-certified-1-to-1");
  }
  const studyCoverage = studies.map(study => {
    const reference = api.references.find(item => item.id === study.referenceId);
    assert.ok(reference);
    assert.equal(reference.integration, "reference-a-illustrer");
    return { id: study.referenceId, totals: api.hunterCustomizationCoverageTotalsV258([reference]) };
  });
  assert.deepEqual(studyCoverage.filter(row => row.totals.producedStudyCount === 1).map(row => row.id).sort(), [
    "v183-ahab-dos-ornement-ahab-support-dorsal-pour-engineer-gun",
    "v183-ahab-bras-droit-ahab-gauntlet-droit-ultimate",
    "v183-ahab-armure-dos-ahab-cape-textile",
    "v183-city-main-alternative-city-hunter-cinq-mains-alternatives",
  ].sort(), "the four unresolved studies keep their source identities");
  for (const id of ["v183-ahab-lames-poignet-ahab-gauntlet-a-2-lames",
    "v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames"]) {
    const row = studyCoverage.find(item => item.id === id);
    assert.equal(row.totals.arsenalReferenceCount, 1);
    assert.equal(row.totals.producedStudyCount, 0);
    assert.equal(row.totals.missingArtCount, 0);
  }
  assert.equal(studies.some(study => study.referenceId === "arme-phganubis-anubis-eye-of-ra"), false);
  const current = api.hunterCustomizationCoverageTotalsV258();
  assert.equal(current.referenceOnlyCount, 224);
  assert.equal(current.producedStudyCount, 4);
  assert.equal(current.missingArtCount, 220);
  assert.equal(current.referenceOnlyCount, current.producedStudyCount + current.missingArtCount,
    "Ahab leaves an unlinked study; Anubis leaves the missing-art set");
  const three = api.producedArsenalById("ahab-wrist-blades-three-neca");
  const two = api.producedArsenalById("ahab-wrist-blades-neca");
  assert.notEqual(three.id, two.id);
  assert.notEqual(three.defaultAssetId, two.defaultAssetId);
  assert.deepEqual(three.visuals.map(visual => visual.state), ["default"]);
});


test("one produced blade and a duplicate render instance cannot claim the complete Exalted pair", async () => {
  const source = JSON.parse(await readFile(new URL("../production/modular-weapons-20261207/specs/exalted-dual-swords-phg.json", import.meta.url), "utf8"));
  assert.equal(source.masterBladeCount, 1);
  assert.equal(source.dualIdentityConfirmed, false);
  const referenceId = "official-v181-arme-exalted-dual-swords";
  const reference = api.references.find(item => item.id === referenceId);
  const model = api.producedArsenalById("exalted-dual-swords-phg");
  const visual = model.visuals.find(item => item.id === model.defaultAssetId);
  const incomplete = { referenceId, slot: reference.slot, modelId: model.id, assetId: visual.id,
    assetSha256: visual.sha256, sourceReferenceId: model.referenceIds[0],
    referenceSourceUrl: reference.sourceUrl, assetSourceUrl: reference.sourceUrl,
    primaryEvidenceUrl: reference.sourceUrl, weaponId: "sword", state: "default",
    note: "One retained master does not prove a complete pair." };
  assert.equal(api.hunterOfficialArsenalReferenceLinksV260([model], [incomplete]).length, 1,
    "the negative fixture has genuine source pins; absence of pair evidence is the missing condition");
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV264([model], [incomplete]), [],
    "one produced blade cannot claim the complete Exalted pair");
  assert.deepEqual(api.hunterOfficialArsenalLinksV251(referenceId), [],
    "the catalogue must keep the unresolved pair unavailable");
  const renamed = { ...incomplete, referenceId: "not-a-pair-reference" };
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV264([model], [renamed]), [],
    "renaming a reference cannot turn the same single master into a confirmed pair");
});
