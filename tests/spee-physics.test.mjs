import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { atmosphere, drag, localSun, orbitArc, INTERFACE, BURN_TIME,
  START_JD, timeRate, verticalStep } from '../app/game/spee/physics.ts';

const near=(a,b,tolerance)=>assert(Math.abs(a-b)<=tolerance,a+' ≠ '+b);
test('ISA values, gravity, drag direction and ballistic release in SI units',()=>{
  const sea=atmosphere(0);
  near(sea.pascal,101325,.001);
  near(sea.density,1.225,.001);
  near(sea.sound,340.29,.1);
  near(sea.gravity,9.82,.01);
  near(atmosphere(11019).pascal,22632,5);
  near(atmosphere(20063).kelvin,216.65,.01);
  near(atmosphere(408000).gravity,8.67,.02);
  assert.equal(atmosphere(408000).density,0);
  for(const mode of ['ship','pod','drop']) {
    assert.equal(drag(1,8,mode),-4*drag(1,-4,mode));
  }
  const jump=verticalStep(3600,0,0,1/60,'drop');
  near(jump.v,-atmosphere(3600).gravity/60,1e-10);
  assert.equal(jump.thrust,0);
  assert.equal(timeRate(408000,true,false),1);
});

test('Local sunshine rotates and changes with latitude and season',()=>{
  assert(localSun(START_JD,0,0).y>.95);
  assert(localSun(START_JD+.5,0,0).y<-.95);
  for(const [lat,lon] of [[90,0],[-90,0],[20,179],[33,-107]]) {
    const {x,y,z}=localSun(START_JD,lat,lon);
    near(Math.hypot(x,y,z),1,1e-12);
  }
  assert(localSun(START_JD+93,75,0).y>.55);
  assert(localSun(START_JD+275,75,0).y<0);
});

test('Guided arc joins 120 km at rest and 408 km at orbital speed, including poles and the date line',()=>{
  for(const site of [{lat:43.7,lon:7.42},{lat:0,lon:179.9},{lat:90,lon:-180},{lat:-90,lon:15}]) {
    for(const outbound of [false,true]) {
      const arc=u=>orbitArc(site,408000,u,outbound);
      const start=arc(0),end=arc(1);
      near(start.point.lat,site.lat,1e-9);
      near(start.height,INTERFACE,0);
      assert.equal(start.speed,0);
      near(end.height,408000,0);
      near(end.speed+7.292115e-5*6779000*Math.cos(site.lat*Math.PI/180),7668,3);
      for(let i=1;i<100;i++) {
        const u=i/100,f=arc(u);
        assert(Math.abs(f.point.lon)<=180&&Math.abs(f.point.lat)<=90&&f.thrust<26);
        near((arc(u+.0001).height-arc(u-.0001).height)/(.0002*BURN_TIME),Math.abs(f.vertical),.001);
      }
    }
  }
});

const bundle=await build({stdin:{contents:`
 export * from './app/game/spee/simulation';
 export {createTerrain} from './app/game/spee/terrainModel';
 export {MONACO} from './app/game/spee/geo';
`,resolveDir:fileURLToPath(new URL('../',import.meta.url))},bundle:true,format:'esm',platform:'node',write:false});
const {createSpeeState,createTerrain,MONACO,act,neutral,step,trajectory,isSpeeState}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const m=createTerrain(MONACO);
const stationary=neutral();
function launch(realtime) {
  const s={...createSpeeState(),siteId:MONACO.id,realtime};
  for(let i=0;i<240;i++)step(s,{...stationary,forward:1});
  for(let i=0;i<2;i++)act(s,'interact',m);
  for(let i=0;i<500&&s.phase==='launch';i++)step(s,neutral(),m);
  assert.equal(s.phase,'descent');
  return s;
}
test('A high-speed abort brakes before returning, without jumping in position or velocity',()=>{
  const s=launch(false);
  for(let i=0;i<180;i++)step(s,stationary,m);
  const mid=trajectory(s),v=s.vertical;
  act(s,'back',m);
  assert(s.abort&&s.phase==='ascent'&&isSpeeState(s));
  assert.deepEqual(trajectory(s),mid);
  assert.equal(s.vertical,v);
  s.realtime=true; // Sample the turning point itself at 60 Hz.
  let min=Infinity;
  for(let i=0;i<54000&&s.phase==='ascent';i++) {
    step(s,stationary,m);
    min=Math.min(min,s.ship.y+m.elevation.originMSL);
  }
  near(min,INTERFACE,.001);
  assert.equal(s.phase,'orbit');
  assert.equal(s.visited,false);
});
test('Time compression preserves physical arrival time, speed envelope and landing point',t=>{
  const samples=[];
  const runs=[true,false].map(realtime=>{
    const s=launch(realtime),start=s.physical;
    let speed=0;
    for(let i=0;i<65000&&s.phase==='descent';i++) {
      step(s,stationary,m);
      const tick=Math.round((s.physical-start)*60);
      if(realtime) samples[tick]=s.vertical;
      else assert.equal(s.vertical,samples[tick], 'Same velocity at physical tick '+tick);
      speed=Math.max(speed,Math.abs(s.vertical));
    }
    assert.equal(s.phase,'flight');
    assert(isSpeeState(s));
    assert.equal(s.vertical,0);
    return {duration:s.physical-start,speed,position:s.ship};
  });
  t.diagnostic(JSON.stringify(runs));
  assert.equal(runs[0].duration,runs[1].duration);
  // A 36× display samples only one frame per 0.6 s near maximum speed.
  assert(runs[1].speed>runs[0].speed-22&&runs[1].speed<=runs[0].speed);
  assert.deepEqual(runs[0].position,runs[1].position);
});

test('pod controls add downward thrust or brake without reversing and without changing the touchdown height',()=>{
  const burn=verticalStep(3200,-80,15,1/60,'pod',false,-1);
  const coast=verticalStep(3200,-80,15,1/60,'pod');
  const brake=verticalStep(3200,-80,15,1/60,'pod',false,1);
  assert.ok(burn.v<coast.v&&coast.v<brake.v);
  assert.ok(burn.thrust<0&&brake.thrust>0);
  for(const lift of [-1,0,1]){
    let pos={y:3200,v:-80};
    for(let i=0;i<24000&&!pos.arrived;i++){
      const before=pos;
      pos=verticalStep(before.y,before.v,15,1/60,'pod',false,lift);
      assert.ok(pos.y<=before.y&&pos.v<=0&&pos.y>=15);
      if(pos.arrived)assert.ok(Math.abs(before.v)<1,'safe final approach');
    }
    assert.ok(pos.arrived);assert.equal(pos.y,15);
  }
});
