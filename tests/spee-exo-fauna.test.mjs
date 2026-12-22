import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin: {resolveDir: new URL('../app/game/spee/', import.meta.url).pathname, loader: 'ts', contents: `
    export * from './exoFauna';export {Vector3,Object3D} from 'three';`},
  bundle: true, format: 'esm', platform: 'node', write: false,
});
const f = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {Vector3} = f;
const parts = ['hunterTorso', 'grazerTorso', 'neckGeometry', 'hunterHead', 'hunterJaw', 'grazerHead', 'thighGeometry', 'shankGeometry', 'footGeometry', 'tailGeometry', 'crestGeometry'];

test('chaque partie du corps est fermée, tournée vers l’extérieur et tient dans son volume', () => {
  for (const name of parts) {
    const g = f[name](), p = g.getAttribute('position'), n = g.getAttribute('normal'), s = g.getAttribute('shade'), i = g.index;
    for (let k = 0; k < p.count; k++) {
      for (const v of [p.getX(k), p.getY(k), p.getZ(k)]) assert.ok(Number.isFinite(v) && Math.abs(v) < 1.4, name);
      assert.ok(Number.isFinite(n.getX(k) + n.getY(k) + n.getZ(k)), name);
      assert.ok(s.getX(k) >= 0 && s.getX(k) <= 1.05 && Math.abs(s.getY(k)) <= 1, name);
    }
    // Signed volume: positive when the faces look outwards.
    let volume = 0;
    const a = new Vector3(), b = new Vector3(), c = new Vector3();
    for (let k = 0; k < i.count; k += 3) {
      a.fromBufferAttribute(p, i.getX(k)); b.fromBufferAttribute(p, i.getX(k + 1)); c.fromBufferAttribute(p, i.getX(k + 2));
      volume += a.dot(b.cross(c)) / 6;
    }
    assert.ok(volume > .1, name + ' ' + volume);
    assert.ok(i.count / 3 < 1900, name + ' reste léger');
  }
});

test('le genou relie hanche et pied avec deux os égaux et plie du bon côté', () => {
  const hip = new Vector3(0, 1, 0), foot = new Vector3(.2, 0, .1), side = new Vector3(0, 0, -1);
  const k = f.knee(hip, foot, .6, side, new Vector3());
  assert.ok(Math.abs(k.distanceTo(hip) - .6) < 1e-6 && Math.abs(k.distanceTo(foot) - .6) < 1e-6);
  assert.ok(k.z < 0);
  // A foot out of reach stretches the leg, it never breaks it.
  const far = f.knee(hip, new Vector3(0, -2, 0), .6, side, new Vector3());
  assert.ok(far.distanceTo(new Vector3(0, -.5, 0)) < 1e-6);
});

test('un os couvre exactement l’écart entre ses deux articulations', () => {
  const o = new f.Object3D(), a = new Vector3(.4, 1.2, -.3), b = new Vector3(-.1, .1, .2);
  for (const yaw of [0, 1.3, -2.6]) {
    f.bone(o, a, b, .1, yaw); o.updateMatrix();
    assert.ok(new Vector3(0, 1, 0).applyMatrix4(o.matrix).distanceTo(a) < 1e-6);
    assert.ok(new Vector3(0, -1, 0).applyMatrix4(o.matrix).distanceTo(b) < 1e-6);
  }
});
