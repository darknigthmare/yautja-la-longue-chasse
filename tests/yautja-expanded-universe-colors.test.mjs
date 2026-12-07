import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const directory = "production/yautja-colors-continuation-20261207/expanded-universe/";
const bytes = name => readFileSync(path.join(root, name));
const json = name => JSON.parse(bytes(name));
const sha = data => createHash("sha256").update(data).digest("hex");
const data = json("app/game/data/yautjaExpandedUniverseColorContinuation.json");
const manifest = json(directory + "source-manifest.json");
const receipt = json(directory + "sampling-receipt.json");
const catalogue = json("app/game/data/biomaskEditions.json");
const registry = new Map(json("app/game/data/yautjaColorSources.json").records.map(record => [record.id, record]));
const paletteById = new Map(data.palettes.map(palette => [palette.id, palette]));
const hex = /^#[0-9a-f]{6}$/;
const sourceBytes = source => {
  try { return bytes("public" + source); }
  catch { return execFileSync("git", ["show", "HEAD:public" + source], { cwd: root, maxBuffer: 8 * 1024 * 1024 }); }
};

test("the 27 existing identities are covered without approximate or invented associations", () => {
  assert.equal(manifest.targetReferenceIds.length, 27);
  assert.equal(new Set(manifest.targetReferenceIds).size, 27);
  assert.equal(data.resolutions.length, 27);
  assert.equal(paletteById.size, data.palettes.length);
  assert.deepEqual(new Set(data.resolutions.map(row => row.referenceId)), new Set(manifest.targetReferenceIds));
  assert.equal(manifest.targetReferenceIds.filter(id => registry.get(id)?.origin === "comic").length, 24);
  assert.equal(manifest.targetReferenceIds.filter(id => registry.get(id)?.origin === "licensed-game").length, 3);
  for (const palette of data.palettes) {
    assert.equal(palette.referenceIds.length, 1);
    const id = palette.referenceIds[0];
    assert.ok(manifest.targetReferenceIds.includes(id), `${palette.id}: unreviewed identity`);
    assert.equal(palette.origin, registry.get(id).origin);
    assert.ok(palette.sourceUrls.includes(registry.get(id).sourceUrl), `${palette.id}: original provenance lost`);
  }
  for (const resolution of data.resolutions) {
    assert.equal(resolution.status, "palette-added");
    assert.ok(resolution.paletteIds.length);
    for (const id of resolution.paletteIds) assert.ok(paletteById.get(id)?.referenceIds.includes(resolution.referenceId));
  }
});

test("each authored mask edition and view retains its identity and original source geometry", () => {
  assert.equal(Object.keys(manifest.modelReferences).length, 22);
  assert.equal(manifest.localSources.length, 62);
  const maskPalettes = data.palettes.filter(palette => palette.id.startsWith("eu-mask-"));
  assert.equal(maskPalettes.length, 44);
  assert.equal(sha(bytes("app/game/data/biomaskEditions.json")), manifest.catalogueSha256);
  for (const palette of maskPalettes) {
    const model = catalogue.find(model => model.id === palette.modelId && model.edition === palette.edition);
    assert.ok(model, palette.id);
    assert.equal(manifest.modelReferences[model.id], palette.referenceIds[0]);
    assert.deepEqual(Object.keys(palette.channels), ["biomask"]);
    assert.deepEqual(new Set(palette.samples.map(sample => sample.id)), new Set(model.views.map(view => view.view)));
    assert.ok(palette.samples.every(sample => sample.channel === "biomask"));
    assert.deepEqual(palette.channels.biomask, palette.samples.find(sample => sample.id === "F").colors);
    assert.equal(palette.evidence, "sampled-game-art");
    for (const forbidden of ["placement", "rig", "position", "scale", "rotation", "assetOverride"]) assert.ok(!(forbidden in palette));
  }
});

test("AvP 2010 and the two Djinn appearances cannot collapse into unrelated identities", () => {
  for (const [part, id] of [
    ["legacy-biomask-avp2010-claw-avp-2010", "character-claw"],
    ["legacy-biomask-avp2010-serpent-alien-avp-2010-precommande", "character-serpent-predator"],
    ["legacy-biomask-avp2010-stalker-demi-masque-avp-2010", "character-stalker"],
  ]) {
    assert.equal(manifest.modelReferences[part], id);
    assert.equal(data.palettes.filter(palette => palette.modelId === part).length, 2);
  }
  const djinn = data.palettes.filter(palette => palette.modelId?.startsWith("comics-djinn-"));
  assert.equal(djinn.length, 4);
  assert.deepEqual(new Set(djinn.map(palette => palette.modelId)), new Set(["comics-djinn-hunters-ii", "comics-djinn-kandahar"]));
  assert.ok(djinn.every(palette => palette.referenceIds[0] === "comic-djinn"));
});

test("every stored patch and game image matches its pinned bytes and dimensions", () => {
  for (const source of manifest.localSources) {
    const image = sourceBytes(source.path);
    assert.equal(sha(image), source.sha256, source.path);
    assert.equal(image.length, source.bytes);
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], source.dimensions);
  }
  for (const source of manifest.illustrations) {
    assert.match(source.sha256, /^[0-9a-f]{64}$/);
    assert.equal(source.fullArtworkStoredInRepository, false);
    for (const region of source.regions) {
      assert.ok(region.patchPath.startsWith(directory + "reference-patches/"));
      const patch = bytes(region.patchPath);
      assert.equal(sha(patch), region.patchSha256, region.patchPath);
      assert.deepEqual([patch.readUInt32BE(16), patch.readUInt32BE(20)], [region.rectangles.reduce((sum, rect) => sum + rect[2], 0), Math.max(...region.rectangles.map(rect => rect[3]))]);
      for (const [x, y, width, height] of region.rectangles) {
        assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0);
        assert.ok(x + width <= source.dimensions[0] && y + height <= source.dimensions[1]);
      }
    }
  }
});

test("editorial graphics and scene details do not become invented anatomical defaults", () => {
  for (const id of ["eu-reference-lucky-boy", "eu-reference-editorial-prh"]) {
    const palette = paletteById.get(id);
    assert.deepEqual(palette.channels, {});
    assert.ok(palette.samples.every(sample => sample.channel === "reference"));
    assert.equal(palette.evidence, "sampled-reference-art");
    assert.match(palette.note, /éditorial/);
  }
  const infected = paletteById.get("eu-reference-infected");
  assert.equal(infected.samples.find(sample => sample.id === "wound").channel, "reference");
  assert.ok(!("wound" in infected.channels));
  const gollywomp = paletteById.get("eu-reference-gollywomp");
  assert.equal(gollywomp.samples.find(sample => sample.id === "ornaments").channel, "reference");
  assert.ok(!("armor" in gollywomp.channels));
  assert.equal(manifest.illustrations.find(source => source.id === "editorial-prh").sourceKind, "official-publisher-distributor");
  assert.ok(manifest.illustrations.filter(source => source.pageUrl.includes("avpcentral.com")).every(source => source.sourceKind === "published-art-community-mirror"));
});

test("triplets and fine pigments remain reusable, valid and honestly measured", () => {
  assert.equal(data.officialColorCertification, false);
  assert.equal(receipt.officialColorCertification, false);
  assert.ok(data.resolutions.every(row => row.officialColorCertification === false));
  const sampleKeys = new Set();
  let extras = 0;
  for (const palette of data.palettes) {
    assert.ok(palette.note && palette.family && palette.label);
    for (const sample of palette.samples) {
      const key = palette.id + "/" + sample.id;
      assert.ok(!sampleKeys.has(key), key); sampleKeys.add(key);
      assert.ok(["skin", "dreads", "outfit", "armor", "biomask", "reference"].includes(sample.channel));
      assert.deepEqual(Object.keys(sample.colors).sort(), ["accent", "primary", "secondary"]);
      for (const value of Object.values(sample.colors)) assert.match(value, hex);
      assert.ok(sample.pigments.length <= 9);
      const pigmentIds = new Set(Object.values(sample.colors));
      for (const pigment of sample.pigments) {
        assert.match(pigment.hex, hex); assert.ok(!pigmentIds.has(pigment.hex)); pigmentIds.add(pigment.hex);
        assert.ok(pigment.sampledShare > 0 && pigment.sampledShare <= 1);
      }
      extras += sample.pigments.length;
    }
  }
  assert.equal(receipt.sampleCount, sampleKeys.size);
  assert.equal(receipt.extraPigmentCount, extras);
  assert.ok(extras > 0);
});

test("the receipt identifies every sample and both unchanged measurement methods", () => {
  assert.equal(receipt.sourceManifestSha256, sha(bytes(directory + "source-manifest.json")));
  assert.equal(receipt.sourceCatalogueSha256, sha(bytes("app/game/data/biomaskEditions.json")));
  assert.equal(receipt.sourceRegistrySha256, sha(bytes("app/game/data/yautjaColorSources.json")));
  assert.equal(receipt.paletteCount, data.palettes.length);
  assert.equal(receipt.localSourceCount, manifest.localSources.length);
  assert.equal(receipt.publishedSourceCount, manifest.illustrations.length);
  assert.equal(receipt.patchCount, manifest.illustrations.reduce((count, source) => count + source.regions.length, 0));
  for (const sampler of receipt.samplers) assert.equal(sampler.sha256, sha(bytes(sampler.path)), sampler.path);
  for (const proof of receipt.samples) {
    const sample = paletteById.get(proof.paletteId)?.samples.find(sample => sample.id === proof.sampleId);
    assert.ok(sample, proof.paletteId + "/" + proof.sampleId);
    assert.equal(proof.extraPigmentCount, sample.pigments.length);
    assert.equal(proof.pixelStats.alphaThreshold, 224);
    assert.ok(proof.pixelStats.eligibleOpaquePixels > 0);
    assert.ok(proof.pixelStats.sampledOpaquePixels <= 32768);
  }
});

test("the 21 references initially limited to masks also expose reviewed body pigments", () => {
  const previouslyMaskOnly = new Set(Object.values(manifest.modelReferences));
  assert.equal(previouslyMaskOnly.size, 21);
  for (const id of previouslyMaskOnly) {
    const body = data.palettes.filter(palette => palette.referenceIds.includes(id) && palette.evidence === "sampled-reference-art");
    assert.ok(body.length > 0, id);
    assert.ok(body.some(palette => "skin" in palette.channels), `${id}: visible skin must have its own reviewed source`);
    const resolution = data.resolutions.find(row => row.referenceId === id);
    assert.equal(resolution.scope, "biomask-adaptations-and-reviewed-illustration-regions");
    assert.ok(resolution.coveredChannels.includes("skin"));
    const own = data.palettes.filter(palette => palette.referenceIds.includes(id));
    assert.deepEqual(new Set(resolution.coveredChannels), new Set(own.flatMap(palette => Object.keys(palette.channels))));
    assert.deepEqual(new Set([...resolution.coveredChannels, ...resolution.notSampledChannels]), new Set(["skin", "dreads", "outfit", "armor", "biomask"]));
    assert.ok(resolution.notSampledChannels.every(channel => !resolution.coveredChannels.includes(channel)));
  }
  assert.ok(data.resolutions.find(row => row.referenceId === "comic-hishinde").notSampledChannels.includes("armor"));
  const hive = paletteById.get("eu-reference-hive-wars-art-1");
  assert.equal(hive.samples.find(sample => sample.label === "Bleus visibles sous le filet").channel, "reference");
  assert.ok(!("outfit" in hive.channels));
});

test("the named AvP captures and unmasked Three-Mandibled sources retain precise surface limits", () => {
  for (const id of ["claw-avp-2010-art-2", "serpent-alien-avp-2010-precommande-art-2", "stalker-demi-masque-avp-2010-art-2"]) {
    const palette = paletteById.get("eu-reference-" + id);
    assert.equal(palette.origin, "licensed-game");
    assert.deepEqual(new Set(Object.keys(palette.channels)), new Set(["skin", "armor", "dreads", "outfit", "biomask"]));
    assert.equal(manifest.illustrations.find(source => source.id === id).sourceKind, "published-game-screenshot-community-mirror");
    assert.match(palette.note, /HUD.*exclus/);
  }
  const stalker = paletteById.get("eu-reference-stalker-demi-masque-avp-2010-art-2");
  assert.equal(stalker.samples.filter(sample => sample.channel === "skin").length, 2);
  assert.ok(stalker.samples.some(sample => sample.label.includes("Front découvert")));
  const coldMasked = paletteById.get("eu-reference-three-mandibled-art-1");
  assert.ok(!("skin" in coldMasked.channels));
  for (const id of ["eu-reference-three-mandibled-unmasked", "eu-reference-three-mandibled-cover"]) {
    const palette = paletteById.get(id);
    assert.deepEqual(palette.referenceIds, ["comic-three-mandibled"]);
    assert.ok("skin" in palette.channels);
    assert.ok(!("biomask" in palette.channels));
  }
  const cover = paletteById.get("eu-reference-three-mandibled-cover");
  assert.equal(cover.samples.find(sample => sample.label.startsWith("Sang vert")).channel, "reference");
  assert.ok(!cover.samples.filter(sample => sample.channel === "skin").some(sample => sample.label.includes("Sang")));
});
