import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './shotSkin';export * from './shotFrame';export * from './duelSockets';
    export * from './starCatalog';export * from './starDuel';export * from './starDuelSession';
    export {fleetShip} from './yautjaFleet';export {FLAGSHIP_HULL_IDS} from '../systems/flagshipHulls';
    export {stepStarflight,newStarflight,starCommand,starTarget} from './starflight';
    export {newVoyage} from './voyage';export {START_JD} from './physics';
    export {Group,Mesh,PlaneGeometry,MeshBasicMaterial} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const a=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const {shotSkin,shotSocket,hullContact,snapshot,turnBow,shipLocal,shipPoint,socketPoint,V,add,sub,unit,norm,cross,dot,
  STAR_SYSTEMS,banishedIn,foeShip,canChallenge,startDuel,stepDuel,duelTuning,exposed,lead,intercept,START_JD,FLAGSHIP_HULL_IDS}=a;
const close=(p,q,e=.0001)=>assert.ok(norm(sub(p,q))<e,JSON.stringify({p,q}));
const ids=[...FLAGSHIP_HULL_IDS,...duelTuning.ships,'carrier'];
const f0={position:V(),forward:V(0,0,-1),up:V(0,1)};
const api=a;
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:true,duel:true},dt=1/60;
/** Real arrival near a real roost of the catalogue. */
function arrive(rank, skiff = true, ship) {
  for (const s of STAR_SYSTEMS) for (const foe of banishedIn(s.id)) {
    if (rank !== undefined && foe.rank !== rank || ship && foeShip(foe) !== ship) continue;
    const v = api.newVoyage({lat: 43.72, lon: 7.42, heading: 1.55, altitude: 408000, east: 28, north: 0, up: 0, pitch: .1}, START_JD, skiff);
    v.charge = 100;
    const f = api.newStarflight(v, s.id);
    api.stepStarflight(f, idle, 8);
    if (f.anchor !== foe.body) {
      f.charge = 100;
      if (!api.starTarget(f, foe.body) || !api.starCommand(f, 'jump')) continue;
      api.stepStarflight(f, idle, 12);
    }
    if (f.anchor === foe.body && canChallenge(f)) return {f, foe};
  }
  throw Error('Aucun repaire');
}
const face = (f, at) => { const n = unit(sub(at, f.position)), r = unit(cross(Math.abs(n.y) > .9 ? V(1) : V(0, 1), n)); f.forward = n; f.up = cross(n, r); };

test('un mètre du modèle vaut un mètre au contact, sur les onze coques et leurs 22 bouches',()=>{
  assert.equal(ids.length,11);
  for(const id of ids){
    const skin=shotSkin(id),[x,y,z]=shotSocket(id);
    assert.ok(skin.triangles>13000&&skin.triangles<60000,id);
    if(duelTuning.ships.includes(id)){
      const {root,muzzles}=a.fleetShip(id);
      assert.equal(root.scale.x,1);
      assert.deepEqual(muzzles[0].toArray(),[x,y,z]);
      assert.deepEqual(muzzles[1].toArray(),[-x,y,z]);
    }
    for(const side of [-1,1]){
      const p=socketPoint(f0,id,side),away=V(side*x,y,z-55);
      close(p,V(side*x,y,z));
      assert.equal(skin.sweep(p,away,.001),undefined,id+' · ligne de feu');
      const wall=skin.sweep(away,V(side*x,y,z+8),.025);
      assert.ok(wall&&Math.abs(wall.point.z-z)<2,id+' · tube');
    }
    // A shot through empty space beside the hull was previously counted
    // inside the giant hit spheres, even when well beyond a wing tip.
    const tip=skin.bounds.max.x+.51;
    assert.equal(skin.sweep(V(tip,0,-500),V(tip,0,500),.48),undefined);
    assert.ok(skin.sweep(V(0,1.58,-500),V(0,1.58,500),.48),id);
  }
  const carrier=shotSkin('carrier');
  assert.equal(carrier.bounds.max.x-carrier.bounds.min.x,600);
  assert.equal(carrier.sweep(V(0,6,-140),V(0,6,22),.48),undefined);
  close(carrier.sweep(V(0,6,-140),V(0,6,150),.48).point,V(0,6,23));
});

test('faces et bords, indexés et obliques, arrêtent une munition rapide sur le premier contact',()=>{
  const group=new a.Group(),mat=new a.MeshBasicMaterial();
  for(const z of [-2,1,-1]){
    const panel=new a.Mesh(new a.PlaneGeometry(2,2),mat);panel.position.z=z;group.add(panel);
  }
  group.position.set(1e8,40,3000);group.rotation.x=.821;
  const shape=new a.ShotSkin(group);
  assert.equal(shape.triangles,6);
  const c=shape.sweep(V(0,0,12),V(0,0,-22),.5);
  close(c.point,V(0,0,1));
  assert.ok(Math.abs(34*c.fraction-10.5)<.0001);
  close(shape.sweep(V(.3,1.3,-17),V(.3,1.3,25),.5).point,V(.3,1,-2));
  close(shape.sweep(V(1.3,1.3,-17),V(1.3,1.3,25),.5).point,V(1,1,-2));
  assert.equal(shape.sweep(V(1.4,1.4,-17),V(1.4,1.4,25),.5),undefined);
  assert.equal(shape.sweep(V(0,0,1.1),V(0,0,1.1),.2).fraction,0);
});

test('coque mobile, roulis et tir entre deux pas avec origine astronomique',()=>{
  const f=snapshot(f0);f.position=V(2e10,-1e10,8e10);
  for(let i=0;i<800;i++){
    const prev=snapshot(f);
    turnBow(f,V(.05*Math.cos(i*.02),Math.sin(i*.05),Math.sin(i*.02)),.039);
    assert.ok(dot(prev.forward,f.forward)>=Math.cos(.039)-1e-8);
    assert.ok(Math.abs(dot(f.forward,f.up))<1e-7);
  }
  const prev=snapshot(f);f.position=add(prev.position,V(46,8,2));
  const trace=(x)=>hullContact('wolf-ship',prev,f,shipPoint(prev,V(x,1.5,-17)),shipPoint(f,V(x,1.5,17)),.48);
  const h=trace(0);
  assert.ok(h&&h.fraction>.3&&h.fraction<.6);
  close(shipLocal(f,h.at),h.local);
  assert.equal(trace(8),undefined);
});

test('origine, temps de vol, portée, écran optique et voile utilisent la même assiette',()=>{
  const {f,foe}=arrive(1),s=new a.StarDuelSession(null);
  assert.ok(s.challenge(f,undefined,'kwei-ship'));
  const d=s.duel;
  face(f,d.position);
  const at=snapshot(f);
  assert.equal(s.optics,1);
  s.cycleOptics();assert.equal(s.readout(f).fight.zoom,3);
  s.cycleOptics();assert.equal(s.optics,6);
  s.cycleOptics();assert.equal(s.optics,1);
  assert.deepEqual(snapshot(f),at);
  const first=stepDuel(d,f,{fire:true},dt);
  assert.equal(first[0].type,'shot');
  const b=d.bolts[0];
  assert.equal(b.born,d.time);
  close(b.position,socketPoint(f,'kwei-ship',b.barrel));
  const sight=intercept(d,f);
  assert.ok(sight.locked);
  close(add(f.position,sight.direction,sight.seconds*duelTuning.gun.speed),add(d.position,sub(d.velocity,f.velocity),sight.seconds));
  d.revealed=0;
  assert.equal(s.readout(f).fight.sight,null);
  d.revealed=9;d.position=add(f.position,f.forward,4000);
  assert.equal(s.readout(f).fight.sight.seconds,null);
  assert.equal(intercept(d,f).locked,false);
  assert.equal(foe.name,d.foe.name);
  s.reset();assert.equal(s.optics,1);
});

test('visée en poursuite sur chaque coque de banni, depuis les quatre navettes et le vaisseau-mère',()=>{
  const fleet=[...FLAGSHIP_HULL_IDS,'carrier'];
  let victories=0;
  for(const id of duelTuning.ships){
    for(const hull of fleet){
      const {f,foe}=arrive(undefined,hull!=='carrier',id),d=startDuel(f,foe,true,undefined,hull);
      for(let i=0;i<100*60&&!d.over;i++){
        const see=exposed(d);
        if(see)face(f,add(f.position,lead(f.position,d.position,sub(d.velocity,f.velocity),duelTuning.gun.speed),1000));
        api.stepStarflight(f,idle,dt);
        stepDuel(d,f,{fire:see,sweep:!see},dt);
        if(d.over==='won')victories++;
      }
      assert.equal(d.over,'won',id+' · '+hull+' · '+d.hull);
    }
  }
  assert.equal(victories,30);
});
