/** Rebuild the human-reviewable coverage inventory from the actual runtime catalogue. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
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
  "app/game/hunterColorCatalog.ts", "app/game/hunterLore.ts", "app/game/hunterSkinTones.ts"];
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
