import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const readJson = async path => JSON.parse(await readFile(resolve(root, path), "utf8"));
const catalogue = await readJson("app/game/data/userHunterVariants.json");
const arsenal = await readJson("app/game/data/producedArsenal.json");
const maskManifest = await readJson("production/user-variants-series02/masks/manifest.json");
const maskPlan = await readJson("production/user-variants-series02/masks/generation-plan.json");
const baseline = await readJson("production/user-variants-series02/baseline-retention.json");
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
const series = catalogue.variants.filter(variant => variant.id.startsWith("series02-"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

test("the actual mask outputs are admitted once and a failed generation cannot become a selectable phantom", () => {
  assert.ok(maskManifest.parts.length > 0);
  const pending = (maskManifest.missing ?? []).map(item => typeof item === "string" ? item : item.id);
  const produced = maskManifest.parts.map(part => part.id);
  assert.equal(new Set([...produced, ...pending]).size, produced.length + pending.length);
  assert.deepEqual([...produced, ...pending].sort(), maskPlan.assets.map(item => item.id).sort());
  assert.equal(m.USER_HUNTER_ACCESSORY_COLLECTIONS.filter(item => item.id === "series02-masks").length, 1);
  assert.ok(!m.USER_HUNTER_VARIANTS.some(item => item.id === "series02-masks"));
  for (const part of maskManifest.parts) {
    const installed = m.USER_HUNTER_PARTS.filter(item => item.id === part.id);
    assert.equal(installed.length, 1, part.id);
    assert.deepEqual(installed[0], part, part.id);
  }
  for (const id of pending) assert.ok(!m.USER_HUNTER_PARTS.some(part => part.id === id), id);
});

test("the independently generated masks retain their native bytes, alpha silhouette and uniform rig scale", async () => {
  const records = new Map(maskManifest.assets.map(record => [record.path, record]));
  for (const part of maskManifest.parts) {
    const file = "public" + part.src, expected = records.get(file);
    assert.ok(expected, `Native manifest record for ${part.id}`);
    const bytes = await readFile(resolve(root, file));
    assert.equal(sha(bytes), expected.sha256, part.id);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, expected.width); assert.equal(info.height, expected.height);
    let visible = 0, transparent = 0, left = info.width, top = info.height, right = 0, bottom = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const alpha = data[(y * info.width + x) * 4 + 3];
      if (alpha > 0) visible++; else transparent++;
      if (alpha > (expected.boundsThreshold ?? 0)) {
        left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1);
      }
    }
    assert.ok(visible > 1000 && transparent > 1000, `${part.id}: visible alpha silhouette`);
    assert.deepEqual([left, top, right, bottom], expected.bounds, part.id);
    assert.ok(Math.abs(part.placement.width / info.width - part.placement.height / info.height) < 1e-6, part.id);
  }
});

test("every native independent mask survives the real campaign serializer and follows the selected head in both directions", () => {
  const variant = series[0] ?? m.USER_HUNTER_VARIANTS[0];
  assert.ok(variant, "An actual complete character is installed");
  for (const part of maskManifest.parts) {
    const save = m.defaultSave("2026-12-05T00:00:00.000Z");
    save.appearance = m.selectUserHunterPart(m.selectUserHunterVariant(save.appearance, variant.id), "mask", part.id);
    const storageMap = new Map(), storage = { getItem: key => storageMap.get(key) ?? null,
      setItem: (key, value) => storageMap.set(key, value), removeItem: key => storageMap.delete(key) };
    assert.equal(m.writeSaveWithStatus(save, storage, "series02-native-mask").persisted, true);
    const restored = m.loadSave(storage, "series02-native-mask");
    assert.deepEqual(restored.appearance.userVariant, save.appearance.userVariant);
    assert.equal(m.userHunterVariantParts(restored.appearance).find(item => item.slot === "mask").id, part.id);
    const beforeAnatomy = m.userHunterVariantParts(restored.appearance).filter(item => m.USER_HUNTER_BODY_SLOTS.includes(item.slot));
    const removed = m.selectUserHunterPart(restored.appearance, "mask", null);
    assert.deepEqual(m.userHunterVariantParts(removed).filter(item => m.USER_HUNTER_BODY_SLOTS.includes(item.slot)), beforeAnatomy);
    assert.equal(m.userHunterVariantParts(removed).some(item => item.slot === "mask"), false);
    for (const facing of [-1, 1]) for (const pose of ["idle", "run", "jump", "climb"]) {
      const frame = m.solveHunterRig({pose, facing, phase: .34, speed: 240});
      const layer = m.userHunterVariantLayers(restored.appearance, frame).find(item => item.part.id === part.id);
      assert.ok(layer, `${part.id} ${pose} ${facing}`);
      assert.ok(Object.values(layer.matrix).every(Number.isFinite));
      const target = m.retargetUserHunterRigFrame(restored.appearance, frame);
      const expected = m.relativeBoneMatrix(target, m.solveHunterRig({pose:"idle", facing:1, phase:0, aimAngle:0}), "head");
      assert.deepEqual(layer.matrix, expected, `${part.id}: historical registration follows selected head`);
    }
  }
});

test("all installed series02 bodies and weapons are admitted without losing original catalogue identities or order", async () => {
  assert.deepEqual(m.USER_HUNTER_VARIANTS.map(variant => variant.id), catalogue.variants.map(variant => variant.id));
  assert.deepEqual(m.PRODUCED_ARSENAL.map(entry => entry.id), arsenal.entries.map(entry => entry.id));
  const fields = { variants: catalogue.variants, parts: catalogue.parts, accessoryCollections: catalogue.accessoryCollections ?? [],
    arsenalAssets: arsenal.assets, arsenalEntries: arsenal.entries };
  for (const [name, expected] of Object.entries(baseline.sections)) {
    const ids = new Set(expected.map(item => item.id));
    assert.deepEqual(fields[name].filter(item => ids.has(item.id)).map(item => item.id), expected.map(item => item.id), name);
  }
  for (const variant of series) {
    const parts = m.userHunterVariantParts({userVariant:{variantId:variant.id,partOverrides:{}}});
    assert.equal(parts.filter(part => m.USER_HUNTER_BODY_SLOTS.includes(part.slot)).length, 15, variant.id);
    for (const part of parts) await access(resolve(root, "public" + part.src));
    for (const id of variant.weaponEntryIds) assert.ok(m.PRODUCED_ARSENAL.some(entry => entry.id === id), id);
  }
  // The compiler verifies record values by immutable hash, not merely their IDs,
  // plus every compiled native output and the source kit/layout/underlayer hashes.
  const check = JSON.parse(execFileSync(process.env.PYTHON || "python", ["scripts/build-user-variants-series02.py", "--check"],
    {cwd:root,encoding:"utf8",maxBuffer:2*1024*1024}));
  assert.equal(check.checked, true);
  for (const status of Object.values(check.retention)) assert.equal(status.status, "PASS");
});

test("the cropped blue-horned firearm cannot acquire a fabricated complete arsenal entry", () => {
  const badFamilies = new Set(["rifle", "energy-rifle", "spear-gun", "wrist-cannon", "plasma-caster", "grappling-hook"]);
  for (const entry of arsenal.entries.filter(item => item.id.startsWith("user-series02-blue-horns-"))) {
    assert.ok(!badFamilies.has(entry.binding.id), entry.id);
  }
  const script = `import importlib.util
from pathlib import Path
p=Path('scripts/build-user-variants-series02.py').resolve()
s=importlib.util.spec_from_file_location('series02_guard',p)
m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
_,subjects=m.inventory_subjects()
subject,reference=subjects['series02-blue-horns']
try:
 m.validate_layout(subject,reference,{'id':subject['id'],'weapons':[{'type':'rifle'}]})
except ValueError as error:
 assert 'source firearm is cropped' in str(error),str(error)
 print('cropped-firearm-rejected')
else:
 raise AssertionError('The cropped firearm was admitted')
`;
  const result = execFileSync(process.env.PYTHON || "python", ["-c", script], {cwd:root,encoding:"utf8"});
  assert.equal(result.trim(), "cropped-firearm-rejected");
});

test("reviewed export rectangles work when touching silhouettes produce fewer than two detected bodies", () => {
  const script = `import importlib.util,tempfile
from pathlib import Path
from PIL import Image
p=Path('scripts/build-user-variants-20261205.py').resolve()
s=importlib.util.spec_from_file_location('explicit_crops',p)
m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
with tempfile.TemporaryDirectory(prefix='yautja-explicit-crops-') as temporary:
 m.ROOT=Path(temporary);m.PROD=m.ROOT/'production';m.PUBLIC=m.ROOT/'public/assets/user-variants'
 (m.PROD/'generated').mkdir(parents=True);(m.PROD/'source').mkdir()
 Image.new('RGB',(16,16),(90,110,80)).save(m.PROD/'source/reference.webp')
 reference={'filename':'reference.webp','reference_id':'fixture-ref','quality':'synthetic crop regression'}
 rectangles={'full':[0,0,128,256],'body':[128,0,128,256]}
 for detected,height in [(1,256),(0,512)]:
  ident='fixture-connected-'+str(detected)
  # A single connected, opaque test field crosses both reviewed crop boxes.
  # The taller canvas also verifies that zero full-height candidates is valid.
  kit=Image.new('RGBA',(256,height));kit.paste((90,110,80,255),(0,0,256,256))
  kit.save(m.PROD/'generated'/(ident+'-kit.png'))
  candidates=[c for c in m.components(kit) if c['crop'][0]<kit.width*.66 and c['crop'][3]>kit.height*.65]
  assert len(candidates)==detected
  subject={'id':ident,'label':'Crop regression','visible_details':['fixture'],'hidden_or_cropped':[]}
  try:
   m.build_one(subject,reference,{})
  except ValueError as error:
   assert 'expected two full-size bodies' in str(error)
  else:
   raise AssertionError('Missing reviewed rectangles were silently accepted')
  exported=m.build_one(subject,reference,rectangles)
  assert len(exported['parts'])==15
  assert exported['verification']['fullCrop']==rectangles['full']
  assert exported['verification']['bodyCrop']==rectangles['body']
  assert exported['verification']['bodyReconstructionMaxRGBAError']==0
  assert Image.open(m.PUBLIC/ident/'body-source.png').size==(128,256)
print('explicit-crops-exported')
`;
  const result = execFileSync(process.env.PYTHON || "python", ["-c", script], {cwd:root,encoding:"utf8"});
  assert.equal(result.trim(), "explicit-crops-exported");
});
