import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {runInThisContext} from 'node:vm';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
    export * from './yautjaFleet'; export * from './starModels'; export {STAR_SYSTEMS} from './starCatalog';
    export {duelTuning} from './starDuel'; export {Box3, Vector3, Raycaster, DoubleSide} from 'three';
  `}, bundle: true, format: 'iife', globalName: 'fleet', platform: 'node', write: false,
});
const {fleetIds, fleetShip, fleetScale, contactShip, contactModel, tugShip, PODS, STAR_SYSTEMS, duelTuning, Box3, Vector3, Raycaster, DoubleSide} = runInThisContext(outputFiles[0].text + '\nfleet');
const box = root => { root.updateMatrixWorld(true); return new Box3().setFromObject(root, true); };
const size = root => box(root).getSize(new Vector3());
const skin = root => { const all = root.getObjectsByProperty('isMesh', true); for (const m of all) m.material.side = DoubleSide; return all; };
/** Measures of the reference sheets, in metres: length, then beam. */
const measures = {conque: [33.5, 25.1], argent: [33.6], reserve: [32], ecu: [40]};

test('eight film ships: finite, mirrored, at their known size, within a budget', t => {
  assert.equal(fleetIds.length, 8);
  for (const id of fleetIds) {
    const {root} = fleetShip(id), {x, z} = size(root), b = box(root);
    let triangles = 0;
    for (const m of root.getObjectsByProperty('isMesh', true)) {
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), id);
      triangles += (m.geometry.index ?? m.geometry.attributes.position).count / 3;
    }
    t.diagnostic(`${id} ${x.toFixed(1)} × ${z.toFixed(1)} m · ${Math.round(triangles)} triangles`);
    assert.ok(triangles < 33000, id + ' ' + triangles);
    if (id !== 'mere') assert.ok(Math.abs(b.max.x + b.min.x) < .8, id + ' : symétrie');
    const [long, beam] = measures[id] ?? [];
    if (long) assert.ok(Math.abs(z - long) < long * .05, id + ' ' + z);
    if (beam) assert.ok(Math.abs(x - beam) < beam * .05, id + ' ' + x);
  }
});

test('each hull that fights shows two mouths, one per side, with nothing in front of them', () => {
  for (const id of duelTuning.ships) {
    const {root, muzzles} = fleetShip(id), all = skin(root);
    root.updateMatrixWorld(true);
    assert.ok(muzzles.some(m => m.x > .3) && muzzles.some(m => m.x < -.3), id);
    for (const m of muzzles) {
      const ray = new Raycaster(m.clone().add(new Vector3(0, 0, -.05)), new Vector3(0, 0, -1));
      assert.equal(ray.intersectObjects(all, false).length, 0, id + ' : tir masqué');
      const near = new Raycaster(m.clone().add(new Vector3(.03, .02, -.05)), new Vector3(0, 0, 1)).intersectObjects(all, false)[0];
      assert.ok(near?.distance < 1.2, id + ' : bouche sans canon');
    }
  }
});

test('six scouts, six plans', () => {
  const down = new Vector3(0, -1, 0), plans = duelTuning.ships.map(id => {
    const {root} = fleetShip(id), all = skin(root), {min, max} = box(root), plan = [];
    for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++)
      plan.push(new Raycaster(new Vector3(max.x * (j + .5) / 14, 60, min.z + (max.z - min.z) * (i + .5) / 26), down).intersectObjects(all, false).length > 0);
    return plan;
  });
  for (const [i, a] of plans.entries()) for (let j = 0; j < i; j++)
    assert.ok(a.filter((v, k) => v !== plans[j][k]).length / a.length > .06, duelTuning.ships[i] + ' / ' + duelTuning.ships[j]);
});

test('every registered echo is a film ship at its own scale; only the quay tug is not', () => {
  const seen = new Set();
  for (const s of STAR_SYSTEMS) for (const p of s.pilots) { const id = contactShip(p); assert.equal(id === null, p.role === 'tug'); if (id) seen.add(id); }
  for (const id of ['mere', 'harponneur']) assert.ok(seen.has(id), id);
  const make = role => contactModel({id: 'x', label: '', role, state: 'patrol', position: {x: 0, y: 0, z: 0}, velocity: {x: 0, y: 0, z: 0}});
  const mother = make('carrier'), scout = make('patrol');
  assert.equal(mother.pods.length, PODS); assert.equal(scout.pods, undefined);
  assert.ok(size(mother.root).z > 300 && size(mother.root).z < 380 && fleetScale('conque') === 1);
  for (const {root, lamp} of [mother, scout, make('tug')]) assert.ok(root.children.includes(lamp) && lamp.position.y > 0);
});

test('the quay tug has a real hull of its own, no larger than its echo', () => {
  const root = tugShip(), {x, z} = size(root), b = box(root);
  let triangles = 0;
  for (const m of root.getObjectsByProperty('isMesh', true)) { assert.ok(m.geometry.attributes.position.array.every(Number.isFinite)); triangles += (m.geometry.index ?? m.geometry.attributes.position).count / 3; }
  assert.ok(triangles > 12000 && triangles < 33000, String(triangles));
  assert.ok(Math.abs(b.max.x + b.min.x) < .2 && Math.hypot(x, z) / 2 < 19);
});
