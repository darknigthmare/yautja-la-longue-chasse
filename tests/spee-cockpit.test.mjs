import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { Raycaster, Vector3 } from 'three';

const { outputFiles } = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
    export { PilotSeat,mounting } from './app/game/spee/PilotSeat';
    export {FLAGSHIP_HULL_IDS,flagshipHull} from './app/game/systems/flagshipHulls';
    export { bezel,readInstruments } from './app/game/spee/Cockpit';
    export { createSpeeState } from './app/game/spee/simulation';
    export { hangarBlocked, hangarFloor } from './app/game/spee/Hangar';
    export { createShip } from './app/game/spee/models';
  ` }, bundle: true, write: false, platform: 'node', format: 'esm',
});
const { FLAGSHIP_HULL_IDS,flagshipHull,bezel,PilotSeat,mounting,readInstruments, createSpeeState, hangarBlocked, hangarFloor, createShip } = await import(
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

test('the hangar pilot crosses the folded seat and closes each hand on its own steering stick',()=>{
  const ship=createShip(),controls=new PilotSeat(ship);
  const rest=ship.getObjectByName('pilot-backrest');
  const pad=ship.getObjectByName('pilot-cushion');
  const left=ship.getObjectByName('seat-glove-1'),right=ship.getObjectByName('seat-glove1');
  for(const [x,z] of [[-.67,1.08],[0,.65],[.07,1.788]]){
    const first=mounting(0,x,z);
    assert.equal(first.x,x);
    assert.equal(first.z,z);
    for(let i=0;i<=100;i++){
      const m=mounting(i/100,x,z);
      controls.update(true,true,16/9,0,0,0,m.grab,m.rest);
      if(m.z>.08&&m.z<.64){
        assert.ok(rest.scale.y<.14);
        assert.ok(pad.scale.y<.04);
      }
      if(i===79)assert.ok(left.position.y>right.position.y);
      if(i===100){
        assert.equal(rest.scale.y,1);
        assert.equal(pad.scale.y,1);
        assert.ok(Math.abs(m.eye-2.67)<1e-8);
        assert.ok(Math.abs(m.z+.145)<1e-8);
      }
    }
  }
  controls.update(true,true,.58,.7,-.22,.11);
  for(const s of [-1,1]){
    const grip=ship.getObjectByName('seat-stick'+s);
    const hand=ship.getObjectByName('seat-glove'+s);
    const at=grip.localToWorld(new Vector3(0,.248,0));
    assert.ok(at.distanceTo(hand.getWorldPosition(at.clone()))<1e-6);
  }
  controls.update(true,false,16/9,.5,0,.4);
  assert.ok(!left.visible&&!right.visible);
});

test('each of the four hulls has distinct console fittings outside the flight display',()=>{
  const counts=new Set();
  for(const id of FLAGSHIP_HULL_IDS){
    const panel=bezel(flagshipHull(id));
    let vertices=0;
    panel.traverse(o=>{
      if(!o.isMesh)return;
      const p=o.geometry.getAttribute('position');
      vertices+=p.count;
      for(let i=0;i<p.count;i++){
        if(p.getZ(i)>.0001)assert.ok(Math.abs(p.getX(i))>=.73||Math.abs(p.getY(i))>=.1825,id);
      }
      o.geometry.dispose();o.material.dispose();
    });
    counts.add(vertices);
  }
  assert.equal(counts.size,4);
});
