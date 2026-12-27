import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({bundle: true, format: 'esm', write: false, platform: 'neutral', mainFields: ['module', 'main'], stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
  export * as T from 'three'; export * from './yautjaMechanics'; export {weaponModel, wristModel} from './ExoArsenalModels'; export {launcherModel} from './ExoLauncherModels'; export {default as arsenal} from './data/exoArsenal.json';`}});
const {T, arsenal, banded, extend, launcherModel, SHAFTS, weaponModel, wristModel} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));

/** Only what is drawn counts. */
const room = g => { const box = new T.Box3(), p = new T.Vector3(); g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh || !o.visible) return; const a = o.geometry.getAttribute('position'), n = Math.min(a.count, o.geometry.drawRange.count); for (let i = 0; i < n; i++) box.expandByPoint(p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); }); return box; };
const scales = g => { let far = 0; g.traverse(o => { far = Math.max(far, Math.abs(o.scale.z - 1), Math.abs(o.scale.y - 1)); }); return far; };

test('une pièce coupée garde sa surface et ses couleurs', () => {
  const g = new T.BoxGeometry(1, 1, 4), area = b => { const p = b.getAttribute('position'), [x, y, z] = [0, 1, 2].map(() => new T.Vector3()); let n = 0; for (let i = 0; i < p.count; i += 3) n += new T.Triangle(x.fromBufferAttribute(p, i), y.fromBufferAttribute(p, i + 1), z.fromBufferAttribute(p, i + 2)).getArea(); return n; };
  const parts = banded(g, [-1, .5]); assert.equal(parts.length, 3); assert.ok(Math.abs(parts.reduce((n, p) => n + area(p), 0) - 18) < 1e-5);
  parts.forEach((p, i) => { p.computeBoundingBox(); assert.ok(p.boundingBox.min.z >= [-2, -1, .5][i] - 1e-6 && p.boundingBox.max.z <= [-1, .5, 2][i] + 1e-6); assert.ok(p.hasAttribute('uv') && p.hasAttribute('normal')); });
});
test('chaque paire de lames coulisse sans s’étirer et laisse voir ses pointes', () => {
  for (const {id} of arsenal.wrist) {
    const g = wristModel(id), open = -room(g).min.z; extend(g, 0); const shut = -room(g).min.z; assert.equal(scales(g), 0, id);
    assert.ok(shut < open * .62, `${id} : ${shut} sur ${open}`); if (id !== 'exile') assert.ok(shut > .04, id + ' : pointes visibles'); else assert.ok(shut < .05, 'exile : lames cachées');
    let last = shut; for (let k = 0; k <= 1.0001; k += .1) { extend(g, k); const now = -room(g).min.z; assert.ok(now >= last - 1e-6, id + ' recule'); last = now; } assert.ok(Math.abs(last - open) < 1e-6, id);
  }
});
test('les hampes rentrent par leurs deux bouts, étage par étage', () => {
  for (const [id, {behind}] of Object.entries(SHAFTS)) {
    const g = weaponModel(id), open = room(g); extend(g, 0); const shut = room(g), long = b => b.max.z - b.min.z; assert.equal(scales(g), 0, id);
    assert.ok(long(shut) < long(open) * .74, `${id} : ${long(shut)} sur ${long(open)}`); assert.ok(shut.min.z > open.min.z + .1, id); if (behind) assert.ok(shut.max.z < open.max.z - .1, id);
    // Halfway, one stage is locked while the next still waits.
    extend(g, 1); assert.ok(Math.abs(long(room(g)) - long(open)) < 1e-6, id);
  }
});
test('les étoiles et la grande hache tournent sur leurs charnières', () => {
  for (const [make, id, less] of [[launcherModel, 'six-shuriken', .8], [launcherModel, 'twin-shuriken', .75]]) {
    const g = make(id), wide = b => Math.hypot(b.max.y - b.min.y, b.max.z - b.min.z), open = wide(room(g)); extend(g, 0); const shut = wide(room(g)); assert.equal(scales(g), 0, id); assert.ok(shut < open * less, `${id} : ${shut} sur ${open}`); extend(g, 1); assert.ok(Math.abs(wide(room(g)) - open) < 1e-6);
  }
  // The iron of the axe goes from one side of the shaft to the other.
  const axe = weaponModel('great-axe'), low = room(axe).min.y; extend(axe, 0); assert.ok(room(axe).min.y > low + .1);
  assert.doesNotThrow(() => extend(weaponModel('elder-sword'), 0));
});
