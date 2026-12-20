import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { Raycaster, Vector3 } from 'three';

const { outputFiles } = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
    export { readInstruments } from './app/game/spee/Cockpit';
    export { createSpeeState } from './app/game/spee/simulation';
    export { hangarBlocked, hangarFloor } from './app/game/spee/Hangar';
    export { createShip } from './app/game/spee/models';
  ` }, bundle: true, write: false, platform: 'node', format: 'esm',
});
const { readInstruments, createSpeeState, hangarBlocked, hangarFloor, createShip } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));

test('the console derives the local datum, heading and target without writing flight state', () => {
  const s = createSpeeState();
  assert.equal(readInstruments(s).mode,'AMARRÉ');
  Object.assign(s, { phase:'flight', yaw:-Math.PI/2, vx:3, vz:-4, thrust:18,
    vertical:-1.5, ship:{ x:25,y:71,z:4 } });
  const ground = { pad:{x:0,z:4}, height:() => 23, landing:() => 'Terrain instable' };
  const before = structuredClone(s);
  const panel = readInstruments(s,ground);
  assert.equal(panel.speed,5);
  assert.equal(panel.heading,'270°');
  assert.equal(panel.altitude,48);
  assert.equal(panel.range,25);
  assert.equal(panel.relative,0);
  assert.ok(Math.abs(panel.drift-(Math.PI/2+Math.atan2(3,4))) < 1e-10);
  assert.equal(panel.vertical,-1.5);
  assert.ok(panel.power > .45 && panel.power < .55);
  assert.equal(panel.blocked,true);
  assert.deepEqual(s,before);
  s.phase = 'landed';
  assert.equal(readInstruments(s,ground).power,0);
});

test('the physical berth path and the seated forward sight line remain clear', () => {
  for (let z=17; z>1; z-=.1) {
    assert.equal(hangarBlocked(0,z),false);
    assert.ok(Math.abs(hangarFloor(0,z)-hangarFloor(0,z-.1)) < .034);
  }
  assert.equal(hangarBlocked(1,3),true);
  assert.equal(hangarBlocked(0,0),true);
  const ship = createShip();
  ship.updateMatrixWorld(true);
  for (const x of [-.16,0,.16]) {
    const ray = new Raycaster(new Vector3(0,2.67,0), new Vector3(x,0,-1).normalize());
    const hit = ray.intersectObject(ship,true).find(h => h.object.parent.visible && !h.object.material.transparent);
    assert.equal(hit?.object.name,undefined);
  }
});
