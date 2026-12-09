/** Validate this additive fragment through the actual production catalogue/rig. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const production = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(production, "../../..");
const require = createRequire(path.join(root, "package.json"));
const { build } = require("esbuild");
const fragment = JSON.parse(await readFile(path.join(production, "manifest-fragment.json"), "utf8"));
const bundle = await build({
  stdin: { contents: 'export * from "./app/game/userHunterVariants.ts"; export * from "./app/game/hunterRig.ts";',
    resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  outfile: "hornhead-qa.cjs", write: false, logLevel: "silent",
  plugins: [{ name: "hornhead-fragment-only", setup(builder) {
    builder.onLoad({ filter: /[/\\]data[/\\]userHunterVariants\.json$/ }, () => ({ contents: JSON.stringify(fragment), loader: "json" }));
  } }],
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const catalogue = m.compileUserHunterVariants(fragment);
assert.equal(catalogue.variants.length, 1);
assert.equal(catalogue.variants[0].id, "observations-hornhead");
assert.equal(catalogue.parts.length, 28);
assert.equal(catalogue.parts.filter(part => !part.removable).length, 15);
assert.equal(catalogue.parts.filter(part => part.removable).length, 13);
const appearance = { userVariant: { variantId: "observations-hornhead", partOverrides: {} } };
const masked = m.userHunterVariantParts(appearance, true);
const unmasked = m.userHunterVariantParts(appearance, false);
assert.equal(masked.length, 28);
assert.equal(unmasked.length, 27);
assert.ok(unmasked.some(part => part.slot === "head"));
assert.ok(!unmasked.some(part => part.slot === "mask"));
const stripped = { userVariant: { variantId: appearance.userVariant.variantId,
  partOverrides: Object.fromEntries(catalogue.parts.filter(part => part.removable).map(part => [part.slot, null])) } };
assert.equal(m.userHunterVariantParts(stripped).length, 15);

const cases = [], captures = [];
for (const pose of ["idle", "walk", "run"]) for (const facing of [-1, 1]) for (const phase of [0, .25, .5, .75]) {
  const frame = m.solveHunterRig({ pose, facing, phase, speed: pose === "run" ? 1 : .55, aimAngle: 0 });
  const layers = m.userHunterVariantLayers(appearance, frame);
  assert.equal(layers.length, 28);
  for (const { matrix } of layers) for (const value of Object.values(matrix)) assert.ok(Number.isFinite(value));
  const determinant = layers.map(({ matrix: a }) => a.a * a.d - a.b * a.c);
  assert.ok(determinant.every(value => Math.abs(Math.abs(value) - 1) < 1e-7));
  cases.push({ pose, facing, phase, layerCount: layers.length, finiteMatrices: true, rigidTransforms: true });
  if (facing === 1 && (pose === "idle" && phase === 0 || pose === "walk" && phase === .25 || pose === "run" && phase === .75)) {
    captures.push({ id: `${pose}-${phase}`, pose, facing, phase, layers });
  }
}
const ground = m.userHunterVariantGroundPlacement(appearance, 100);
assert.ok(ground && ground.width > 0 && ground.height > 0);
assert.ok(Object.values(ground).every(Number.isFinite));
const linkedEntryIds = catalogue.variants[0].weaponEntryIds;
assert.deepEqual(linkedEntryIds, ["hornhead-champion-sword-neca"]);
const arsenal = JSON.parse(await readFile(path.join(root, "app/game/data/producedArsenal.json"), "utf8"));
assert.ok(arsenal.entries.some(entry => entry.id === linkedEntryIds[0]));
for (const src of [...catalogue.parts.map(part => part.src), catalogue.variants[0].fullBodySrc, catalogue.variants[0].referenceSrc]) {
  assert.ok((await readFile(path.join(root, "public", src))).length > 0);
}
await mkdir(path.join(production, "qa"), { recursive: true });
await writeFile(path.join(production, "qa/runtime.json"), JSON.stringify({
  scope: "Actual production catalogue and affine rig; additive fragment injected in-memory only. No browser/full-game assertion.",
  admittedVariants: 1, bodyParts: 15, equipmentParts: 13, linkedEntryIds,
  maskRemovalPreservesHead: true, allEquipmentRemovable: true, ground, cases,
  canonicalFidelity: "not-certified-1-to-1", artStatus: "generated-unvalidated",
}, null, 2) + "\n");
await writeFile(path.join(production, "qa/rig-captures.json"), JSON.stringify(captures, null, 2) + "\n");
process.stdout.write(JSON.stringify({ admittedVariants: 1, bodyParts: 15, equipmentParts: 13, rigCases: cases.length, passed: true }) + "\n");
