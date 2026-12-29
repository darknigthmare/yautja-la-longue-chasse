import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export {starSystem} from './starCatalog';
    export {newSpace,separate} from './space';
    export {stepStarflight,starCommand,starTarget} from './starflight';
    export {departSystem} from './navigation';
    export {isSpeeState,createSpeeState,neutral,pilotSpace} from './simulation';
    export {exoCommand,stepExo} from './exoSurface';
    export {wrap,rangeTo,travel} from './exoTerrain';
    export {activeMount,adopt,newMountRegister,STEED,amend} from './exoMounts';
    export * from './mountedRace';
    export {ExoMountSession} from './exoMountSession';
    export {createExoHunt} from './exoHunt';
    export {createSpeeStore} from './storage';
    export {RaceView} from './RaceView';
    export {localChart} from './ExoGround';
    export {makeTerrain} from './exoTerrain';
    export {exoHuntBody} from './exoBestiary';
    export {SteedModel} from './ExoSteedModel';
    export {Vector3} from 'three';
    export {LandingCamera} from './LandingCamera';
    export {createShip} from './models';
    export {flagshipHull,FLAGSHIP_HULL_IDS} from '../systems/flagshipHulls';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-mounted-race.test.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {starSystem,newSpace,separate,stepStarflight,starCommand,starTarget,departSystem,isSpeeState,
  createSpeeState,neutral,pilotSpace,exoCommand,stepExo,rangeTo,travel,wrap,adopt,newMountRegister,STEED,amend,
  shuttles,startRace,fromWorld,toWorld,raceStep,beacons,metres,previewRace,ExoMountSession,createExoHunt}=w;

function openPlanet(){
  const state=createSpeeState(),site={lat:43.72,lon:7.42};
  const system='sys-c0de2a7b104f',body=starSystem(system).bodies.find(n=>n.kind==='planet'),w={system,body:body.id};
  if(!pilotSpace(state,'carrier',site))throw Error('sortie');
  const log=newSpace(site);log.free=true;separate(log);
  if(!departSystem(log,system,2451000.5))throw Error('jump');
  const f=log.interstellar;
  stepStarflight(f,neutral(),f.leg.duration);starTarget(f,w.body);starCommand(f,'jump');
  stepStarflight(f,neutral(),f.leg.duration);exoCommand(log,'land');stepExo(log,neutral(),13);
  exoCommand(log,'interact');exoCommand(log,'interact');
  state.space=log;state.third=true;
  const e=log.exo;
  const pose={...w,lat:e.lat,lon:e.lon,heading:e.heading};
  state.stable=amend(adopt(newMountRegister(),{id:'coursier1',kind:STEED,seed:.76,from:w,at:pose},2451000.5),'coursier1',{bond:86});
  return {s:state,log,e,r:body.radius};
}
function drive(s,ms,r){
 const g=s.racing.run,e=s.space.exo,target=beacons[g.times.length],k=toWorld(g.start,target,r);
 const d=rangeTo(e,k,r),v=ms.racingSeat.pace;
 const stop=g.times.length===3&&d.distance<v*v/26+3.7;
 const off=wrap(d.bearing-ms.racingSeat.heading);const input={...neutral(),yaw:Math.max(-2.2,Math.min(2.2,wrap(d.bearing-e.heading)*5)),forward:Number(!stop),sprint:!stop&&Math.abs(off)<.85&&(g.times.length!==2||g.offset.x>750||g.offset.x<334||g.offset.y<165&&g.offset.x<635)};
 return input;
}
const calm={events:[],holding:false,veiled:false,airborne:false};

function prepare(practice=false){
  const u=openPlanet(),{s,log}=u,ms=new ExoMountSession(null);
  ms.bind(s);ms.step(log,2451000.5,1/60,calm);
  assert.ok(ms.take(log,createExoHunt())?.good);
  const event=startRace(s,ms.racingSeat,true,practice);
  assert.ok(event.ok,event.text);
  assert.ok(isSpeeState(s));
  return {...u,ms};
}
function tick(u,c=neutral()){
  const {s,ms,log}=u;
  const move=ms.controls(c,c,log,false);
  stepExo(log,move,1/60);
  const r=raceStep(s,ms.racingSeat,c.sprint,false);
  ms.step(log,2451000.5,1/60,calm);
  if(r)assert.ok(isSpeeState(s),r.text);
  return r;
}
function until(u,n){
  for(let i=0;i<3500&&u.s.racing.run&&u.s.racing.run.times.length<n;i++)tick(u,drive(u.s,u.ms,u.r));
  const g=u.s.racing.run;
  if(n<=3)assert.equal(g?.times.length,n);
  else assert.equal(g,null);
}
test('tournoi · le couloir terrestre local est métrique, y compris au-delà du pôle et du méridien',()=>{
  const {s,r}=prepare();
  for(const side of [-1,1])for(const lat of [0,78,-89.99999,89.99999]){
    const o={...s.racing.run.start,lat,lon:179.99999,heading:lat<0?Math.PI:0,side};
    const points=beacons.map(p=>toWorld(o,p,r));
    let total=0;
    for(const [i,p] of points.entries()){
      const q=fromWorld(o,p,r),d=rangeTo(p,points.at(i-1),r);
      assert.ok(Math.hypot(q.x-beacons[i].x,q.y-beacons[i].y)*metres<.0001);
      total+=d.distance;
    }
    assert.ok(Math.abs(total-w.raceLength)<.0001);
  }
  assert.ok(Math.abs(w.raceLength-340.187)<.001);
});
test('les rênes pilotent un tour complet, chronométré à 60 Hz. Une seule barde et aucun chrono volé',()=>{
  const u=prepare(),{s,ms,log,e,r}=u;
  const from={lat:e.lat,lon:e.lon},before=w.activeMount(s.stable);
  assert.equal(previewRace(s).count,3);
  assert.equal(w.refusal(s,ms.racingSeat,true,true),'Épreuve déjà ouverte');
  for(let i=0;i<180;i++)tick(u,{...neutral(),forward:1,sprint:true});
  assert.equal(rangeTo(from,e,r).distance,0);
  assert.equal(s.racing.run.ticks,0);
  until(u,1);
  assert.equal(previewRace(s).needed,48);
  until(u,4);
  const b=s.racing,entry=b.recent[0];
  assert.ok(entry.first);assert.equal(entry.cause,'finish');
  assert.equal(entry.impacts,0);
  assert.equal(entry.times.length,3);assert.ok(entry.ticks>1200&&entry.ticks<1700);
  assert.ok(w.activeMount(s.stable).bond>=before.bond+5);
  assert.ok(entry.meters>300&&entry.meters<355);
  assert.ok(Math.abs(entry.meters-w.activeMount(s.stable).ridden)<.2);
  assert.equal(b.winners.length,1);assert.equal(b.finished,1);
  assert.ok(w.champion(s,before.id));assert.equal(ms.riding,true);
  ms.persist();assert.ok(isSpeeState(s));
  assert.equal(log.exo.phase,'foot');
});
test('reprise dans la deuxième ligne droite après export et réimport, avec même siège et mêmes convois',async()=>{
  const a=prepare(),{s,ms,r}=a;
  until(a,1);
  for(let i=0;i<45;i++)tick(a,drive(s,ms,r));
  ms.persist();
  const slot=w.createSpeeStore('rally-21');
  const next=(await slot.previewImport(await slot.exportSave(s))).state;
  const b={s:next,ms:new ExoMountSession(null),log:next.space,e:next.space.exo,r};
  b.ms.bind(next);assert.ok(b.ms.riding);
  assert.deepEqual(shuttles(next.racing.run),shuttles(s.racing.run));
  assert.deepEqual(next.racing.run.seat,s.racing.run.seat);
  until(a,4);until(b,4);
  assert.deepEqual(next.racing,s.racing);assert.equal(next.racing.recent[0].cause,'finish');
  assert.equal(w.activeMount(next.stable).bond,w.activeMount(s.stable).bond);
  assert.ok(isSpeeState(next));
});
test('exercice, retrait et seuils individuels, un chasseur sous sanction ne peut courir pour le prix',()=>{
  const u=prepare(true),{s,ms}=u;
  assert.equal(previewRace(s).time,150);
  until(u,4);
  assert.equal(s.racing.finished,1);
  assert.equal(s.racing.winners.length,0);
  assert.equal(s.racing.recent[0].first,false);
  const seat={...ms.racingSeat,pace:0,breath:100};
  assert.match(w.refusal(s,seat,false,false),/Elite/);
  assert.match(w.refusal(s,{...seat,breath:4},true,false),/repos/);
  assert.match(w.refusal(s,{...seat,pace:3},true,false),/Arrêtez/);
  s.stable=amend(s.stable,s.stable.active,{bond:79});
  assert.match(w.refusal(s,seat,true,false),/80/);
  assert.equal(w.refusal(s,seat,false,true),'');
  const v=prepare(false);
  w.endRace(v.s,'withdraw');
  assert.equal(v.s.racing.winners.length,0);
  assert.equal(v.s.racing.recent[0].cause,'withdraw');
  assert.ok(isSpeeState(v.s));
});

test('un passage lent à la deuxième balise est ignoré et le sas ne valide pas une charge en marche',()=>{
  const u=prepare();
  until(u,1);
  while(u.s.racing.run.ticks<1010){
    const c=drive(u.s,u.ms,u.r);
    tick(u,{...c,sprint:false});
    if(previewRace(u.s)?.gap<8)break;
  }
  assert.ok(previewRace(u.s).gap<8);assert.equal(u.s.racing.run.times.length,1);
  assert.equal(w.endRace(u.s,'finish').ok,false);
  assert.equal(u.s.racing.recent[0].cause,'interrupted');
  assert.equal(u.s.racing.winners.length,0);
});
test('les montants, la barrière et les convois imposent une marge. Les impacts sont espacés',()=>{
  const u=prepare(false),{s,e,r,ms}=u;
  const g=s.racing.run;
  function contact(q){
    const p=toWorld(g.start,q,r);e.lat=p.lat;e.lon=p.lon;
    return raceStep(s,ms.racingSeat,false);
  }
  g.countdown=0;
  for(const [i,p] of [w.postAt(0,1),shuttles(g)[0]].entries()){
    g.offset={x:p.x+(i?37:9),y:p.y};
    const edge={x:g.offset.x-2,y:p.y};
    g.cool=0;
    const event=contact(edge);
    assert.ok(event&&!event.ok);
    assert.equal(g.impacts,i+1);
    if(!i){
      assert.ok(g.cool>0);
      assert.equal(contact(edge),undefined);assert.equal(g.impacts,1);
      const measured=fromWorld(g.start,e,r);
      assert.ok(Math.abs(g.offset.x-measured.x)<.001);
    }
  }
  assert.equal(s.racing.run,null);assert.equal(s.racing.recent[0].cause,'impacts');
  assert.equal(s.racing.finished,0);assert.ok(isSpeeState(s));
  const other=prepare(true),race=other.s.racing.run;
  race.countdown=0;race.ticks=w.maxTicks(race);
  assert.equal(tick(other).ok,false);
  assert.equal(other.s.racing.recent[0].cause,'elapsed');
});
test('pas de lien en poussant un obstacle, distance de selle mesurée en surface, virage polaire transporté',()=>{
  const {s,ms,e,log,r}=prepare();
  w.endRace(s,'withdraw');
  const before=w.activeMount(s.stable);
  ms.racingSeat.pace=17;e.motion=0;
  ms.step(log,2451000.5,1/60,calm);
  const a=w.activeMount(s.stable);
  assert.equal(a.ridden,before.ridden);assert.equal(a.bond,before.bond);
  const c=ms.racingSeat;
  c.at={lat:89.99999997,lon:24};c.pace=8;c.heading=0;
  const target=travel(c.at,0,.108,r+e.floor);
  e.lat=target.lat;e.lon=target.lon;e.motion=6.48;ms.step(log,2451000.5,1/60,calm);
  assert.ok(Math.abs(ms.racingSeat.heading)>3);
  assert.ok(Math.abs(w.activeMount(s.stable).ridden-before.ridden-.108)<.00001);
});
test('les sauvegardes rejettent les temps, les concours et les positions incompatibles',()=>{
  const u=prepare();until(u,1);
  for(const change of [
    b=>b.run.id='autre',b=>b.run.ticks=1,b=>b.run.times[0]=10,
    b=>b.run.offset.x='820',b=>b.run.offset.y+=1,b=>b.run.traffic[1]=-1,
    b=>b.run.seat.at.lat+=.00003,b=>b.run.impacts=2,b=>b.run.start.side=4,
    b=>b.started=2,b=>b.finished=1,b=>b.run.seat.pace=24,b=>b.run.meters=10,
    b=>b.run.start.body='absent',b=>b.run.traffic=[0],b=>b.run.other=false,
  ]){
    const s=structuredClone(u.s);change(s.racing);assert.equal(isSpeeState(s),false,String(change));
  }
  until(u,4);
  for(const change of [
    b=>b.recent[0].times=[],b=>b.recent[0].ticks=601,b=>b.recent[0].meters=11,
    b=>b.finished=0,b=>b.winners=[],b=>b.winners[0].impacts=2,b=>b.winners[0].ticks=2700,
  ]){
    const s=structuredClone(u.s);change(s.racing);assert.equal(isSpeeState(s),false,String(change));
  }
});
test('piste mesurée dans un repère flottant, géométrie réutilisée et libérée. Tissu des vainqueurs sur la croupe',()=>{
  const {s,r}=prepare(),g=s.racing.run;
  const terrain=w.makeTerrain(w.exoHuntBody(g.start),undefined,g.start.system);
  const v=new w.RaceView(),frame=w.localChart(g.start,terrain);
  v.update(g,frame,0);v.root.updateMatrixWorld(true);
  assert.equal(v.root.children.length,9);
  const gate=v.root.getObjectByName('Balise 1'),at=v.root.getObjectByName('Porteur du convoi');
  assert.ok(gate.count>65);assert.ok(at);
  const p=toWorld(g.start,shuttles(g)[0],r);
  const check=c=>{
    const point=at.getWorldPosition(new w.Vector3()),real=c.position(p);
    assert.ok(Math.hypot(point.x-real.x,point.z-real.z)<.001);
    assert.ok(Math.abs(point.y-real.y-.5)<.01);
  };
  check(frame);
  const next=w.localChart(travel(g.start,2.1,140,r),terrain);
  v.update(g,next,0);v.root.updateMatrixWorld(true);
  assert.equal(v.root.getObjectByName('Balise 1'),gate);check(next);
  let disposed=0;
  gate.geometry.addEventListener('dispose',()=>disposed++);
  v.update(null,next,0);v.dispose();
  assert.equal(disposed,1);assert.equal(v.root.visible,false);assert.equal(v.root.children.length,0);
  const pony=new w.SteedModel();
  pony.champion(true);
  const b=pony.root.getObjectByName('Barde du tournoi');
  assert.ok(b.visible);assert.equal(b.children.length,2);
  pony.champion(false);assert.equal(b.visible,false);
  pony.champion(true);assert.equal(pony.root.getObjectByName(b.name),b);
  pony.dispose();
});
test('la caméra externe de surface bute sur les triangles des cinq navettes, dans plusieurs orientations',()=>{
  const V=w.Vector3,pivot=new V(0,1.88,0),up=new V(0,1,0);
  for(const id of [...w.FLAGSHIP_HULL_IDS,'legacy']){
    const ship=w.createShip(false,w.flagshipHull(id)??undefined),lens=new w.LandingCamera();
    const modelPosition=new V(10,-2,30);
    let stopped=0;
    for(const angle of [0,.9,-1.7,Math.PI]){
      const target=new V(0,0,-13).applyAxisAngle(up,-angle).add(modelPosition);
      const offset=new V(0,2.4,22).applyAxisAngle(up,-angle);
      lens.clip(offset,target,modelPosition,angle,ship,1/60,true);
      if(offset.length()<20)stopped++;
      const a=target.clone().sub(modelPosition).add(pivot).applyAxisAngle(up,angle);
      const b=target.clone().sub(modelPosition).add(offset).applyAxisAngle(up,angle);
      assert.equal(lens.skin.sweep(a,b,.2),undefined,id);
      const outward=new V(0,2.4,-5).applyAxisAngle(up,-angle),original=outward.clone();
      lens.clip(outward,target,modelPosition,angle,ship,1/60,true);
      assert.ok(outward.distanceTo(original)<1e-10);
    }
    assert.equal(stopped,4,id);lens.dispose();
  }
});

test('un même vainqueur améliore son temps sans gagner deux fois et les vieux chronos cèdent leur place',()=>{
  const u=prepare();until(u,4);
  const a=u.s.racing;
  const v=prepare(),b=v.s.racing;
  Object.assign(b,{started:2,finished:1,recent:structuredClone(a.recent),winners:structuredClone(a.winners)});
  b.recent[0].ticks=b.winners[0].ticks=1467;
  assert.ok(isSpeeState(v.s));
  until(v,4);
  assert.equal(b.winners.length,1);assert.equal(b.recent[0].first,false);
  assert.ok(b.winners[0].ticks<1467);assert.equal(b.winners[0].ticks,b.recent[0].ticks);
  for(let i=0;i<22;i++){
    const t=prepare(true);
    b.run=t.s.racing.run;b.started++;
    w.endRace(v.s,'withdraw');
  }
  assert.equal(b.recent.length,16);assert.equal(b.winners.length,1);
  assert.equal(b.started,24);assert.equal(b.finished,2);assert.ok(isSpeeState(v.s));
});
