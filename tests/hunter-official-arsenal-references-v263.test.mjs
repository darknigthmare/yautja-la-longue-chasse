import { assertProducedArsenalSourceCompositionV329 } from "./helpers/produced-arsenal-sources-v329.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { build, stop } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialArsenalReferencesV263";',
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/producedArsenal";',
  'export { modularWeaponKit } from "./app/game/modularWeapons";',
  'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185";',
  'export { hunterCustomizationCoverageTotalsV258 } from "./app/game/hunterCustomizationCoverageV249";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
stop();
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const links = api.hunterOfficialArsenalReferenceLinksV263();
const mappings = [
  ["arme-phganubis-anubis-eye-of-ra", "anubis-eye-of-ra-phg"],
  ["official-v181-arme-witch-drone", "witch-scout-drone-phg"],
  ["arme-necadek-neca-dek-fouet-de-razor-grass", "dek-whip-neca"],
  ["gauntlet-necalaser-lasershot-bouclier-de-poignet-detachable", "lasershot-wrist-shield-neca"],
  ["v185-feral-prey-screen-gauntlet-feral-camo-reveal-gauntlet-a-attaches", "feral-gauntlet-neca"],
  ["v182-viper-bras-droit-viper-gauntlet-lame-droit", "viper-wrist-gauntlet-right-neca"],
  ["v182-viper-bras-gauche-viper-gauntlet-lame-gauche", "viper-wrist-gauntlet-left-neca"],
  ["v182-kwei-bouclier-kwei-bouclier", "kwei-shield-badlands"],
  ["v182-illfonic-arme-secondaire-cleopatra-skin-de-smart-disc", "cleopatra-ancient-disc-phg"],
  ["v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche", "clan-leader-tentacle-neca"],
];

test("ten exact catalogue references reuse their historical source, edition, bytes and placement", () => {
  assert.deepEqual(links.map(link => [link.referenceId, link.entry.id]), mappings);
  for (const link of links) {
    const reference = api.references.find(row => row.id === link.referenceId), spec = link.sourceLinkV260;
    assert.equal(reference.slot, spec.slot);
    assert.equal(reference.sourceUrl, spec.referenceSourceUrl);
    assert.equal(reference.integration, "reference-a-illustrer", "historical metadata is not rewritten");
    assert.deepEqual(api.hunterOfficialArsenalLinksV251(reference.id).map(row => row.entry.id), [spec.modelId]);
    assert.ok(!link.entry.referenceIds.includes(reference.id), "a bridge does not rename the original production source");
    assert.equal(link.entry.artStatus, "generated-unvalidated");
    assert.equal(link.entry.canonicalFidelity, "not-certified-1-to-1");
    assert.equal(link.visuals[0].sha256, spec.assetSha256);
    assert.deepEqual(link.visuals[0].registration, spec.placement.registration);
  }
});

test("all ten actual catalogue selections survive normalization on three anatomies without granting equipment", () => {
  const original = api.defaultSave("2026-12-10T00:00:00.000Z");
  for (const body of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"]) {
    const appearance = api.applyHunterMorphologyProfileV185(original.appearance, body), before = structuredClone(appearance);
    for (const link of links) {
      const spec = link.sourceLinkV260;
      const chosen = api.applyHunterOfficialVariantV181(appearance, spec.referenceId, spec.modelId);
      const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance: chosen })));
      assert.equal(restored.appearance.officialSelectionsV181[spec.slot], spec.referenceId);
      assert.equal(restored.appearance.producedArsenalSelections[spec.weaponId], spec.modelId);
      assert.equal(api.producedArsenalVisualFor(restored.appearance, spec.weaponId).id, spec.assetId);
      assert.equal(api.hunterOfficialArsenalSelectedV251(restored.appearance, link), true);
      assert.equal(restored.appearance.morphologyProfileIdV185, appearance.morphologyProfileIdV185);
      assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
      assert.deepEqual(restored.inventory, original.inventory);
      assert.deepEqual(restored.loadout, original.loadout);
      const referenceOnly = api.applyHunterOfficialVariantV181(appearance, spec.referenceId);
      assert.deepEqual(referenceOnly.producedArsenalSelections, appearance.producedArsenalSelections);
    }
    assert.deepEqual(appearance, before);
  }
});

test("appearance links keep the real family acquisition and Badlands era gates", () => {
  const original = api.defaultSave("2026-12-10T00:00:00.000Z");
  for (const link of links) {
    const spec = link.sourceLinkV260;
    const selected = { ...original, appearance: api.applyHunterOfficialVariantV181(original.appearance, spec.referenceId, spec.modelId) };
    const locked = { ...selected, inventory: { ...selected.inventory,
      unlockedWeaponIds: selected.inventory.unlockedWeaponIds.filter(id => id !== spec.weaponId) } };
    const rejected = api.equipProducedArsenal(locked, spec.modelId);
    assert.equal(rejected.ok, false); assert.equal(rejected.failure, "locked"); assert.strictEqual(rejected.save, locked);
    // Isolated owned-family fixture: no campaign progression or real save grant.
    const owned = { ...selected, inventory: { ...selected.inventory,
      unlockedWeaponIds: [...new Set([...selected.inventory.unlockedWeaponIds, spec.weaponId])],
      armorUpgrades: { ...selected.inventory.armorUpgrades, [selected.loadout.armorId]: 100 } } };
    const equipped = api.equipProducedArsenal(owned, spec.modelId);
    if (["dek-whip-neca", "kwei-shield-badlands"].includes(spec.modelId)) {
      assert.equal(equipped.failure, "era-unavailable", "a catalogue appearance cannot skip the far-future chronology gate");
      assert.strictEqual(equipped.save, owned);
    } else {
      assert.equal(equipped.ok, true, spec.modelId);
      assert.ok(equipped.save.loadout.weaponIds.includes(spec.weaponId));
      assert.equal(equipped.save.appearance.producedArsenalSelections[spec.weaponId], spec.modelId);
      assert.deepEqual(equipped.save.inventory, owned.inventory);
    }
  }
});

test("incorrect source, placement, side or duplicate registrations fail closed", () => {
  for (const spec of api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263) {
    const model = api.producedArsenalById(spec.modelId);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV263([model, model], [spec]), []);
    assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV263([model], [spec, spec]), []);
    for (const delta of [{ assetSha256: "0".repeat(64) }, { sourceReferenceId: "other-edition" },
      { assetSourceUrl: "https://example.invalid/similar" }, { modelId: "jungle-plasmacaster" },
      { state: "unmeasured-state" }, { identityKind: "new-model" },
      { placement: { ...spec.placement, pivot: { x: spec.placement.pivot.x + 1, y: spec.placement.pivot.y } } },
      { placement: { ...spec.placement, registration: { ...spec.placement.registration, longSideRigPx: 300 } } },
      { placement: { ...spec.placement, registration: { ...spec.placement.registration, wristSide: spec.placement.registration.wristSide === "left" ? "right" : "left" } } },
      { placement: { ...spec.placement, registration: { ...spec.placement.registration, flipX: true } } },
      { placement: { ...spec.placement, registration: { ...spec.placement.registration, shoulderBone: "casterShoulderMount" } } },
    ]) assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV263(api.PRODUCED_ARSENAL, [{ ...spec, ...delta }]), []);
  }
});

test("unsupported editions, missing sides and incomplete pairs remain open", () => {
  for (const id of ["official-v181-arme-exalted-dual-swords", "v182-kenner13-arme-renegade-armes-kenner-reinventees",
    "v182-illfonic-arme-secondaire-city-hunter-97-classic-combistick"])
    assert.deepEqual(api.hunterOfficialArsenalLinksV251(id), [], id);
  const original = api.defaultSave().appearance;
  for (const [ref, wrong] of [[mappings[5][0], mappings[6][1]], [mappings[6][0], mappings[5][1]],
    [mappings[8][0], "golden-angel-smart-disc-neca"], [mappings[4][0], "jotun-shock-gauntlet-phg"]])
    assert.strictEqual(api.applyHunterOfficialVariantV181(original, ref, wrong), original);
  const right = api.applyHunterOfficialVariantV181(original, mappings[5][0], mappings[5][1]);
  const left = api.applyHunterOfficialVariantV181(right, mappings[6][0], mappings[6][1]);
  assert.equal(left.producedArsenalSelections.wristblades, mappings[6][1]);
  assert.equal(api.hunterOfficialArsenalSelectedV251(left, links[5]), false);
  assert.equal(api.hunterOfficialArsenalSelectedV251(left, links[6]), true);
  assert.equal(api.producedArsenalWristbladeBone(links[5].visuals[0]), "armBackLower");
  assert.equal(api.producedArsenalWristbladeBone(links[6].visuals[0]), "armFrontLower");
});

test("all reused masters and native pieces preserve their real pixels and dimensions", async t => {
  const sources = new Map();
  for (const link of links) for (const visual of link.entry.visuals) {
    sources.set(visual.src, visual);
    const kit = api.modularWeaponKit(visual.id);
    if (kit) assert.equal(kit.masterSha256, visual.sha256);
    for (const part of kit?.parts ?? []) sources.set(part.src, part);
  }
  for (const image of sources.values()) {
    const bytes = readPublicAssetV252(root, image.src);
    assert.ok(bytes, image.src);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), image.sha256, image.src);
    assert.equal(bytes.length, image.bytes);
    const metadata = await sharp(bytes).metadata(), alpha = await sharp(bytes).extractChannel("alpha").stats();
    assert.equal(metadata.width, image.width ?? image.sourceRect.width);
    assert.equal(metadata.height, image.height ?? image.sourceRect.height);
    assert.equal(metadata.hasAlpha, true);
    assert.ok(alpha.channels[0].max > 0 && alpha.channels[0].min < 255);
  }
  t.diagnostic(`${sources.size} unchanged master/part assets, including both Dek poses`);
});

test("coverage adds ten links and zero physical models; Cleopatra is explicitly an appearance", () => {
  const manifest = JSON.parse(readFileSync(root + "app/game/data/officialArsenalReferenceLinksV263.json", "utf8"));
  assert.equal(manifest.newPhysicalModels, 0); assert.equal(manifest.newAssets, 0);
  assertProducedArsenalSourceCompositionV329(api);
  assert.deepEqual(api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V263.filter(s => s.identityKind === "existing-appearance")
    .map(s => s.modelId), ["cleopatra-ancient-disc-phg"]);
  const totals = api.hunterCustomizationCoverageTotalsV258();
  assert.equal(totals.referenceCount, 408); assert.equal(totals.arsenalReferenceCount, 73);
  assert.equal(totals.referenceOnlyCount, 224); assert.equal(totals.producedStudyCount, 4);
  assert.equal(totals.missingArtCount, 220);
});
