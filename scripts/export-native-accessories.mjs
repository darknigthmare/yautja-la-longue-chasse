/** Publish the existing native-master cuts unchanged. No drawing or resampling. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourcePath = "production/native-outfits-20261206/manifest.json";
const proofRoot = "production/mounted-perspective-20261206/native-accessories";
const assetRoot = "/game/assets/v3/actors/yautja/hunter/accessories-fitted";
const check = process.argv.includes("--check");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const sourceBytes = await readFile(resolve(root, sourcePath));
const source = JSON.parse(sourceBytes);
const catalogue = {}, records = [], outputs = new Map();
assert.equal(source.counts.accessoryReviewCutouts, 78);
for (const [morph, entry] of Object.entries(source.morphs)) {
  assert.equal(entry.accessories.length, 13);
  catalogue[morph] = {};
  for (const cut of entry.accessories) {
    const bytes = await readFile(resolve(root, cut.cutout.path));
    assert.equal(hash(bytes), cut.cutout.sha256, cut.cutout.path + ": frozen master cut changed");
    assert.equal(cut.mismatch, 0);
    const src = `${assetRoot}/${morph}/${cut.key}.png`;
    outputs.set("public" + src, bytes);
    catalogue[morph][cut.key] = { key: cut.key, src, placement: cut.placement, bone: cut.bone,
      source: cut.src, sourceRegistration: cut.matrix };
    records.push({ morph, key: cut.key, sourceCut: cut.cutout.path, runtimePath: "public" + src,
      sha256: cut.cutout.sha256, bytes: bytes.length, placement: cut.placement, bone: cut.bone });
  }
}
assert.equal(Object.keys(catalogue).length, 6);
assert.equal(records.length, 78);
outputs.set("app/game/hunterNativeAccessoryData.json", Buffer.from(JSON.stringify(catalogue, null, 2) + "\n"));
outputs.set(`${proofRoot}/manifest.json`, Buffer.from(JSON.stringify({ schema: 1,
  status: "generated-unvalidated", sourceManifest: sourcePath, sourceManifestSha256: hash(sourceBytes),
  process: "Byte-for-byte publication of the existing 78 equipped-master cutouts; no raster changes.",
  bodies: 6, runtimeAccessoryCutouts: 78, newDrawings: 0, uniquePngHashes: new Set(records.map(r => r.sha256)).size,
  records, retainedDynamicContracts: [
    "Only the exact Jungle Hunter V139 factory sources use these factory cuts. Other identities and custom-colour SVGs keep their selected source.",
    "Legacy V3 gauntlets remain available through their own cuts and original-source fallback.",
    "Produced arsenal, loadout visibility, gauntlet hinge, blade slide, caster bones, gameplay and saves remain authoritative.",
    "Dreads, native gear and trophies already have separate runtime sources. No hidden anatomy, harness or backpack is invented.",
  ] }, null, 2) + "\n"));
let changed = 0;
for (const [path, bytes] of outputs) {
  const file = resolve(root, path);
  const previous = await readFile(file).catch(() => null);
  if (previous?.equals(bytes)) continue;
  changed++;
  if (!check) { await mkdir(dirname(file), { recursive: true }); await writeFile(file, bytes); }
}
console.log(JSON.stringify({ ok: !check || changed === 0, check, outputs: outputs.size,
  changed, bodies: 6, cutouts: records.length, uniquePngHashes: new Set(records.map(r => r.sha256)).size }));
if (check && changed) process.exitCode = 1;
