import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const data = JSON.parse(await readFile(new URL("../app/game/data/userHunterMountParts.json", import.meta.url), "utf8"));
const bundle = await build({ entryPoints: ["app/game/userHunterMountParts.ts"], absWorkingDir: root,
  bundle: true, write: false, format: "cjs", platform: "node", target: "es2022", logLevel: "silent" });
const loaded = { exports: {} };
new Function("module", "exports", bundle.outputFiles[0].text)(loaded, loaded.exports);
const m = loaded.exports;
const clone = () => JSON.parse(JSON.stringify(data));

test("the mount inspector separates two complete views, two bodies and eleven equipment images", () => {
  assert.equal(m.USER_HUNTER_MOUNT_PARTS.length, 15);
  for (const [kind, count] of [["complete-study", 2], ["body", 2], ["equipment", 11]]) {
    assert.equal(m.USER_HUNTER_MOUNT_PARTS.filter(part => part.kind === kind).length, count);
  }
  assert.equal(m.userHunterMountParts("series02-rhino-rider").length, 7);
  assert.equal(m.userHunterMountParts("series02-biomech-rider").length, 8);
  assert.deepEqual(m.userHunterMountParts("unknown"), []);
  assert.deepEqual(m.userHunterMountParts(null), []);
  assert.ok(Object.isFrozen(m.USER_HUNTER_MOUNT_PARTS));
  assert.ok(m.USER_HUNTER_MOUNT_PARTS.every(part => Object.isFrozen(part) && Object.isFrozen(part.pivot)));
});

test("unknown version, playable-rig claims, duplicate IDs and invalid owners cannot enter the inspector", () => {
  for (const replacement of [{ schemaVersion: 2 }, { playableMountedRig: true }]) {
    assert.deepEqual(m.compileUserHunterMountParts({ ...clone(), ...replacement }), []);
  }
  const duplicate = clone(); duplicate.parts.push(duplicate.parts[0]);
  assert.equal(m.compileUserHunterMountParts(duplicate).some(part => part.id === duplicate.parts[0].id), false);
  for (const corruption of [
    { src: "/assets/user-variants/other/mount-parts/saddle.png" },
    { id: "another-owner-saddle" }, { width: 0 }, { height: Infinity },
    { pivot: { x: -1, y: 1 } }, { pivot: { x: 1e6, y: 1 } },
    { artStatus: "validated" }, { pivotKind: "attachment-study" },
  ]) {
    const bad = clone(); Object.assign(bad.parts[0], corruption);
    assert.equal(m.compileUserHunterMountParts(bad).some(part => part.id === bad.parts[0].id), false);
  }
});

test("all PNGs reproduce the source extraction and retained RGB pixels without painting", () => {
  const check = JSON.parse(execFileSync(process.env.PYTHON || "python", ["scripts/export-user-mount-parts-series02.py", "--check"],
    { cwd: root, encoding: "utf8", maxBuffer: 1024 * 1024 }));
  assert.equal(check.checked, true);
  assert.equal(check.nativeSourceHashesVerified, 2);
  assert.equal(check.retainedRgbPixelsEqualSource, true);
  assert.equal(check.playableMountedRig, false);
});

test("biomechanical silhouettes retain both detached tails and share no source pixels", () => {
  const script = `import json
from pathlib import Path
import numpy as np
from PIL import Image
m=json.loads(Path('production/user-variants-series02/mounts/parts-manifest.json').read_text())
parts={p['role']:p for p in m['parts'] if p['variantId']=='series02-biomech-rider'}
fields=[]
# Measured alpha>150 silhouettes include their disconnected tail components.
for role,expected in [('mounted-study',256569),('mount-without-rider',163688)]:
 p=parts[role];a=np.asarray(Image.open('public'+p['src']))[:,:,3]
 assert int((a>150).sum())==expected,(role,int((a>150).sum()))
 full=np.zeros((1024,1536),bool);x,y=p['sourceOrigin'];full[y:y+a.shape[0],x:x+a.shape[1]]=a>0
 fields.append(full)
assert not (fields[0]&fields[1]).any(),'The two exported creatures share pixels'
# Head armor no longer carries either ear, the horn socket skin or the muzzle.
p=next(p for p in m['parts'] if p['id']=='series02-rhino-rider-forehead-barding')
a=np.asarray(Image.open('public'+p['src']))[:,:,3];x,y=p['sourceOrigin']
for sx,sy in [(1309,135),(1435,136),(1387,179),(1400,265)]:
 assert not (0<=sx-x<a.shape[1] and 0<=sy-y<a.shape[0] and a[sy-y,sx-x]>0),(sx,sy)
print('tails-separated-and-anatomy-removed')
`;
  assert.equal(execFileSync(process.env.PYTHON || "python", ["-c", script], { cwd: root, encoding: "utf8" }).trim(),
    "tails-separated-and-anatomy-removed");
});
