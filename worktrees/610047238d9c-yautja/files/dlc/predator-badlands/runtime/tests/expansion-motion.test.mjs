import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const root=new URL('../../',import.meta.url);
function engine(){
  const box={window:{}};vm.createContext(box);
  for(const path of ['v0.1.0/src/badlands-data.js','v0.2.0/src/data.js','runtime/expedition-data.js',
    'v0.2.0/src/core.js','runtime/hunt-kit.js','runtime/expedition.js']){
    if(path==='v0.2.0/src/data.js')box.BADLANDS_DATA=box.window.BADLANDS_DATA;
    vm.runInContext(fs.readFileSync(new URL(path,root),'utf8'),box,{filename:path});
  }
  return{G:box.BADLANDS_V2,H:box.BADLANDS_HUNT_KIT};
}
const plain=v=>JSON.parse(JSON.stringify(v));
const play=(G,id='bl_coast')=>G.action(G.create('expedition',id),'confirm');
function run(G,s,time,input={}){for(let left=time;left>1e-8;left-=.025)G.step(s,Math.min(.025,left),input);}

test('elevated grapple reels into clearance then follows a constant-radius pendulum',()=>{
  const{G}=engine(),s=play(G);G.action(s,'grapple-swing');
  assert.equal(s.player.x,120);assert.equal(s.huntKit.energy,88);assert.equal(s.huntKit.grapple.mode,'swing');
  run(G,s,.2);assert.ok(s.player.x>120);assert.ok(s.player.z>20);
  run(G,s,.5);assert.equal(s.huntKit.grapple.phase,'swing');
  let minimum=Infinity,maximum=-Infinity,reversed=false,lastV=0;
  for(let i=0;i<200;i++){
    G.step(s,.025);const g=s.huntKit.grapple;
    assert.ok(g,'free coastal arc stays attached');
    assert.ok(Math.abs(Math.hypot(s.player.x-g.x,g.z-s.player.z-48)-g.length)<1e-7);
    minimum=Math.min(minimum,s.player.z);maximum=Math.max(maximum,s.player.z);
    if(lastV>20&&g.vx< -20)reversed=true;
    if(Math.abs(g.vx)>20)lastV=g.vx;
  }
  assert.ok(maximum-minimum>35);assert.ok(reversed,'gravity carries the rider back through the arc');
});

test('pumping changes the swing and release carries momentum into a gravity-driven landing',()=>{
  const{G}=engine(),a=play(G),b=play(G);
  for(const s of[a,b]){G.action(s,'grapple-swing');run(G,s,.65);}
  run(G,a,.35,{right:true});run(G,b,.35,{left:true});
  assert.ok(Math.abs(a.player.x-b.player.x)>12);
  const before=a.player.x,velocity=a.huntKit.grapple.vx;G.action(a,'grapple-swing');
  assert.equal(a.huntKit.grapple,null);assert.ok(a.huntKit.air);
  G.step(a,.025);assert.ok((a.player.x-before)*velocity>0,'release does not discard horizontal momentum');
  run(G,a,3);assert.equal(a.player.z,0);assert.equal(a.huntKit.air,null);
});

test('immediate and airborne swing saves preserve attachment, phase, height and future motion',()=>{
  const{G}=engine();
  for(const x of[40,60,120,240,400]){
    const s=play(G);s.player.x=x;G.action(s,'grapple-swing');
    const r=G.restore(G.serialize(s));assert.equal(r.huntKit.grapple?.mode,'swing',`ground attachment at ${x}`);
    assert.ok(Math.abs(r.player.z-s.player.z)<1e-7);
  }
  const s=play(G);G.action(s,'grapple-swing');run(G,s,.45);
  const r=G.restore(G.serialize(s));assert.deepEqual(plain(r.huntKit.grapple),plain(s.huntKit.grapple));
  assert.ok(Math.abs(r.player.z-s.player.z)<1e-7);
  run(G,s,.4,{right:true});run(G,r,.4,{right:true});
  assert.ok(Math.abs(s.player.x-r.player.x)<1e-7);assert.ok(Math.abs(s.player.z-r.player.z)<1e-7);
  G.action(s,'grapple-swing');run(G,s,.05);const released=G.restore(G.serialize(s));
  assert.deepEqual(plain(released.huntKit.air),plain(s.huntKit.air));assert.equal(released.player.z,s.player.z);
});

test('swing, release flight and material inertia freeze on pause and stay finite on invalid frames',()=>{
  const{G}=engine(),s=play(G);G.action(s,'grapple-swing');run(G,s,.7,{right:true});
  const saved=G.serialize(s);run(G,s,2,{paused:true,left:true});assert.equal(G.serialize(s),saved);
  G.step(s,Infinity,{left:true});assert.equal(G.serialize(s),saved);
  G.action(s,'grapple-swing');const flight=G.serialize(s);run(G,s,1,{paused:true});assert.equal(G.serialize(s),flight);
  G.step(s,100,{right:true});
  assert.ok([s.player.x,s.player.z,s.player.vz,...Object.values(s.huntKit.motion)].every(Number.isFinite));
});

test('swing rejects obstructed and indoor anchors and legacy traction keeps its route',()=>{
  const{G}=engine();
  const s=play(G,'bl_cave');s.player.x=1800;s.player.depth=1;s.player.facing=-1;
  const energy=s.huntKit.energy;G.action(s,'grapple-swing');assert.equal(s.huntKit.grapple,null);assert.equal(s.huntKit.energy,energy);
  for(const id of['bl_ship','bl_cockpit']){const indoor=play(G,id);G.action(indoor,'grapple-swing');assert.equal(indoor.huntKit.grapple,null);}
  const coast=play(G);G.action(coast,'grapple');run(G,coast,1);assert.equal(coast.player.x,500);assert.equal(coast.huntKit.grapple,null);
});

test('tonfa conversion is timed, blocks attacks in transition and gives shorter faster strikes',()=>{
  const{G,H}=engine(),s=play(G,'bl_serpent'),e=s.enemies[0];
  G.action(s,'sword-toggle');run(G,s,.6);s.player.x=e.x-70;s.player.depth=e.depth;
  G.action(s,'sword-style');const hp=e.hp;run(G,s,.15,{fire:true});
  assert.equal(e.hp,hp);assert.ok(H.tonfaPose(s)>.4&&H.tonfaPose(s)<.6);
  const r=G.restore(G.serialize(s));assert.equal(H.tonfaPose(r),H.tonfaPose(s));
  run(G,r,.2);assert.equal(r.huntKit.swordStyle,'tonfa');
  const foe=r.enemies[0];r.player.x=foe.x-105;r.player.depth=foe.depth;
  const before=foe.hp;assert.equal(G.attack(r),true);assert.equal(foe.hp,before,'outside tonfa reach');
  r.player.cooldown=0;r.player.x=foe.x-70;G.attack(r);
  assert.equal(foe.hp,before-G.weapon(r).damage*.75);assert.equal(r.player.cooldown,G.weapon(r).cooldown*.72);
  G.action(r,'shield-toggle');assert.equal(r.huntKit.sword,'folded');assert.equal(r.huntKit.styleTransition,null);
});

function captureTarget(G,s){
  const e=s.enemies[0];s.player.x=350;s.player.depth=e.depth;s.player.facing=1;e.x=475;e.cooldown=2;
  G.action(s,'triangle-trap');run(G,s,.85);assert.equal(s.huntKit.traps[0].phase,'holding');return e;
}
test('Snare holds a living target without movement, attacks or damage, then releases it',()=>{
  const{G}=engine(),s=play(G,'bl_serpent'),e=captureTarget(G,s),trap=s.huntKit.traps[0];
  const x=e.x,hp=e.hp,playerHP=s.player.hp;run(G,s,1);
  assert.equal(e.x,x);assert.equal(e.hp,hp);assert.equal(s.player.hp,playerHP);assert.equal(e.windup,0);
  run(G,s,1);assert.equal(trap.phase,'spent');assert.ok(e.x<x,'AI resumes after the temporary field');assert.equal(e.hp,hp);
});

test('Snare disarm/recovery preserves two devices and forbids remote or active pickup',()=>{
  const{G}=engine(),s=play(G,'bl_serpent');captureTarget(G,s);const trap=s.huntKit.traps[0];
  G.action(s,'trap-recover');assert.equal(s.huntKit.trapCells,1,'active field must be deactivated first');
  G.action(s,'trap-disarm');assert.equal(trap.phase,'disarmed');
  s.player.x=30;G.action(s,'trap-recover');assert.equal(s.huntKit.traps.length,1);
  s.player.x=trap.x;G.action(s,'trap-recover');assert.equal(s.huntKit.trapCells,2);assert.equal(s.huntKit.traps.length,0);
  G.action(s,'trap-recover');assert.equal(s.huntKit.trapCells,2);
});

test('restraint survives pause and restore; invalid saved targets cannot fabricate a captive',()=>{
  const{G}=engine(),s=play(G,'bl_serpent');captureTarget(G,s);
  const saved=G.serialize(s);run(G,s,2,{paused:true});assert.equal(G.serialize(s),saved);
  const r=G.restore(saved);assert.deepEqual(plain(r.huntKit.traps),plain(s.huntKit.traps));
  const x=r.enemies[0].x;run(G,r,.4);assert.equal(r.enemies[0].x,x);
  const bad=JSON.parse(saved);bad.huntKit.traps[0].targetId='imaginary';
  const repaired=G.restore(bad);assert.equal(repaired.huntKit.traps[0].phase,'spent');
});

test('the optional greeting changes no health, ammunition or rank and can be interrupted',()=>{
  const{G}=engine(),s=play(G,'bl_trial'),hp=s.player.hp,blades=plain(s.huntKit.blades);
  G.action(s,'greeting');assert.ok(s.huntKit.gesture);run(G,s,.6);
  const saved=G.serialize(s);run(G,s,2,{paused:true});assert.equal(G.serialize(s),saved);
  const r=G.restore(saved);assert.deepEqual(plain(r.huntKit.gesture),plain(s.huntKit.gesture));
  run(G,r,2);assert.equal(r.huntKit.gesture,null);assert.equal(r.player.hp,hp);assert.deepEqual(plain(r.huntKit.blades),blades);
  G.action(s,'greeting');run(G,s,.1,{right:true});assert.equal(s.huntKit.gesture,null);
  const combat=play(G,'bl_serpent');G.action(combat,'greeting');assert.equal(combat.huntKit.gesture,null);
});

test('dreads and cloth lag movement, settle without a perpetual idle wave and persist',()=>{
  const{G}=engine(),s=play(G);run(G,s,.5,{right:true});
  assert.ok(s.huntKit.motion.clothAngle< -.05);assert.ok(s.huntKit.motion.dreadAngle< -.03);
  const r=G.restore(G.serialize(s));assert.deepEqual(plain(r.huntKit.motion),plain(s.huntKit.motion));
  run(G,s,3);assert.ok(Math.abs(s.huntKit.motion.clothAngle)<.0001);assert.ok(Math.abs(s.huntKit.motion.dreadAngle)<.0001);
});
