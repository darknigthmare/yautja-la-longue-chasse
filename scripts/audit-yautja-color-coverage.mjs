/** Rebuild the human-reviewable coverage inventory from the actual runtime catalogue. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** Validate coverage against every explicit runtime authority, before writing a report. */
export function validateCatalogueCoverage(api, { userSources, arsenalSources, sourceManifest, ownerProofs, arsenalProofs }) {
  const merge = (documents, field) => {
    const rows = documents.flatMap(document => {
      assert.equal(document.schemaVersion, 1, "Invalid catalogue schema");
      const values = document[field] ?? (field === "accessoryCollections" ? [] : undefined);
      assert.ok(Array.isArray(values), "Missing catalogue array: " + field);
      return values;
    });
    const ids = rows.map(row => row?.id);
    assert.ok(ids.every(id => typeof id === "string" && id.length > 0), "Invalid " + field + " identity");
    assert.equal(new Set(ids).size, ids.length, "Duplicate " + field + " authority");
    return rows;
  };
  const variants = merge(userSources, "variants"), collections = merge(userSources, "accessoryCollections");
  const parts = merge(userSources, "parts"), entries = merge(arsenalSources, "entries"), assets = merge(arsenalSources, "assets");
  for (const [actual, expected, label] of [[api.USER_HUNTER_VARIANTS, variants, "variants"],
    [api.USER_HUNTER_ACCESSORY_COLLECTIONS, collections, "collections"], [api.USER_HUNTER_PARTS, parts, "parts"],
    [api.PRODUCED_ARSENAL, entries, "entries"], [api.PRODUCED_ARSENAL_ASSETS, assets, "assets"]]) {
    assert.deepEqual(actual.map(value => value.id), expected.map(value => value.id), "Runtime silently changed " + label);
    if (label === "parts" || label === "assets") for (let index = 0; index < expected.length; index++) {
      assert.equal(actual[index].src, expected[index].src, "Runtime changed the sampled source: " + expected[index].id);
      assert.deepEqual(actual[index].sourceRect, expected[index].sourceRect, "Runtime changed the sampled window: " + expected[index].id);
    }
  }
  const owners = [...variants, ...collections], ownerIds = new Set(owners.map(owner => owner.id));
  assert.equal(ownerIds.size, owners.length, "Collection shadows a character variant");
  const paletteIds = new Set(api.HUNTER_COLOR_PALETTES.map(palette => palette.id));
  for (const owner of owners) assert.ok(paletteIds.has("user-" + owner.id), "Missing owner palette: " + owner.id);
  for (const entry of entries) assert.ok(paletteIds.has("arsenal-" + entry.id), "Missing arsenal palette: " + entry.id);
  const rectKey = rect => rect == null ? null : [rect.x, rect.y, rect.width, rect.height, rect.imageWidth, rect.imageHeight];
  const validateRect = (rect, width, height, label) => {
    if (rect == null) return;
    assert.ok(typeof rect === "object" && rectKey(rect).every(Number.isSafeInteger), "Invalid sourceRect: " + label);
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.width > 0 && rect.height > 0 && rect.imageWidth > 0 && rect.imageWidth <= 16384
      && rect.imageHeight > 0 && rect.imageHeight <= 16384 && rect.x + rect.width <= rect.imageWidth
      && rect.y + rect.height <= rect.imageHeight, "Out-of-bounds sourceRect: " + label);
    assert.deepEqual([rect.imageWidth, rect.imageHeight], [width, height], "Mismatched sourceRect image: " + label);
  };
  const key = (owner, path, rect, atlas) => JSON.stringify([owner, path, rectKey(rect), atlas ?? null]);
  const proofByWindow = new Map();
  for (const proof of ownerProofs) {
    const window = key(proof.paletteId, proof.path, proof.sourceRect, proof.atlas);
    if (proofByWindow.has(window)) assert.equal(proofByWindow.get(window).sha256, proof.sha256,
      "Conflicting owner source fingerprints");
    else proofByWindow.set(window, proof);
  }
  const sourceRecords = new Map(sourceManifest.assets.map(record => [record.src, record]));
  assert.equal(sourceRecords.size, sourceManifest.assets.length, "Duplicate source manifest path");
  for (const part of parts) {
    assert.ok(ownerIds.has(part.variantId), "Part has no owning identity: " + part.id);
    const proof = proofByWindow.get(key("user-" + part.variantId, part.src, part.sourceRect));
    assert.ok(proof, "Missing sampled window: " + part.id);
    if (part.sourceRect != null) {
      const source = sourceRecords.get(part.src);
      assert.ok(source, "Missing source manifest record: " + part.id);
      validateRect(part.sourceRect, source.width, source.height, part.id);
      assert.equal(proof.sha256, source.sha256, "Wrong source fingerprint: " + part.id);
    }
  }
  for (const asset of assets) {
    validateRect(asset.sourceRect, asset.width, asset.height, asset.id);
    const proofs = arsenalProofs.filter(proof => proof.assetId === asset.id);
    assert.ok(proofs.length > 0, "Missing arsenal source proof: " + asset.id);
    for (const proof of proofs) {
      assert.equal(proof.path, asset.src);
      assert.equal(proof.sha256, asset.sha256, "Wrong arsenal source fingerprint: " + asset.id);
      assert.deepEqual(rectKey(proof.sourceRect), rectKey(asset.sourceRect), "Wrong arsenal window: " + asset.id);
    }
  }
}

async function main() {
  const compiled = await build({ stdin: { contents: `
    export * from "./app/game/hunterColorCatalog.ts";
    export * from "./app/game/userHunterVariants.ts";
    export * from "./app/game/userHunterColors.ts";
    export * from "./app/game/producedArsenal.ts";
    `, resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node", write: false, logLevel: "silent" });
  const loaded = { exports: {} };
  new Function("require", "module", "exports", compiled.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
  const api = loaded.exports;
  const palettes = api.HUNTER_COLOR_PALETTES;
  const json = path => JSON.parse(readFileSync(resolve(root, path), "utf8"));
  validateCatalogueCoverage(api, {
    userSources: [json("app/game/data/userHunterVariants.json"), json("app/game/data/spidermanSkinnerVariantsV1.json")],
    arsenalSources: [json("app/game/data/producedArsenal.json"), json("app/game/data/spidermanSkinnerArsenalV1.json")],
    sourceManifest: json("public/assets/comics/spiderman-skinner/manifest.json"),
    ownerProofs: [...json("production/yautja-colors-20261207/sampling-receipt.json").samples,
      ...json("production/yautja-colors-continuation-20261207/extended-pigments-receipt.json").samples],
    arsenalProofs: json("production/phg-mimicry-arsenal-20261211/v285/pigments/arsenal-sampling-receipt.json").samples,
  });
  assert.equal(new Set(palettes.map(palette => palette.id)).size, palettes.length);
  const hexes = new Set();
  const tripletHexes = new Set();
  let supplementaryPigments = 0;
  for (const palette of palettes) for (const sample of palette.samples) for (const hex of Object.values(sample.colors)) {
    if (hex === null) continue;
    assert.match(hex, /^#[0-9a-f]{6}$/);
    hexes.add(hex);
    tripletHexes.add(hex);
  }
  for (const palette of palettes) for (const sample of palette.samples) for (const pigment of api.hunterSampleAdditionalPigments(palette.id, sample.id)) {
    assert.match(pigment.hex, /^#[0-9a-f]{6}$/);
    hexes.add(pigment.hex);
    supplementaryPigments++;
  }
  const byOrigin = {};
  for (const palette of palettes) byOrigin[palette.origin] = (byOrigin[palette.origin] ?? 0) + 1;
  const palettesByReference = new Map();
  for (const palette of palettes) for (const ref of api.hunterPaletteReferences(palette)) {
    if (!palettesByReference.has(ref.id)) palettesByReference.set(ref.id, []);
    palettesByReference.get(ref.id).push(palette);
  }
  const references = api.HUNTER_COLOR_REFERENCES.map(reference => {
    const associated = palettesByReference.get(reference.id) ?? [];
    const resolution = api.HUNTER_COLOR_RESOLUTIONS.find(item => item.referenceId === reference.id);
    return { id: reference.id, name: reference.name, family: reference.family, origin: reference.origin, channel: reference.channel,
      status: associated.length ? "palette-associated" : "documented-reference-without-reviewed-pigment",
      paletteIds: associated.map(palette => palette.id), sourceUrl: reference.sourceUrl,
      evidence: reference.evidence, officialColorCertification: false,
      ...(resolution ? { continuation: resolution } : {}) };
  });
  const inputFiles = ["app/game/data/yautjaColorLibrary.json", "app/game/data/yautjaArchiveColorPalettes.json",
    "app/game/data/yautjaArsenalColorPalettesV285.json", "app/game/data/yautjaColorSources.json",
    "app/game/data/yautjaExtendedPigments.json",
    "app/game/data/yautjaPhgColorContinuation.json", "app/game/data/yautjaExpandedUniverseColorContinuation.json",
    "app/game/data/yautjaColorReferenceLinks.json", "app/game/data/userHunterVariants.json", "app/game/data/producedArsenal.json",
    "app/game/hunterColorCatalog.ts", "app/game/hunterLore.ts", "app/game/hunterSkinTones.ts",
    "app/game/data/spidermanSkinnerVariantsV1.json", "app/game/data/spidermanSkinnerArsenalV1.json",
    "public/assets/comics/spiderman-skinner/manifest.json", "app/game/userHunterSourceRectV1.ts",
    "app/game/userHunterVariants.ts", "app/game/producedArsenal.ts", "app/game/userHunterColors.ts",
    "production/yautja-colors-20261207/sampling-receipt.json",
    "production/yautja-colors-continuation-20261207/extended-pigments-receipt.json",
    "production/phg-mimicry-arsenal-20261211/v285/pigments/arsenal-sampling-receipt.json"];
  const report = {
    schemaVersion: 2, reviewedOn: "2026-12-11",
    note: "Coverage of the current project resources and documented references; no claim of official RGB or franchise-wide completeness.",
    totals: { palettes: palettes.length, sourceSamples: palettes.reduce((sum, palette) => sum + palette.samples.length, 0),
      distinctHexPigments: hexes.size, distinctTripletHexPigments: tripletHexes.size,
      supplementaryPigmentSwatches: supplementaryPigments, modularCharacters: api.USER_HUNTER_VARIANTS.length,
      modularParts: api.USER_HUNTER_PARTS.length, colorSlotBindings: Object.keys(api.USER_HUNTER_COLOR_BINDINGS).length,
      producedArsenalModels: api.PRODUCED_ARSENAL.length, documentedReferences: references.length,
      documentedSources: api.HUNTER_COLOR_SOURCE_RECORDS.length,
      referencesWithPalette: references.filter(ref => ref.paletteIds.length).length,
      referencesWithoutReviewedPigment: references.filter(ref => !ref.paletteIds.length).length },
    byOrigin, inputSha256: Object.fromEntries(inputFiles.map(path => [path, createHash("sha256").update(readFileSync(resolve(root, path))).digest("hex")])),
    palettes: palettes.map(palette => ({ id: palette.id, label: palette.label, origin: palette.origin, family: palette.family,
      evidence: palette.evidence, channels: Object.keys(palette.channels), sampleCount: palette.samples.length,
      supplementaryPigmentCount: palette.samples.reduce((sum, sample) => sum + api.hunterSampleAdditionalPigments(palette.id, sample.id).length, 0),
      referenceIds: api.hunterPaletteReferences(palette).map(ref => ref.id) })),
    references,
  };
  const outIndex = process.argv.indexOf("--out");
  const out = resolve(root, outIndex < 0 ? "production/phg-mimicry-arsenal-20261211/v285/pigments/coverage.json" : process.argv[outIndex + 1]);
  const encoded = JSON.stringify(report, null, 2) + "\n";
  if (process.argv.includes("--check")) assert.equal(readFileSync(out, "utf8"), encoded, "The current coverage report is stale");
  else { mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, encoded); }
  console.log(JSON.stringify(report.totals));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await main();
