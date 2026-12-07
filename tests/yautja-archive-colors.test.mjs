/** Receipt/catalogue consistency for previously measured archive pixels; no new pixel measurement. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bytes = path => readFileSync(root + path);
const json = path => JSON.parse(bytes(path));
const sha = path => createHash("sha256").update(bytes(path)).digest("hex");
const catalogue = json("app/game/data/pitUserHuntersV44.json");
const archive = json("app/game/data/yautjaArchiveColorPalettes.json");
const receipt = json("production/yautja-colors-20261207/archive-sampling-receipt.json");
const registry = json("app/game/data/yautjaColorSources.json");
const presentations = json("app/game/data/pitPresentationPlansV93.json");
const records = new Map(registry.records.map(record => [record.id, record]));
const palettes = new Map(archive.palettes.map(palette => [palette.archiveFighterId, palette]));
const nonYautjaSpecies = new Set(["human", "xenomorph", "animal", "synthetic", "android", "engineer"]);
const species = new Map(presentations.entries.map(entry => [entry.fighterId, entry.species]));
const expectedExclusions = catalogue.fighters.filter(fighter => fighter.id === "user-lot2-16"
  || nonYautjaSpecies.has(species.get(fighter.id)));
const excluded = new Set(expectedExclusions.map(fighter => fighter.id));
const expected = catalogue.fighters.filter(fighter => !excluded.has(fighter.id));
const built = await build({ stdin: { contents: 'export { hunterColorPalette, hunterPaletteReferences } from "./app/game/hunterColorCatalog.ts";',
  resolveDir: root, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node",
  packages: "external", logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const runtime = loaded.exports;

test("the archive exposes one portable palette per included fighter and one sample per existing appearance", () => {
  assert.equal(archive.paletteCount, expected.length);
  assert.equal(palettes.size, expected.length, "no duplicate fighter identity");
  assert.deepEqual([...palettes.keys()].sort(), expected.map(fighter => fighter.id).sort());
  assert.deepEqual(archive.exclusions.map(item => item.fighterId).sort(), [...excluded].sort());
  assert.deepEqual(receipt.exclusions, archive.exclusions);
  for (const omission of archive.exclusions) {
    const fighter = expectedExclusions.find(item => item.id === omission.fighterId);
    assert.equal(omission.variantCount, fighter.variants.length);
    assert.ok(omission.reason.trim().length > 20, omission.fighterId);
  }
  for (const fighter of expected) {
    const palette = palettes.get(fighter.id);
    assert.equal(palette.id, "historical-" + fighter.id);
    assert.equal(palette.label, fighter.name);
    assert.deepEqual(palette.samples.map(sample => sample.id), fighter.variants.map(variant => variant.id));
    assert.deepEqual(runtime.hunterColorPalette(palette.id), palette, "available in the player catalogue: " + fighter.id);
  }
  assert.equal(archive.sampleCount, expected.reduce((sum, fighter) => sum + fighter.variants.length, 0));
  assert.equal(receipt.paletteCount, archive.paletteCount);
  assert.equal(receipt.sampleCount, archive.sampleCount);
});

test("the saved measurement receipt matches every source hash, edition, dimension and alpha sample count", () => {
  assert.equal(receipt.sourceCatalogueSha256, sha("app/game/data/pitUserHuntersV44.json"));
  assert.equal(receipt.sourceRegistrySha256, sha("app/game/data/yautjaColorSources.json"));
  assert.equal(receipt.samplerSha256, sha("scripts/build-yautja-color-library.py"));
  assert.equal(receipt.sourceFighterCount, catalogue.fighters.length);
  assert.equal(receipt.sourceAppearanceCount, catalogue.fighters.reduce((sum, fighter) => sum + fighter.variants.length, 0));
  assert.equal(receipt.verifiedSourceHashes, archive.sampleCount);
  assert.equal(receipt.samples.length, archive.sampleCount);
  const proofs = new Map(receipt.samples.map(proof => [proof.paletteId + "/" + proof.sampleId, proof]));
  assert.equal(proofs.size, receipt.samples.length);
  for (const fighter of expected) {
    const palette = palettes.get(fighter.id);
    for (const variant of fighter.variants) {
      const sample = palette.samples.find(item => item.id === variant.id);
      const proof = proofs.get(palette.id + "/" + variant.id);
      assert.ok(proof, variant.id);
      assert.match(proof.sha256, /^[0-9a-f]{64}$/);
      assert.equal(proof.sha256, variant.sha256);
      assert.equal(proof.expectedSha256, variant.sha256);
      assert.equal(proof.sha256MatchesCatalogue, true);
      assert.equal(sample.sourceSha256, variant.sha256);
      assert.equal(sample.sourcePath, variant.src);
      assert.equal(proof.path, variant.src);
      assert.equal(proof.sourceArchive, variant.sourceArchive);
      assert.equal(proof.sourceEntry, variant.sourceEntry);
      assert.equal(proof.width, variant.width);
      assert.equal(proof.height, variant.height);
      assert.equal(proof.totalPixels, variant.width * variant.height);
      assert.equal(proof.alphaThreshold, 224);
      assert.ok(Number.isInteger(proof.opaquePixelsSampledFrom) && proof.opaquePixelsSampledFrom > 0);
      assert.ok(proof.opaquePixelsSampledFrom <= proof.totalPixels);
      assert.ok(Number.isInteger(proof.bytes) && proof.bytes > 0);
    }
  }
});

test("full-figure samples keep explicit references and never invent anatomical channels or official colour certification", () => {
  assert.equal(archive.officialColorCertification, false);
  assert.equal(archive.anatomicalChannelsInferred, false);
  assert.equal(archive.method, receipt.method);
  for (const palette of archive.palettes) {
    assert.deepEqual(palette.channels, {}, palette.id);
    assert.equal(palette.evidence, "sampled-game-art");
    assert.equal(palette.canonicalFidelityCertified, false);
    const associated = new Set(runtime.hunterPaletteReferences(palette).map(record => record.id));
    for (const id of palette.referenceIds) {
      assert.ok(records.has(id), id);
      assert.ok(associated.has(id), palette.id + "/" + id);
    }
    for (const sample of palette.samples) {
      assert.equal(sample.channel, "reference", sample.id);
      assert.equal(sample.officialColorCertification, false);
      assert.equal(typeof sample.interpretation, "boolean");
      for (const id of sample.referenceIds) assert.ok(palette.referenceIds.includes(id) && records.has(id), id);
      assert.deepEqual(Object.keys(sample.colors).sort(), ["accent", "primary", "secondary"]);
      assert.match(sample.colors.primary, /^#[0-9a-f]{6}$/);
      for (const value of Object.values(sample.colors)) if (value !== null) assert.match(value, /^#[0-9a-f]{6}$/);
    }
  }
});

test("Stalker editions remain separate and PHG Samurai retains its licensed NECA identity", () => {
  const namesakes = ["user-stalker", "user-stalker-kenner", "user-extinction-stalker"].map(id => {
    const palette = palettes.get(id);
    assert.ok(palette, id);
    return palette;
  });
  assert.equal(new Set(namesakes.map(palette => palette.id)).size, 3);
  assert.ok(namesakes[1].referenceIds.includes("character-stalker-kenner"));
  for (const palette of [namesakes[0], namesakes[2]]) {
    assert.ok(!palette.referenceIds.includes("character-stalker-kenner"));
    assert.ok(!palette.referenceIds.includes("character-stalker"), "an unrelated AVP 2010 identity is not inferred from the name");
  }
  assert.ok(!namesakes[1].referenceIds.includes("character-stalker"));
  const samurai = palettes.get("user-samurai");
  assert.ok(samurai.referenceIds.includes("character-samurai"));
  assert.ok(samurai.referenceIds.includes("phg-class-samurai"));
});
