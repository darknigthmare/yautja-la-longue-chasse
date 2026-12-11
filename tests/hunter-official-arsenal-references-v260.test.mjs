import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import sharp from "sharp";
import { readPublicAssetV252 } from "../scripts/lib/read-public-asset-v252.mjs";

const root = new URL("../", import.meta.url).pathname;
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialArsenalReferencesV260";',
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/producedArsenal";',
  'export { modularWeaponKit } from "./app/game/modularWeapons";',
  'export { hunterCustomizationCoverageTotalsV258 } from "./app/game/hunterCustomizationCoverageV249";',
  'export { applyHunterOfficialVariantV181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181";',
  'export { applyHunterMorphologyProfileV185 } from "./app/game/hunterMorphologyProfilesV185";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const links = api.hunterOfficialArsenalReferenceLinksV260();
const mappings = [
  ["arme-phgfather-father-yautja-sword", "father-yautja-sword-phg"],
  ["arme-phgjotun-jotun-shock-gauntlet", "jotun-shock-gauntlet-phg"],
  ["gauntlet-phgjotun-jotun-shock-gauntlet", "jotun-shock-gauntlet-phg"],
  ["v182-illfonic-arme-samurai-katana", "samurai-katana-phg"],
  ["arme-phgoni-oni-chain-whip", "oni-chain-whip-phg"],
  ["v184-feral-arme-feral-crossbolt-gun", "feral-crossbolt-gun-phg"],
  ["arme-phgvalkyrie-valkyrie-norse-hammer", "valkyrie-norse-hammer-phg"],
  ["v182-golden-arme-secondaire-golden-angel-smart-disc", "golden-angel-smart-disc-neca"],
  ["plasmacaster-necalaser-lasershot-assault-cannon-et-cable-grappin", "lasershot-assault-cannon-neca"],
];

test("nine historical source records expose eight exact existing models without replacing their provenance", () => {
  assert.deepEqual(links.map(link => [link.referenceId, link.entry.id]), mappings);
  assert.equal(new Set(links.map(link => link.entry.id)).size, 8);
  for (const link of links) {
    const ref = api.references.find(row => row.id === link.referenceId);
    assert.ok(ref);
    assert.equal(ref.slot, link.sourceLinkV260.slot);
    assert.equal(ref.sourceUrl, link.sourceLinkV260.referenceSourceUrl);
    assert.equal(ref.integration, "reference-a-illustrer", "historical reference metadata is retained");
    assert.deepEqual(api.hunterOfficialArsenalLinksV251(ref.id).map(item => item.entry.id), [link.entry.id]);
    assert.ok(!link.entry.referenceIds.includes(ref.id), "source identities were not relabelled");
    assert.equal(link.visuals[0].artStatus, "generated-unvalidated");
    assert.equal(link.visuals[0].canonicalFidelity, "not-certified-1-to-1");
  }
});

test("the actual catalogue selection survives normalization on native and modular bodies without inventory or loadout changes", () => {
  const original = api.defaultSave();
  for (const morphology of ["classic-jungle-screen", "super-berserker-screen", "hornhead-life-and-death"]) {
    const appearance = api.applyHunterMorphologyProfileV185(original.appearance, morphology);
    const before = structuredClone(appearance);
    for (const [referenceId, modelId] of mappings) {
      const link = api.hunterOfficialArsenalLinksV251(referenceId)[0];
      const chosen = api.applyHunterOfficialVariantV181(appearance, referenceId, modelId);
      const restored = api.normalizeSave(JSON.parse(JSON.stringify({ ...original, appearance: chosen })));
      assert.equal(restored.appearance.officialSelectionsV181[link.sourceLinkV260.slot], referenceId);
      assert.equal(restored.appearance.producedArsenalSelections[link.entry.binding.id], modelId);
      assert.equal(api.producedArsenalVisualFor(restored.appearance, link.entry.binding.id).id, link.entry.defaultAssetId);
      assert.equal(api.hunterOfficialArsenalSelectedV251(restored.appearance, link), true);
      assert.equal(restored.appearance.morphologyProfileIdV185, appearance.morphologyProfileIdV185);
      assert.deepEqual(restored.appearance.userVariant, appearance.userVariant);
      assert.deepEqual(restored.inventory, original.inventory);
      assert.deepEqual(restored.loadout, original.loadout);
    }
    assert.deepEqual(appearance, before);
  }
});

test("reference-only actions and cross-edition models cannot equip a weapon or bypass acquisition", () => {
  const original = api.defaultSave();
  for (const [referenceId, modelId] of mappings) {
    const link = api.hunterOfficialArsenalLinksV251(referenceId)[0];
    const referenceOnly = api.applyHunterOfficialVariantV181(original.appearance, referenceId);
    assert.deepEqual(referenceOnly.producedArsenalSelections, original.appearance.producedArsenalSelections);
    const locked = { ...original, inventory: { ...original.inventory,
      unlockedWeaponIds: original.inventory.unlockedWeaponIds.filter(id => id !== link.entry.binding.id) } };
    const result = api.equipProducedArsenal(locked, modelId);
    assert.equal(result.ok, false); assert.equal(result.failure, "locked");
    assert.strictEqual(result.save, locked);
  }
  for (const [referenceId, wrongModel] of [
    ["v182-illfonic-arme-samurai-katana", "samurai-katana-neca"],
    ["v184-feral-arme-feral-crossbolt-gun", "feral-spear-gun-neca"],
    ["plasmacaster-necalaser-lasershot-assault-cannon-et-cable-grappin", "city-plasma-caster"],
  ]) assert.strictEqual(api.applyHunterOfficialVariantV181(original.appearance, referenceId, wrongModel), original.appearance);
  assert.deepEqual(api.hunterOfficialArsenalLinksV251("official-v181-arme-exalted-dual-swords"), [],
    "one produced blade cannot claim the complete Exalted pair");
  assert.deepEqual(api.hunterOfficialArsenalLinksV251("v184-feral-projectile-feral-crossbolt-arrow"), [],
    "the gun's reference does not complete the projectile reference");
});

test("duplicate or stale source registrations fail closed without borrowing a similarly named model", () => {
  const spec = api.HUNTER_OFFICIAL_ARSENAL_REFERENCES_V260[0];
  const model = api.producedArsenalById(spec.modelId);
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV260([model, model], [spec]), []);
  assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV260([model], [spec, spec]), []);
  for (const changed of [
    { ...spec, assetSha256: "0".repeat(64) },
    { ...spec, sourceReferenceId: "unreviewed-reference" },
    { ...spec, state: "folded" },
    { ...spec, weaponId: "plasma-caster" },
    { ...spec, assetSourceUrl: "https://example.invalid/similar-sword" },
    { ...spec, modelId: "samurai-katana-neca" },
  ]) assert.deepEqual(api.hunterOfficialArsenalReferenceLinksV260(api.PRODUCED_ARSENAL, [changed]), []);
});

test("the existing masters and modular pieces retain their exact bytes, dimensions and visible alpha", async () => {
  const seen = new Set();
  for (const link of links) {
    const master = link.visuals[0];
    const kit = api.modularWeaponKit(master.id);
    if (kit) assert.equal(kit.masterSha256, master.sha256);
    for (const image of [master, ...(kit?.parts ?? [])]) {
      if (seen.has(image.src)) continue;
      seen.add(image.src);
      const bytes = readPublicAssetV252(root, image.src);
      assert.ok(bytes, image.src);
      assert.equal(bytes.length, image.bytes);
      assert.equal(createHash("sha256").update(bytes).digest("hex"), image.sha256);
      const metadata = await sharp(bytes).metadata();
      assert.equal(metadata.width, image.width ?? image.sourceRect.width);
      assert.equal(metadata.height, image.height ?? image.sourceRect.height);
      assert.equal(metadata.hasAlpha, true);
      const alpha = await sharp(bytes).extractChannel("alpha").stats();
      assert.ok(alpha.channels[0].max > 0);
      assert.ok(alpha.channels[0].min < 255);
    }
  }
  assert.equal(seen.size, 23);
});

test("current coverage retains V260 links, the V261 study and the V262 City source link without completing absent views", () => {
  const totals = api.hunterCustomizationCoverageTotalsV258();
  assert.equal(totals.referenceCount, 408);
  assert.equal(totals.arsenalReferenceCount, 73);
  assert.equal(totals.referenceOnlyCount, 224);
  assert.equal(totals.producedStudyCount, 4);
  assert.equal(totals.missingArtCount, 220);
  const v264Ids = ["arme-phganubis-anubis-eye-of-ra", "v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames"];
  const v264Models = v264Ids.map(id => api.hunterOfficialArsenalLinksV251(id));
  assert.deepEqual(v264Models.map(choices => choices.length), [1, 1]);
  assert.deepEqual(v264Models.map(choices => choices[0].entry.id), ["anubis-eye-of-ra-phg", "ahab-wrist-blades-three-neca"]);
  assert.equal(new Set(v264Models.map(choices => choices[0].referenceId)).size, 2);
  const clanMounts = [
    "v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche",
    "v182-clan-bras-droit-clan-leader-tentacules-au-poignet-droit",
    "v182-clan-epaule-gauche-clan-leader-tentacules-fixables-a-l-epaule-gauche",
    "v182-clan-epaule-droite-clan-leader-tentacules-fixables-a-l-epaule-droite",
  ];
  for (const referenceId of clanMounts) assert.deepEqual(api.hunterOfficialArsenalLinksV251(referenceId)
    .map(link => link.entry.id), ["clan-leader-tentacle-neca"], "each measured socket maps once to the same physical item");
  assert.deepEqual(api.hunterOfficialArsenalLinksV251("official-v181-arme-exalted-dual-swords"), [],
    "coverage cannot count the unresolved Exalted pair");
  const jotun = links.filter(link => link.entry.id === "jotun-shock-gauntlet-phg");
  assert.equal(jotun.length, 2);
  assert.strictEqual(jotun[0].entry, jotun[1].entry);
  const oni = links.find(link => link.entry.id === "oni-chain-whip-phg");
  assert.equal(oni.visuals[0].state, "coiled");
  const lasershot = links.find(link => link.entry.id === "lasershot-assault-cannon-neca");
  assert.equal(lasershot.entry.binding.id, "grappling-hook");
  assert.ok(lasershot.entry.visuals.some(visual => visual.role === "projectile" && visual.id === "lasershot-grappling-hook-neca-r2"));
});
