import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { Scene } from 'three';

const { outputFiles } = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../',import.meta.url)), contents: `
    export { readInstruments } from './app/game/spee/Cockpit';
    export { createSpeeState } from './app/game/spee/simulation';
    export { Deployment } from './app/game/spee/Deployment';
    export { createShip, FlightPose, landingConfiguration, setShipFlying } from './app/game/spee/models';
  ` }, bundle:true, write:false, platform:'node', format:'esm',
});
const { readInstruments, createSpeeState, Deployment, createShip, FlightPose, landingConfiguration, setShipFlying } =
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

test('Riviera guidance tracks the current district and distinguishes terrain from the safety floor',()=>{
  const s=createSpeeState();
  Object.assign(s,{phase:'flight',ship:{x:1,y:100,z:4},siteId:'riviera',waypoint:1,auto:true,
    vertical:-4, thrust:10});
  const m={pad:{x:1,z:4},districts:[null,{name:'Nice',pad:{x:301,z:404}}],
    landing:()=>null,height:()=>9,clearance:()=>98};
  const d=readInstruments(s,m);
  assert.equal(d.range,500);
  assert.equal(d.target,'NICE');
  assert.equal(d.margin,2);
  assert.equal(d.altitude,91);
  assert.equal(d.braking,true);
  s.phase='landing';
  assert.equal(readInstruments(s,m).margin,null);
});

test('attitude follows pilot axes with damping and levels off before contact',()=>{
  const v=new FlightPose();
  v.sample(0,Math.PI/2,36,14,80);
  assert.ok(v.pitch<0&&v.roll<0&&v.drive>.9&&v.brake===0);
  v.sample(.02,Math.PI/2,0,0,63);
  assert.ok(v.brake>.9&&v.drive>0&&v.drive<.9);
  v.sample(.04,Math.PI/2,0,0,1.3);
  assert.ok(v.pitch===0&&v.roll===0);
  v.sample(7,0,0,0,60);
  assert.equal(v.drive,0);
  assert.equal(v.brake,0);
});

test('gear extends before the ramp and the doors, rotors counter-rotate',()=>{
  const ship=createShip();
  const part=n=>ship.getObjectByName(n);
  const position=h=>setShipFlying(ship,true,false,true,landingConfiguration(h),1.25);
  position(29);
  assert.equal(part('landing-gear').visible,false);
  assert.equal(part('reactor1').rotation.z,1.25);
  assert.equal(part('reactor-1').rotation.z,-1.25);
  position(16);
  assert.equal(part('landing-gear').position.y,.435);
  assert.equal(part('boarding-ramp').visible,false);
  position(2);
  assert.equal(part('landing-gear').position.y,0);
  assert.equal(part('boarding-ramp').visible,true);
  assert.equal(part('aft-hatch').children[1].position.x,0);
  position(0);
  assert.equal(part('aft-hatch').visible,false);
  assert.equal(part('boarding-ramp').position.z,4);
  assert.ok(part('boarding-ramp').rotation.x===0);
});

test('marked cable, reel and jaws share the actual suspended length and latch',()=>{
  const scene=new Scene();
  const f=new Deployment(scene);
  const part=n=>scene.getObjectByName(n);
  const frame={time:0,ship:{model:createShip(),thrust:0,cruise:1},hook:{x:0,y:-4,z:4.45},latched:0};
  f.update(frame);
  assert.equal(part('exhaust').count,6);
  assert.equal(part('winch-cable').material.uniforms.paidOut.value,5);
  assert.equal(part('winch-reel').rotation.x,5/.186);
  assert.ok(part('claw1').rotation.z>0);
  f.update({...frame,latched:1,hook:{...frame.hook,y:-1}});
  assert.equal(part('claw1').rotation.z,0);
  assert.equal(part('winch-cable').scale.y,2);
  assert.equal(part('winch-cable').material.uniforms.lock.value,1);
  f.dispose();
});

test('the approach ring conforms to the slope and fades by touchdown',()=>{
  const scene=new Scene();
  const f=new Deployment(scene);
  const ring=scene.getObjectByName('landing-projection');
  const landing={ground:{x:0,z:0,y:0},height:(x,z)=>x*.1+z*.2,size:3,active:true};
  const setHeight=clearance=>f.update({time:0,landing:{...landing,clearance}});
  setHeight(92);
  assert.equal(ring.visible,false);
  setHeight(10);
  assert.equal(ring.visible,true);
  assert.equal(ring.material.uniforms.fade.value,1);
  const p=ring.geometry.attributes.position;
  for(let i=0;i<p.count;i++) assert.ok(Math.abs(p.getY(i)-landing.height(p.getX(i)*3,p.getZ(i)*3))<1e-6);
  setHeight(0);
  assert.equal(ring.material.uniforms.fade.value,0);
  f.dispose();
});
