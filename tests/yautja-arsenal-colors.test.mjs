import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(root + path);
const json = path => JSON.parse(read(path));
const sha = data => createHash("sha256").update(data).digest("hex");
const cataloguePaths = ["app/game/data/producedArsenal.json", "app/game/data/spidermanSkinnerArsenalV1.json"];
const sourceCatalogues = cataloguePaths.map(json);
const catalogue = Object.fromEntries(["assets", "entries"].map(field =>
  [field, sourceCatalogues.flatMap(source => source[field])]));
const sampled = json("app/game/data/yautjaArsenalColorPalettesV285.json");
const receipt = json("production/phg-mimicry-arsenal-20261211/v285/pigments/arsenal-sampling-receipt.json");
const archiveLabels = json("app/game/data/archiveRecoveredSprites20261204.json").assets;
const byAsset = new Map(catalogue.assets.map(asset => [asset.id, asset]));
const palettes = sampled.palettes;
const modelPalettes = palettes.filter(palette => palette.producedArsenalEntryId);
const accessoryPalettes = palettes.filter(palette => palette.accessoryGroupId);
const historicalSamples = modelPalettes.flatMap(palette => palette.samples.filter(sample => sample.sourceStatus === "historical"));
const bundled = await build({ stdin: { contents: `
  export * from "./app/game/hunterColorCatalog.ts";
  export { DEFAULT_HUNTER_APPEARANCE, normalizeHunterAppearanceV146 } from "./app/game/save.ts";
  export { USER_HUNTER_VARIANTS, userHunterVariantParts } from "./app/game/userHunterVariants.ts";
`, resolveDir: root, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node",
  target: "es2022", packages: "external", logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const api = loaded.exports;

test("every produced model has exactly one searchable palette with its existing name and identity", () => {
  assert.ok(catalogue.entries.length >= 163, "includes the latest Exiled and chitin additions");
  assert.equal(modelPalettes.length, catalogue.entries.length);
  assert.equal(new Set(palettes.map(palette => palette.id)).size, palettes.length);
  assert.equal(api.HUNTER_COLOR_PALETTES.filter(palette => palette.origin === "produced-arsenal").length, palettes.length);
  for (const entry of catalogue.entries) {
    const palette = api.hunterColorPalette("arsenal-" + entry.id);
    assert.ok(palette, entry.id);
    assert.equal(palette.label, entry.label);
    assert.equal(palette.family, entry.family);
    assert.equal(palette.producedArsenalEntryId, entry.id);
    assert.equal(palette.sourceAssetId, entry.defaultAssetId);
    assert.equal(palette.samples[0].id, entry.defaultAssetId);
    assert.ok(api.searchHunterColorPalettes(entry.id, "produced-arsenal").some(found => found.id === palette.id));
    for (const url of entry.sourceUrls) assert.ok(palette.sourceUrls.includes(url));
    for (const reference of entry.referenceIds) assert.ok(palette.sourceReferenceIds.includes(reference));
    assert.equal(palette.referenceIds, undefined, "source-catalogue references never impersonate universal registry identities");
  }
});

test("all visual states and companion equipment retain distinct samples covering every produced sprite", () => {
  const owned = new Set(catalogue.entries.flatMap(entry => entry.visuals.map(visual => visual.assetId)));
  for (const entry of catalogue.entries) {
    const palette = modelPalettes.find(candidate => candidate.producedArsenalEntryId === entry.id);
    assert.deepEqual(palette.samples.filter(sample => sample.sourceStatus !== "historical").map(sample => sample.id).sort(),
      entry.visuals.map(visual => visual.assetId).sort(), entry.id);
    const retained = receipt.samples.filter(proof => proof.paletteId === palette.id && proof.sourceStatus === "historical");
    assert.deepEqual(palette.samples.map(sample => sample.id).sort(),
      [...entry.visuals.map(visual => visual.assetId), ...retained.map(proof => proof.assetId)].sort(), entry.id);
    for (const proof of retained) {
      assert.equal(proof.modelId, entry.id);
      assert.equal(proof.role, "historical-source");
      assert.equal(proof.state, "superseded");
      assert.ok(proof.supersededByAssetIds.length > 0);
      for (const successorId of proof.supersededByAssetIds) {
        assert.ok(palette.samples.some(sample => sample.id === successorId), "the successor belongs to this same palette");
        assert.equal(byAsset.get(successorId).revisionOf, proof.assetId, "the catalogue proves every source relationship");
      }
    }
    for (const visual of entry.visuals) {
      const proof = receipt.samples.find(sample => sample.paletteId === palette.id && sample.assetId === visual.assetId);
      assert.equal(proof.modelId, entry.id);
      assert.equal(proof.role, visual.role);
      assert.equal(proof.state, visual.state);
    }
  }
  const historicalIds = new Set(historicalSamples.map(sample => sample.id));
  const unowned = catalogue.assets.filter(asset => !owned.has(asset.id) && !historicalIds.has(asset.id));
  assert.equal(accessoryPalettes.length, 7);
  assert.deepEqual(accessoryPalettes.flatMap(palette => palette.samples.map(sample => sample.id)).sort(), unowned.map(asset => asset.id).sort());
  const sampleIds = palettes.flatMap(palette => palette.samples.map(sample => sample.id));
  const sampleKeys = palettes.flatMap(palette => palette.samples.map(sample => `${palette.id}/${sample.id}`));
  const modelSamples = catalogue.entries.reduce((total, entry) => total + entry.visuals.length, 0);
  assert.equal(sampleIds.length, modelSamples + historicalSamples.length + unowned.length);
  assert.equal(new Set(sampleKeys).size, sampleKeys.length, "a shared source keeps a separate identity in each owning model");
  assert.equal(new Set(sampleIds).size, catalogue.assets.length);
  assert.deepEqual([...new Set(sampleIds)].sort(), catalogue.assets.map(asset => asset.id).sort());
  const hookId = "lasershot-grappling-hook-neca-r2";
  const hookSource = receipt.samples.filter(proof => proof.assetId === hookId);
  assert.deepEqual(hookSource.map(proof => [proof.modelId, proof.role]), [
    ["lasershot-grappling-hook-neca", "main"], ["lasershot-assault-cannon-neca", "projectile"],
  ]);
  assert.equal(new Set(hookSource.map(proof => proof.sha256)).size, 1, "the projectile uses the same authored source");
  const hookPalette = modelPalettes.find(palette => palette.producedArsenalEntryId === "lasershot-grappling-hook-neca");
  const cannonPalette = modelPalettes.find(palette => palette.producedArsenalEntryId === "lasershot-assault-cannon-neca");
  assert.deepEqual(cannonPalette.samples.find(sample => sample.id === hookId).colors, hookPalette.samples[0].colors);
  for (const palette of accessoryPalettes) {
    assert.equal(palette.producedArsenalEntryId, undefined, "accessories never invent a weapon model");
    for (const sample of palette.samples) {
      const label = archiveLabels.find(asset => asset.id === "archive-20261204:" + sample.id);
      assert.ok(label, sample.id);
      assert.equal(sample.label, label.label);
      assert.equal(receipt.samples.find(proof => proof.paletteId === palette.id && proof.sampleId === sample.id).modelId, null);
    }
  }
});

test("the three preserved PHG sources remain historical pigments of their original models after V280", () => {
  const modelIds = ["elder-sword-phg", "feral-crossbolt-gun-phg", "war-club-phg"];
  assert.deepEqual(historicalSamples.map(sample => sample.id).sort(), modelIds);
  assert.equal(receipt.historicalSampleCount, modelIds.length);
  for (const modelId of modelIds) {
    const palette = modelPalettes.find(candidate => candidate.producedArsenalEntryId === modelId);
    const entry = catalogue.entries.find(candidate => candidate.id === modelId);
    const previous = palette.samples.find(sample => sample.id === modelId);
    const current = palette.samples[0];
    assert.equal(current.id, modelId + "-v280");
    assert.equal(current.id, entry.defaultAssetId);
    assert.equal(current.id, palette.sourceAssetId);
    assert.deepEqual(palette.samples.map(sample => sample.id), [modelId + "-v280", modelId]);
    assert.equal(current.sourceStatus, undefined);
    assert.equal(previous.sourceStatus, "historical");
    assert.equal(previous.label, "Pigments de l’illustration antérieure");
    assert.deepEqual(previous.supersededByAssetIds, [current.id]);
    assert.equal(byAsset.get(current.id).revisionOf, previous.id);
    assert.ok(!entry.visuals.some(visual => visual.assetId === previous.id), "an old pigment source never reinstalls a superseded weapon image");
    assert.notDeepEqual(previous.colors, current.colors, "the revised sprite is sampled from its own actual pixels");
    assert.ok(api.searchHunterColorPalettes(previous.id, "produced-arsenal").some(found => found.id === palette.id));
    for (const assetId of [previous.id, current.id]) {
      for (const url of byAsset.get(assetId).sourceUrls) assert.ok(palette.sourceUrls.includes(url));
      for (const reference of byAsset.get(assetId).referenceIds) assert.ok(palette.sourceReferenceIds.includes(reference));
    }
    const proof = receipt.samples.find(sample => sample.paletteId === palette.id && sample.assetId === previous.id);
    assert.equal(proof.modelId, modelId);
    assert.equal(proof.sha256, byAsset.get(modelId).sha256);
    assert.equal(proof.role, "historical-source");
    assert.equal(proof.state, "superseded");
    assert.equal(proof.sourceStatus, "historical");
    assert.deepEqual(proof.supersededByAssetIds, previous.supersededByAssetIds);
  }
});

test("the production sampler rejects an unrelated orphan and a cyclic revision before writing", () => {
  const workflowPython = process.env.RUNNER_TEMP && `${process.env.RUNNER_TEMP}/yautja-color-sampler/bin/python`;
  const python = workflowPython && existsSync(workflowPython) ? workflowPython : "python3";
  execFileSync(python, [fileURLToPath(new URL("./test_yautja_arsenal_colors.py", import.meta.url))],
    { cwd: root, encoding: "utf8", stdio: "pipe" });
});

test("all source PNG bytes, dimensions and provenance match the immutable arsenal catalogue", () => {
  assert.equal(receipt.sourceCatalogueSha256, sha(read("app/game/data/producedArsenal.json")));
  for (const path of cataloguePaths) assert.equal(receipt.inputSha256[path], sha(read(path)), path);
  assert.equal(receipt.sourceLabelCatalogueSha256, sha(read("app/game/data/archiveRecoveredSprites20261204.json")));
  assert.equal(receipt.sampler.path, "scripts/build-yautja-color-library.py");
  assert.equal(receipt.sampler.sha256, sha(read(receipt.sampler.path)));
  assert.equal(receipt.generator.path, "scripts/build-yautja-arsenal-colors.py");
  assert.equal(receipt.generator.sha256, sha(read(receipt.generator.path)));
  assert.equal(receipt.palettes, palettes.length);
  assert.equal(receipt.modelPaletteCount, catalogue.entries.length);
  assert.equal(receipt.accessoryPaletteCount, accessoryPalettes.length);
  assert.equal(receipt.sourceAssetCount, catalogue.assets.length);
  assert.equal(receipt.sampleCount, receipt.samples.length);
  assert.equal(receipt.historicalSampleCount, historicalSamples.length);
  assert.equal(receipt.samples.length, palettes.reduce((total, palette) => total + palette.samples.length, 0));
  assert.equal(new Set(receipt.samples.map(proof => `${proof.paletteId}/${proof.sampleId}`)).size, receipt.samples.length);
  for (const proof of receipt.samples) {
    const asset = byAsset.get(proof.assetId);
    assert.ok(asset, proof.assetId);
    assert.equal(proof.path, asset.src);
    const bytes = read("public" + proof.path);
    assert.equal(sha(bytes), asset.sha256, asset.id);
    assert.equal(proof.sha256, asset.sha256, asset.id);
    assert.equal(bytes.length, asset.bytes);
    assert.equal(proof.bytes, asset.bytes);
    assert.equal(bytes.toString("ascii", 1, 4), "PNG", asset.id);
    assert.equal(bytes.readUInt32BE(16), proof.width);
    assert.equal(bytes.readUInt32BE(20), proof.height);
    assert.equal(proof.width, asset.width);
    assert.equal(proof.height, asset.height);
    assert.deepEqual(proof.sourceRect, asset.sourceRect, "the receipt names the same sampled source window");
    if (asset.sourceRect) {
      const { x, y, width, height, imageWidth, imageHeight } = asset.sourceRect;
      assert.ok([x, y, width, height, imageWidth, imageHeight].every(Number.isSafeInteger), asset.id);
      assert.deepEqual([imageWidth, imageHeight], [asset.width, asset.height], asset.id);
      assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= imageWidth && y + height <= imageHeight, asset.id);
    }
    assert.deepEqual(proof.referenceIds, asset.referenceIds);
    assert.deepEqual(proof.sourceUrls, asset.sourceUrls);
    assert.equal(proof.artStatus, asset.artStatus);
    assert.equal(proof.canonicalFidelity, asset.canonicalFidelity);
  }
});

test("all arsenal swatches are valid reference pigments without body assignments or official colour claims", () => {
  assert.equal(sampled.officialColorCertification, false);
  assert.equal(sampled.method, "opaque-pixel-weighted-clusters-v2");
  assert.equal(receipt.method, sampled.method);
  for (const palette of palettes) {
    assert.equal(palette.origin, "produced-arsenal");
    assert.equal(palette.evidence, "sampled-game-art");
    assert.ok(palette.note.includes("certifi"));
    assert.deepEqual(palette.channels, {}, "weapon hues have no automatic body-surface assignment");
    assert.ok(palette.samples.length > 0);
    for (const sample of palette.samples) {
      assert.equal(sample.channel, "reference");
      assert.deepEqual(Object.keys(sample.colors).sort(), ["accent", "primary", "secondary"]);
      for (const color of Object.values(sample.colors)) assert.match(color, /^#[0-9a-f]{6}$/);
      assert.ok(sample.label.trim());
    }
  }
});

const fixture = () => api.normalizeHunterAppearanceV146({ ...structuredClone(api.DEFAULT_HUNTER_APPEARANCE),
  presetId: "custom", userVariant: { variantId: api.USER_HUNTER_VARIANTS[0].id, partOverrides: { mask: null } },
  producedArsenalSelections: { "energy-rifle": "ahab-engineer-gun" },
  piecesV146: { chest: { primary: "#114477", secondary: "#445566", accent: "#aabbcc", light: null } },
});
const geometry = appearance => {
  const { chromaticsV113: _chromatics, piecesV146: _pigments, presetId: _preset, userVariant, assembliesV188, ...identity } = appearance;
  const { slotColors: _local, ...selection } = userVariant;
  return { identity, selection, assembliesV188, parts: api.userHunterVariantParts(appearance) };
};

test("selecting an arsenal reference as a whole palette leaves appearance and model ownership untouched", () => {
  const appearance = fixture();
  const before = JSON.stringify(appearance);
  for (const palette of palettes) assert.equal(api.applyHunterColorPalette(appearance, palette.id), appearance, palette.id);
  assert.equal(JSON.stringify(appearance), before);
});

test("every produced sprite contributes a reusable armour pigment while geometry and equipment remain unchanged", () => {
  const appearance = fixture(), before = JSON.stringify(appearance), identity = geometry(appearance);
  for (const palette of palettes) for (const sample of palette.samples) {
    const painted = api.applyHunterPigmentToPiece(appearance, "chest", "accent", sample.colors.accent);
    assert.equal(painted.piecesV146.chest.accent, sample.colors.accent, palette.id + "/" + sample.id);
    assert.equal(painted.piecesV146.chest.primary, appearance.piecesV146.chest.primary);
    assert.equal(painted.piecesV146.chest.secondary, appearance.piecesV146.chest.secondary);
    assert.deepEqual(geometry(painted), identity);
  }
  assert.equal(JSON.stringify(appearance), before, "applying pigments never mutates the source appearance");
});
