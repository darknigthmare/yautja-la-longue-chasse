import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bytes = path => readFileSync(root + path);
const json = path => JSON.parse(bytes(path));
const sha = path => createHash("sha256").update(bytes(path)).digest("hex");
const extended = json("app/game/data/yautjaExtendedPigments.json");
const receipt = json("production/yautja-colors-continuation-20261207/extended-pigments-receipt.json");
const userSources = [json("app/game/data/userHunterVariants.json"), json("app/game/data/spidermanSkinnerVariantsV1.json")];
const users = Object.fromEntries(["variants", "parts", "accessoryCollections"].map(field =>
  [field, userSources.flatMap(source => source[field] ?? [])]));
const priorFiles = ["yautjaColorLibrary", "yautjaArchiveColorPalettes", "yautjaArsenalColorPalettes"];
const previous = priorFiles.flatMap(name => json(`app/game/data/${name}.json`).palettes);
const compiled = await build({ stdin: { contents: `
  export * from "./app/game/hunterColorCatalog.ts";
  export { userHunterColorBinding } from "./app/game/userHunterColors.ts";
  export { DEFAULT_HUNTER_APPEARANCE, normalizeHunterAppearanceV146 } from "./app/game/save.ts";
`, resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", compiled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const api = loaded.exports;
const proofs = new Map(receipt.samples.map(proof => [`${proof.paletteId}/${proof.sampleId}`, proof]));
const windowKey = (path, rect, atlas) => JSON.stringify([path, rect ?
  [rect.x, rect.y, rect.width, rect.height, rect.imageWidth, rect.imageHeight] : null, atlas ?? null]);
const legacySamplerPath = "production/yautja-colors-20261211/source-rect-v1/legacy-extended-sampler.py";
const legacySamplerSha256 = "55c9d41df0772e9f8f065bfcc4b458b8eb1903ba8422db14e76c4cd9315459d8";

test("every modular piece now has a separately identified source sample in its owning palette", () => {
  assert.equal(receipt.modularParts, users.parts.length);
  const represented = new Map();
  for (const proof of receipt.samples) {
    if (!proof.path || !proof.paletteId.startsWith("user-")) continue;
    if (!represented.has(proof.paletteId)) represented.set(proof.paletteId, new Set());
    represented.get(proof.paletteId).add(windowKey(proof.path, proof.sourceRect, proof.atlas));
    const palette = api.hunterColorPalette(proof.paletteId);
    assert.ok(palette?.samples.some(sample => sample.id === proof.sampleId), proof.paletteId + "/" + proof.sampleId);
  }
  for (const part of users.parts) {
    assert.ok(represented.get("user-" + part.variantId)?.has(windowKey(part.src, part.sourceRect)), part.id);
  }
  for (const entry of extended.additionalSamples) {
    const part = users.parts.find(part => part.id === entry.sample.partId);
    assert.ok(part, entry.sample.partId);
    assert.equal(entry.paletteId, "user-" + part.variantId);
    assert.equal(entry.sample.channel, api.userHunterColorBinding(part).channel, part.id);
    assert.equal(entry.sample.label, part.name);
  }
});

test("extensions preserve every historical ID, representative triplet and anatomical mapping", () => {
  const revisedModelPalettes = new Set(["arsenal-elder-sword-phg", "arsenal-feral-crossbolt-gun-phg", "arsenal-war-club-phg"]);
  for (const before of previous) {
    const after = api.hunterColorPalette(before.id);
    assert.ok(after, before.id);
    assert.deepEqual(after.channels, before.channels);
    for (const sample of before.samples) {
      const current = after.samples.find(candidate => candidate.id === sample.id);
      assert.ok(current, before.id + "/" + sample.id);
      // The integrated authority already includes the current V280 view too.
      // Only the original asset identity receives historical-source metadata.
      if (revisedModelPalettes.has(before.id) && sample.id === before.producedArsenalEntryId) {
        const { label, sourceStatus, supersededByAssetIds, ...pigmentSource } = current;
        const historicalSource = { ...sample };
        delete historicalSource.label;
        assert.deepEqual(pigmentSource, historicalSource, "every historical ID, channel and sampled colour is unchanged");
        assert.equal(label, "Pigments de l’illustration antérieure");
        assert.equal(sourceStatus, "historical");
        assert.deepEqual(supersededByAssetIds, [after.sourceAssetId]);
        assert.equal(after.samples[0].id, after.sourceAssetId);
        assert.notEqual(after.sourceAssetId, sample.id, "the old source remains available without becoming the equipped revision");
      } else {
        assert.deepEqual(current, sample, before.id + "/" + sample.id);
      }
    }
    if (before.id === "arsenal-exalted-dual-swords-phg") {
      const { sourceUrls, ...currentPalette } = after;
      const { sourceUrls: priorUrls, ...priorPalette } = before;
      assert.deepEqual(currentPalette, priorPalette, "Exalted only adds the primary V280 source URLs already in its model catalogue");
      assert.deepEqual(sourceUrls.slice(0, priorUrls.length), priorUrls);
      const declared = json("app/game/data/producedArsenal.json").entries.find(entry => entry.id === "exalted-dual-swords-phg").sourceUrls;
      assert.deepEqual(sourceUrls, [...new Set([...priorUrls, ...declared])],
        "V280 references remain exact even when the historical palette already contains them after integration");
    } else if (!before.id.startsWith("user-") && !revisedModelPalettes.has(before.id)) {
      assert.deepEqual(after, before);
    }
  }
});

test("additional pigments are unique valid swatches, separate from the saved three zones, with complete receipts", () => {
  assert.equal(extended.officialColorCertification, false);
  assert.equal(extended.method, receipt.method);
  assert.equal(receipt.sampleCount, extended.entries.length);
  assert.equal(proofs.size, extended.entries.length);
  assert.equal(receipt.additionalModularSamples, extended.additionalSamples.length);
  assert.equal(receipt.extraPigments, extended.entries.reduce((sum, entry) => sum + entry.pigments.length, 0));
  for (const entry of extended.entries) {
    const key = `${entry.paletteId}/${entry.sampleId}`, proof = proofs.get(key);
    const sample = api.hunterColorPalette(entry.paletteId)?.samples.find(sample => sample.id === entry.sampleId);
    assert.ok(sample && proof, key);
    assert.deepEqual(api.hunterSampleAdditionalPigments(entry.paletteId, entry.sampleId), entry.pigments);
    assert.equal(new Set(entry.pigments.map(pigment => pigment.hex)).size, entry.pigments.length, key);
    assert.ok(entry.pigments.length <= 9);
    for (const pigment of entry.pigments) {
      assert.match(pigment.hex, /^#[0-9a-f]{6}$/);
      assert.ok(!Object.values(sample.colors).includes(pigment.hex), key);
      assert.ok(pigment.sampledShare >= .001 && pigment.sampledShare <= 1, key);
    }
    assert.match(proof.sha256, /^[0-9a-f]{64}$/);
    assert.equal(proof.alphaThreshold, 224);
    assert.ok(proof.sampledOpaquePixels > 0 && proof.sampledOpaquePixels <= 32768, key);
    assert.ok(proof.sampledOpaquePixels <= proof.eligibleOpaquePixels, key);
    assert.equal(proof.extraPigmentCount, entry.pigments.length);
    if (proof.samplerSha256 === sha("scripts/build-yautja-extended-pigments.py")) continue;
    assert.ok(proof.archive && proof.member && !proof.path && !proof.sourceRect,
      "only unchanged private archive receipts can retain their historical sampler");
    assert.equal(proof.samplerSha256, legacySamplerSha256);
    assert.equal(receipt.retainedHistoricalSamplerSources[legacySamplerPath], legacySamplerSha256);
    assert.equal(sha(legacySamplerPath), legacySamplerSha256, "the exact historical sampler remains inspectable");
  }
  assert.deepEqual(api.hunterSampleAdditionalPigments("unknown-palette", "unknown-source"), []);
});

test("extended receipts still identify the exact source catalogues and original triplet sampler", () => {
  for (const [path, expected] of Object.entries(receipt.inputSha256)) assert.equal(sha(path), expected, path);
  assert.equal(receipt.originalTripletSamplerSha256, sha("scripts/build-yautja-color-library.py"));
  for (const proof of receipt.samples.filter(proof => proof.partId)) {
    assert.equal(sha("public" + proof.path), proof.sha256, proof.partId);
  }
});

test("the current arsenal adds only sources absent from the historical pigment receipts", () => {
  const historical = json("production/yautja-colors-20261207/arsenal-sampling-receipt.json");
  const current = json("production/phg-mimicry-arsenal-20261211/v285/pigments/arsenal-sampling-receipt.json");
  const historicalKeys = new Set(historical.samples.map(proof => `${proof.paletteId}/${proof.sampleId}`));
  for (const source of [...historical.samples, ...current.samples]) {
    const key = `${source.paletteId}/${source.sampleId}`, proof = proofs.get(key);
    assert.ok(proof, key);
    assert.equal(proof.sha256, source.sha256, key);
    assert.equal(windowKey(proof.path, proof.sourceRect, proof.atlas), windowKey(source.path, source.sourceRect, source.atlas), key);
  }
  assert.equal(historicalKeys.size, historical.samples.length, "historical sample identities remain unique");
  const additions = current.samples.filter(proof => !historicalKeys.has(`${proof.paletteId}/${proof.sampleId}`));
  const sidecar = json("app/game/data/spidermanSkinnerArsenalV1.json");
  assert.deepEqual(additions.filter(proof => proof.sourceRect).map(proof => proof.assetId).sort(),
    sidecar.assets.map(asset => asset.id).sort(), "all eight authored windows have their own measured sample");
});

test("a supplementary source pigment can paint an unrelated piece and survives appearance normalization", () => {
  const entry = extended.entries.find(entry => entry.paletteId.startsWith("historical-") && entry.pigments.length);
  assert.ok(entry);
  const pigment = entry.pigments[0].hex;
  const before = structuredClone(api.DEFAULT_HUNTER_APPEARANCE);
  const after = api.applyHunterPigmentToPiece(before, "gear", "accent", pigment);
  assert.equal(after.piecesV146.gear.accent, pigment);
  assert.equal(after.skinId, before.skinId);
  assert.equal(after.biomaskId, before.biomaskId);
  const saved = api.normalizeHunterAppearanceV146(JSON.parse(JSON.stringify(after)));
  assert.equal(saved.piecesV146.gear.accent, pigment);
  assert.equal(api.resetHunterPigments(saved).piecesV146.gear?.accent ?? null, null);
});
