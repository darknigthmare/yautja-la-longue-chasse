import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const readJson = async path => JSON.parse(await readFile(resolve(root, path), "utf8"));
const catalogue = await readJson("app/game/data/userHunterVariants.json");
const arsenal = await readJson("app/game/data/producedArsenal.json");
const inventory = await readJson("production/user-variants-series03/reference-inventory.json");
const retention = await readJson("production/user-variants-series03/baseline-retention.json");
const series = catalogue.variants.filter(variant => variant.id.startsWith("series03-"));
const bundle = await build({ stdin: { contents: `
  export * from "./app/game/userHunterVariants.ts";
  export * from "./app/game/hunterRig.ts";
  export * from "./app/game/producedArsenal.ts";
  export {defaultSave, normalizeSave, writeSaveWithStatus, loadSave} from "./app/game/save.ts";
`, resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node",
  target: "es2022", write: false, logLevel: "silent" });
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const storage = () => {
  const entries = new Map();
  return { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key) };
};

test("series03 admits only actually produced complete characters, with separate native equipment and existing weapon bindings", async () => {
  assert.ok(series.length > 0, "Aggregate reviewed series03 outputs before running their runtime qualification");
  const expected = new Set(inventory.references.flatMap(reference => reference.subjects.map(subject => subject.id)));
  assert.deepEqual(m.USER_HUNTER_VARIANTS.map(variant => variant.id), catalogue.variants.map(variant => variant.id));
  assert.deepEqual(m.USER_HUNTER_PARTS.map(part => part.id), catalogue.parts.map(part => part.id));
  assert.deepEqual(m.PRODUCED_ARSENAL.map(entry => entry.id), arsenal.entries.map(entry => entry.id));
  for (const variant of series) {
    assert.ok(expected.has(variant.id), variant.id);
    const compiled = await readJson(`production/user-variants-series03/compiled/${variant.id}.json`);
    assert.deepEqual(compiled.variant, variant);
    assert.equal(variant.artStatus, "generated-unvalidated");
    const parts = m.userHunterVariantParts({ userVariant: { variantId: variant.id, partOverrides: {} } });
    const anatomy = parts.filter(part => m.USER_HUNTER_BODY_SLOTS.includes(part.slot));
    assert.equal(anatomy.length, 15, variant.id);
    assert.deepEqual(new Set(anatomy.map(part => part.slot)), new Set(m.USER_HUNTER_BODY_SLOTS), variant.id);
    assert.equal(new Set(parts.map(part => part.slot)).size, parts.length, variant.id);
    for (const part of parts) {
      assert.equal(part.removable, !m.USER_HUNTER_BODY_SLOTS.includes(part.slot));
      await access(resolve(root, "public" + part.src));
    }
    for (const id of variant.weaponEntryIds) assert.ok(m.PRODUCED_ARSENAL.some(entry => entry.id === id), id);
  }
});

test("the earlier character, part, accessory and arsenal records retain their values and order", () => {
  // The producer records Python-canonical JSON hashes, preserving 128.0 as a
  // float. Parsing through JavaScript first would turn it into 128 and report a
  // false mutation for every historical bind. Read the native JSON in Python.
  const retained = JSON.parse(execFileSync("python3", ["-c", String.raw`
import json, hashlib
from pathlib import Path
def load(path): return json.loads(Path(path).read_text())
c=load('app/game/data/userHunterVariants.json');a=load('app/game/data/producedArsenal.json')
b=load('production/user-variants-series03/baseline-retention.json')
fields={'variants':c['variants'],'parts':c['parts'],'accessoryCollections':c.get('accessoryCollections',[]),
        'arsenalAssets':a['assets'],'arsenalEntries':a['entries']}
result={}
for field,expected in b['sections'].items():
    ids={row['id'] for row in expected}
    result[field]=[{'id':row['id'],'sha256':hashlib.sha256(json.dumps(row,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()}
                   for row in fields[field] if row['id'] in ids]
print(json.dumps(result))
`], { cwd: root, encoding: "utf8", timeout: 10000 }));
  for (const [field, expected] of Object.entries(retention.sections)) {
    assert.deepEqual(retained[field], expected, field);
  }
});

test("each new character's equipment detaches independently and the campaign writer retains its removals and borrowed pieces", () => {
  for (const variant of series) {
    const before = m.normalizeSave(m.defaultSave("2026-12-07T00:00:00.000Z"));
    const selected = m.selectUserHunterVariant(before.appearance, variant.id);
    const original = m.userHunterVariantParts(selected);
    const anatomy = original.filter(part => !part.removable);
    let stripped = selected;
    for (const part of original.filter(part => part.removable)) {
      const oneRemoved = m.selectUserHunterPart(selected, part.slot, null);
      assert.deepEqual(m.userHunterVariantParts(oneRemoved), original.filter(candidate => candidate.id !== part.id), part.id);
      stripped = m.selectUserHunterPart(stripped, part.slot, null);
    }
    assert.deepEqual(m.userHunterVariantParts(stripped), anatomy, variant.id);
    const borrowed = m.USER_HUNTER_PARTS.find(part => part.slot === "mask" && part.variantId !== variant.id);
    assert.ok(borrowed, "An existing independently removable mask is available");
    const mixed = m.selectUserHunterPart(stripped, "mask", borrowed.id);
    const save = { ...before, appearance: mixed }, memory = storage();
    assert.equal(m.writeSaveWithStatus(save, memory, "series03-roundtrip").persisted, true);
    const restored = m.loadSave(memory, "series03-roundtrip");
    assert.deepEqual(restored.appearance.userVariant, mixed.userVariant, variant.id);
    assert.deepEqual(m.userHunterVariantParts(restored.appearance).filter(part => !part.removable), anatomy, variant.id);
    assert.equal(m.userHunterVariantParts(restored.appearance).find(part => part.slot === "mask").id, borrowed.id);
    const beforeState = { ...before }, afterState = { ...m.normalizeSave(save) };
    delete beforeState.appearance;
    delete afterState.appearance;
    assert.deepEqual(afterState, beforeState, `${variant.id}: cosmetic selection grants no progression or weapon`);
    assert.deepEqual(m.selectUserHunterVariant(restored.appearance, variant.id).userVariant.partOverrides, {});
  }
});

test("new native layers reach the shared Canvas painter across six poses and both orientations", () => {
  let combinations = 0;
  for (const variant of series) {
    const appearance = { userVariant: { variantId: variant.id, partOverrides: {} } };
    for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
      const frame = m.solveHunterRig({ pose, facing, phase: .37, speed: 240, aimAngle: .24 });
      const layers = m.userHunterVariantLayers(appearance, frame);
      assert.equal(layers.length, variant.defaultPartIds.length, `${variant.id}/${pose}/${facing}`);
      for (const layer of layers) {
        assert.ok(Object.values(layer.matrix).every(Number.isFinite), layer.part.id);
        const calls = [], image = { src: layer.part.src };
        const context = { save() { calls.push("save"); }, transform(...args) { calls.push(args); },
          drawImage(...args) { calls.push(args); }, restore() { calls.push("restore"); } };
        assert.equal(m.drawUserHunterVariantLayer(context, image, layer), true);
        const { a, b, c, d, e, f } = layer.matrix;
        const { x, y, width, height } = layer.part.placement;
        assert.deepEqual(calls, ["save", [a, b, c, d, e, f], [image, x, y, width, height], "restore"]);
      }
      combinations++;
    }
  }
  assert.equal(combinations, series.length * 12);
});
