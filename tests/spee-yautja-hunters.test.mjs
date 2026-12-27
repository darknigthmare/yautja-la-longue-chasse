import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runInThisContext} from 'node:vm';
import {build} from 'esbuild';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const {outputFiles} = await build({
  stdin: {resolveDir: root, contents: `
    export * from './app/game/spee/yautjaHunter';
    export * from './app/game/spee/exoHunter';
    export {animateHunter} from './app/game/spee/models';
    export {Group, Vector3} from 'three';
  `}, bundle: true, format: 'iife', globalName: 'kinTest', platform: 'node', write: false,
});
const K = runInThisContext(outputFiles[0].text + '\nkinTest', {filename: 'spee-yautja-hunters.js'});

const JOINTS = ['planet-neck', 'planet-visor', 'shoulder-1', 'shoulder1', 'elbow-1', 'elbow1'];
// Budgets of a body with its gear, without weapons.
// The fine body is only drawn within nine metres; the lighter ones carry the crowds.
const MOST_TRIANGLES = 280_000, MOST_FAR = [120_000, 70_000], MOST_CALLS = 40, FEWEST_TRIANGLES = 60_000;
function weigh(group) {
  let triangles = 0, calls = 0;
  const go = (o, seen) => {
    seen = seen && o.visible;
    if (o.isMesh && seen) { calls++; triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }
    for (const child of o.children) go(child, seen);
  };
  go(group, true);
  return {triangles, calls};
}
const finite = group => group.traverse(o => { if (o.isMesh) for (const n of o.geometry.attributes.position.array) assert.ok(Number.isFinite(n), o.name); });

test('thirty-seven hunters of the films and games, each its own, named in our words', () => {
  assert.equal(K.HUNTERS.length, 37);
  assert.equal(new Set(K.HUNTERS.map(h => h.id)).size, 37);
  assert.equal(new Set(K.HUNTERS.map(h => h.name)).size, 37);
  for (const h of K.HUNTERS) {
    assert.ok(h.height > 1.8 && h.height < 3.6, h.id);
    assert.ok(h.text.length > 30 && h.source.length > 10, h.id);
    assert.doesNotMatch(h.name + h.text + h.source, /predator|yautja|alien|xeno|dutch|weyland/i, h.id);
  }
});

test('every body stands on the joints the views move, within its budget', () => {
  for (const look of [...K.HUNTERS, ...K.KIN]) {
    const g = K.yautja(look.id), {triangles, calls} = weigh(g);
    for (const name of JOINTS) assert.ok(g.getObjectByName(name), look.id + ' ' + name);
    assert.ok(triangles > FEWEST_TRIANGLES && triangles < MOST_TRIANGLES, look.id + ' ' + triangles);
    assert.ok(calls <= MOST_CALLS, look.id + ' ' + calls);
    finite(g);
    const live = g.userData.live;
    K.BODY_DETAIL.forEach(({from}, i) => { K.focus(live, from + 1); const far = weigh(g).triangles; assert.ok(far < MOST_FAR[i] && far > 8_000, `${look.id} ${from} m ${far}`); });
    K.focus(live, 2); assert.equal(weigh(g).triangles, triangles, look.id);
  }
});

test('the five of the camps have their own faces, not those of the list', () => {
  assert.equal(K.KIN.length, 5);
  for (const k of K.KIN) {
    assert.ok(!K.HUNTERS.some(h => h.id === k.id));
    assert.ok(!K.HUNTERS.some(h => JSON.stringify(h.skin) === JSON.stringify(k.skin)), k.id);
  }
});

test('an unknown name falls back on the first hunter', () => {
  assert.equal(K.hunterLook('nobody').id, K.FIRST_HUNTER);
  assert.equal(K.hunterLook().id, K.FIRST_HUNTER);
});

test('the mask leaves the face for the hip and comes back', () => {
  const masked = K.HUNTERS.filter(h => h.mask);
  assert.ok(masked.length > 15);
  const g = K.yautja(masked[0].id), on = K.maskAt(g, new K.Vector3()).clone();
  assert.ok(K.masks(g));
  K.unmask(g, 1);
  const hip = K.maskAt(g, new K.Vector3()).clone();
  assert.ok(on.y - hip.y > .5, 'hangs at the belt');
  K.unmask(g, 0);
  assert.ok(K.maskAt(g, new K.Vector3()).distanceTo(on) < 1e-9);
});

test('changing hunter keeps what is carried and the joints themselves', () => {
  const [a, b] = [K.HUNTERS[0], K.HUNTERS.find(h => h.height !== K.HUNTERS[0].height)], g = K.yautja(a.id);
  const wrist = g.getObjectByName('elbow1'), carried = new K.Group();
  wrist.add(carried);
  const before = new Set(); g.traverse(o => { if (o.isMesh) before.add(o); });
  assert.equal(K.become(g, b.id), true);
  assert.equal(g.getObjectByName('elbow1'), wrist);
  assert.equal(carried.parent, wrist);
  assert.equal(g.userData.look, b.id);
  assert.ok(Math.abs(g.scale.x - b.height / 2.2) < 1e-9);
  g.traverse(o => { if (o.isMesh) assert.ok(!before.has(o), 'the former body is gone'); });
  assert.equal(K.become(g, b.id), false);
});

test('one hand shows at a time: open, or closed on what it holds', () => {
  const g = K.yautja();
  for (const side of [-1, 1]) for (const closed of [true, false]) {
    K.hold(g, side, closed);
    const hands = g.getObjectByName('elbow' + side).children.filter(c => c.name.startsWith('hand-') && c.visible);
    assert.deepEqual(hands.map(h => h.name === 'hand-grip'), [closed]);
  }
});

test('walking, standing and roaring never break the body', () => {
  const g = K.yautja();
  K.roar(g);
  for (let t = 0; t < 3; t += .1) { K.animateHunter(g, t, t > 1.5, false); g.traverse(o => assert.ok(Number.isFinite(o.quaternion.x + o.position.y), o.name)); }
});

const store = raw => { const kept = new Map(raw === undefined ? [] : [[K.HUNTER_KEY, raw]]); return {kept, getItem: k => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v)}; };
test('the choice is remembered, and an unreadable one is kept untouched', () => {
  const s = store(), one = new K.HunterSession(s), other = K.HUNTERS[6].id;
  assert.equal(one.id, K.FIRST_HUNTER);
  assert.equal(one.choose('nobody'), false);
  assert.equal(one.choose(K.KIN[0].id), false, 'the people of the camps are not worn');
  assert.equal(one.choose(other), true);
  assert.equal(new K.HunterSession(s).id, other);
  for (const raw of ['{', '{"version":2,"hunter":"jungle"}', '{"version":1,"hunter":"nobody"}', '{"version":1,"hunter":"' + other + '","more":1}']) {
    const old = store(raw), session = new K.HunterSession(old);
    assert.equal(session.id, K.FIRST_HUNTER); assert.ok(session.warning);
    assert.equal(session.choose(other), true); assert.equal(session.id, other);
    assert.equal(old.kept.get(K.HUNTER_KEY), raw);
  }
  const full = new K.HunterSession({getItem: () => null, setItem() { throw new Error('full'); }});
  assert.equal(full.choose(other), true); assert.ok(full.warning);
});

test('the portrait sheet has one cell for every hunter', async () => {
  const file = root + 'public/game/spee/hunters/roster.webp';
  assert.ok(existsSync(file));
  const {width, height} = await sharp(file).metadata();
  assert.equal(width / 6, height / Math.ceil(K.HUNTERS.length / 6));
});
