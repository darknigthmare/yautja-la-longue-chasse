import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {runInThisContext} from 'node:vm';
import {build} from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const {outputFiles} = await build({
  stdin: {resolveDir: root, contents: `
    export * from './app/game/spee/yautjaHunter';
    export * from './app/game/spee/yautjaRoster';
    export * from './app/game/spee/yautjaLocks';
    export {Veil} from './app/game/spee/yautjaVeil';
    export {Vector3} from 'three';
  `}, bundle: true, format: 'iife', globalName: 'lockTest', platform: 'node', write: false,
});
const L = runInThisContext(outputFiles[0].text + '\nlockTest', {filename: 'spee-yautja-locks.js'});
const FRAME = 1 / 60, ALL = [...L.HUNTERS, ...L.RIVALS];
/** A hunter and what moves it: `move(i)` before each frame. */
function hang(id) {
  const body = L.yautja(id), locks = body.userData.live.head.locks; let clock = 1;
  return {body, locks, run(frames, move = () => {}) { for (let i = 0; i < frames; i++) { move(i); clock += FRAME; L.stir(body, clock, false); body.updateMatrixWorld(true); locks.update(); } }};
}
const spots = locks => Array.from({length: locks.count}, (_, i) => Array.from({length: locks.nodes}, (_, j) => locks.node(i, j, new L.Vector3())));
const gap = (a, b) => Math.max(...a.map((s, i) => Math.max(...s.map((p, j) => p.distanceTo(b[i][j])))));

test('each hunter of the films wears locks of its own, and only the one who has none goes without', () => {
  const looks = L.HUNTERS.map(h => JSON.stringify(h.locks));
  assert.equal(new Set(looks).size, L.HUNTERS.length);
  assert.deepEqual(L.HUNTERS.filter(h => h.locks.from === 'none').map(h => h.id), ['pilot']);
  for (const h of ALL) { const {locks} = L.yautja(h.id).userData.live.head; assert.equal(!!locks, h.locks.from !== 'none', h.id); if (locks) assert.ok(locks.count >= 6 && locks.count <= 230, `${h.id} ${locks.count}`); }
});

test('a lock never stretches, whatever the head does', () => {
  for (const id of ['jungle', 'plains', 'north', 'father']) {
    const {body, locks, run} = hang(id);
    run(150, i => { body.position.z -= .12; body.rotation.y = Math.sin(i * .16) * 1.4; body.rotation.x = .5 * Math.sin(i * .09); });
    for (const [i, s] of spots(locks).entries()) {
      const at = locks.strands[i].points, own = at[0].distanceTo(at[1]) * body.scale.y;
      for (let j = 3; j < s.length; j++) { const l = s[j].distanceTo(s[j - 1]) / own; assert.ok(l > .9 && l < 1.1, `${id} ${i}/${j} ${l}`); }
    }
  }
});

test('they lag behind a turn, then come to rest where they hung', () => {
  const {body, locks, run} = hang('jungle'); run(240); const before = spots(locks);
  const local = l => spots(l).map(s => s.map(p => l.root.worldToLocal(p)));
  const still = local(locks); run(9, () => { body.rotation.y += .16; }); const during = local(locks);
  assert.ok(gap(still, during) > .06, `lag ${gap(still, during)}`);
  // A lock may end on the other side of a shoulder; the head of hair hangs as before and no longer moves.
  run(420); const rest = local(locks), mean = rest.flatMap((s, i) => s.map((p, j) => p.distanceTo(still[i][j]))).reduce((a, b) => a + b, 0) / rest.length / locks.nodes; assert.ok(mean < .02, `rest ${mean}`);
  run(30); assert.ok(gap(rest, local(locks)) < .02, `moves ${gap(rest, local(locks))}`);
  assert.ok(gap(before, spots(locks)) > .1);
});

test('they lie on the shoulders and the back, never in the skull', () => {
  for (const id of ['jungle', 'captive', 'castle', 'falconer']) {
    const {body, locks, run} = hang(id); run(60, () => { body.rotation.y += .08; }); run(200);
    const skull = locks.root.localToWorld(new L.Vector3(0, .2, .035)), big = body.scale.y;
    for (const s of spots(locks)) for (const p of s.slice(3)) assert.ok(p.distanceTo(skull) > .125 * big, `${id} ${p.distanceTo(skull)}`);
  }
});

test('a jump across the map or a long pause hangs them again at once, and the same run gives the same locks', () => {
  const a = hang('plains'), b = hang('plains'), dance = one => { one.run(50, i => { one.body.rotation.y = i * .1; }); };
  dance(a); dance(b); assert.equal(gap(spots(a.locks), spots(b.locks)), 0);
  a.run(1, () => { a.body.position.set(400, 20, -90); });
  for (const s of spots(a.locks)) for (const p of s) assert.ok(p.distanceTo(a.body.position) < 4, `${p.toArray()}`);
});

test('the wind pushes them, and far away they follow the head in one piece', () => {
  const calm = hang('jungle'), blown = hang('jungle'); L.blow(blown.body, 0, 14); calm.run(200); blown.run(200);
  const lean = l => spots(l).reduce((t, s) => t + s.at(-1).z, 0) / l.count;
  assert.ok(lean(blown.locks) > lean(calm.locks) + .01, `${lean(blown.locks)} ${lean(calm.locks)}`);
  const one = hang('jungle'); one.locks.computeBoneTexture?.(); one.locks.far = 90; one.run(3, () => { one.body.position.x += 1; });
  assert.ok([...one.locks.boneMatrices].every(Number.isFinite));
});

test('under the veil their second skin knows its bounds: a skeleton without bones cannot be measured', () => {
  const {body} = hang('jungle'), veil = new L.Veil(body); veil.update(1, .5, 1, 'jungle'); let seen = 0;
  body.traverse(o => { if (o.isSkinnedMesh) { assert.ok(o.boundingSphere, `${o.name} of ${o.parent.name}`); if (o.parent.name.startsWith('lock')) seen++; } });
  assert.equal(seen, 2);
});

test('the thirty of the arena each have a face, a hide and gear of their own', () => {
  assert.equal(L.RIVALS.length, 30); assert.equal(new Set(L.RIVALS.map(r => JSON.stringify([r.skin, r.locks, r.suit, r.mask]))).size, 30);
  for (const r of L.RIVALS) L.yautja(r.id).traverse(o => { if (o.isMesh) for (const n of o.geometry.attributes.position.array) assert.ok(Number.isFinite(n), `${r.id} ${o.name}`); });
});
