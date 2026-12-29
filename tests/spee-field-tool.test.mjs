import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {api,scene,jd,copy} from './spee-exo-fixture.mjs';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './fieldBench';
    export * from './flayingKit';
    export {createSpeeState,isSpeeState} from './simulation';
    export {travelBook,clanMarks} from './regionalTravels';
    export {createHomeworldRegionV68} from '../systems/homeworldRegionsV68';
    export {PersonalShelf} from './personalRecords';
    export {CivicSession} from './CivicSession';
    export {byDoor,METRE} from './civicDoors';
    export {walkable,focusRoom} from './civicWalk';
    export {HOME,HOME_ID} from './exoHome';
    export {countryOf} from './exoReserve';
    export {homeLog,leaveHall} from './reserveDrop';
    export {makeTerrain} from './exoTerrain';
    export {starLanding} from './starflight';
    export {fieldToolServiceRequestV1} from '../systems/fieldToolServiceV1';
    export {launch} from './exoLeap';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-field-tool.test.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
function round(s){
  assert.ok(w.isSpeeState(s),'registre valide');
  const next=copy(s);
  assert.ok(w.isSpeeState(next),'relecture');
  return next;
}
function wall(reports=100){
  const s=w.createSpeeState(),b=w.travelBook(s),id='ash-marches',serial=reports+1;
  b.trips[id]={serial,run:w.createHomeworldRegionV68(id,'spee:'+id+':'+serial,true)};
  Object.assign(s.player,{x:6,z:17});
  assert.equal(w.clanMarks(b),reports*2);
  assert.equal(w.toolSite(s),'wall');
  return round(s);
}
function connect(s){
  const store=new w.PersonalShelf(s,false),r=new api.ExoRitesSession(store),h=new api.ExoHuntSession(store);
  h.rites=r;r.bind(()=>s.provinces.tool);
  const kit=()=>s.provinces.tool,marks=()=>w.clanMarks(s.provinces);
  const act=(a,ok=true)=>{
    const ret=w.atToolBench(s,r.register,h.hunt.save.takes,a);
    assert.equal(ret.ok,ok,JSON.stringify(a)+' · '+ret.message);
    return ret;
  };
  const desk=()=>w.toolDesk(s,r.register,h.hunt.save.takes,'',()=>{});
  const save=()=>{r.persist();h.persist();return round(s);};
  return {s,r,h,act,kit,marks,save,desk};
}
function prey(q,index=0,niche='stalker'){
  const {h,a,log}=scene(niche,{index,distance:1});
  const hunt=q.h.hunt;
  hunt.save=api.recordExoTake(hunt.save,h,a,'blade',{challenged:true,cloaked:false,unseen:false,distance:1},jd);
  assert.equal(hunt.save.takes.length,index+1);
  assert.ok(api.validExoHuntState(hunt.save));
  const select=rite=>{
    for(let i=0;i<16;++i){
      if(q.r.pick===rite&&q.r.readout(log,hunt)?.rite?.index>0)return;
      assert.ok(q.r.cycle(log,hunt));
    }
    assert.fail('introuvable · '+rite);
  };
  const step=(seconds,holding=true,events=[])=>q.r.step(log,hunt,{jd,seconds,holding,events});
  const cut=rite=>{select(rite);assert.ok(step(30)?.good,rite);};
  return {log,hunt,select,step,cut};
}
function counter(s,forge=true){
  if(s.phase==='hangar')w.leaveHall(s,w.homeLog({lat:2,lon:2},2461398.5));
  const door=w.byDoor.get(forge?'deep-forge':'market-armory'),c=new w.CivicSession();
  const e=s.space.exo,land=w.makeTerrain(w.starLanding(s.space.interstellar),undefined,w.HOME_ID);
  Object.assign(e,w.countryOf(w.HOME.body).point(door.x,door.z));e.floor=land.footing(e);e.motion=0;
  if(s.civic)delete s.civic.inside;
  assert.ok(c.enter(s));
  const room=door.room,pose=s.civic.inside;
  for(let x=10;x<room.width;x+=5)for(let y=10;y<room.depth;y+=5){
    const p={...pose,x:x*w.METRE,z:y*w.METRE};
    if(w.walkable(room,p.x,p.z)&&w.focusRoom(p)?.pointId===(forge?'forge-service':'market-service')){
      Object.assign(pose,p);
      assert.equal(w.toolSite(s).buildingId,door.id);round(s);return;
    }
  }
  assert.fail('poste absent');
}

test('mur · aucun solde gratuit, outil permanent, pas de transaction à distance',()=>{
  const poor=connect(wall(59));poor.act({op:'buy'},false);assert.equal(poor.marks(),118);
  const q=connect(wall(60)),{s,marks,act,kit}=q;
  Object.assign(s.player,{x:0,z:0});act({op:'buy'},false);assert.equal(kit(),undefined);
  Object.assign(s.player,{x:-5,z:16});act({op:'buy'});act({op:'buy'},false);
  assert.equal(kit().harvest.toolCondition,100);assert.equal(marks(),0);
  act({op:'sharpen'},false);q.save();
});

test('terrain · geste interrompu, charge, usure et réaffûtage sans dépenser les marques une seconde fois',()=>{
  const q=connect(wall()),{r,h,act,marks,kit}=q;
  const {select,step,cut,log}=prey(q);
  select('flay');assert.match(step(1).text,/120/);
  h.act('tech:flayer');assert.notEqual(h.action,'tech:flayer');
  act({op:'buy'});assert.equal(marks(),80);
  select('flay');step(.3);assert.ok(r.busy);
  const gesture=r.gesture();
  assert.match(gesture.technique,/^flay-careful-[01]$/);
  assert.equal(r.method(),false);step(.1,false);
  assert.equal(r.busy,false);step(1);step(1,true,[{type:'hurt'}]);assert.equal(r.busy,false);
  assert.equal(kit().cuts.length,0);assert.equal(kit().harvest.toolCondition,100);
  assert.ok(r.method());assert.equal(kit().method,'quick');
  assert.equal(step(1.95),null);assert.ok(step(.05).good);
  assert.equal(kit().harvest.toolCondition,95);
  assert.ok(r.method());
  cut('hide');cut('bone');
  const bag=r.load(h.hunt.save.takes);
  assert.equal(bag.volumeUnits,5);assert.ok(Math.abs(bag.massKg-3.6)<.00001);
  const feet=h.controls({forward:1,right:0},log);
  assert.equal(feet.stride,bag.movementMultiplier);
  assert.equal(kit().harvest.toolCondition,85);
  assert.equal(w.prepareCut(kit(),h.hunt.save.takes,h.hunt.save.takes[0],'hide'),'Partie déjà prélevée');
  assert.equal(q.desk().transfers.length,0);
  r.unload();assert.equal(r.load(h.hunt.save.takes).massKg,0);
  assert.equal(q.desk().transfers.length,2);
  assert.deepEqual(q.desk().transfers.map(t=>t.sample.quality),[86,96]);
  act({op:'sharpen'});assert.equal(kit().harvest.toolCondition,100);assert.equal(marks(),80);
  const restored=connect(q.save());
  assert.equal(restored.kit().harvest.toolUseIds.length,3);assert.equal(restored.desk().transfers.length,2);
});

function raw(q,count){
  q.act({op:'buy'});
  for(let n=0;n<count;++n){
    const p=prey(q,n,n%2?'alpha':'stalker');
    p.cut('flay');p.cut('bone');q.r.unload();
    const id=q.desk().transfers[0].id;
    q.act({op:'transfer',id});q.act({op:'transfer',id},false);
  }
  assert.equal(q.r.register.pieces.length,0);
  return q;
}
function mountPiece(q,index=0){
  const {id}=q.kit().harvest.specimens[index];
  for(const [stage,units] of [['raw',3],['cleaned',4],['treated',5],['dried',3]]){
    const start={op:'start',id,stage,done:-1};
    q.act(start);q.act(start,false);
    q.act({op:'pause',id,stage,done:0});q.act({op:'work',id,stage,done:0},false);
    q=connect(q.save());
    q.act({op:'resume',id,stage,done:0});
    for(let n=0;n<units;++n){
      const work={op:'work',id,stage,done:n};
      q.act(work);q.act(work,false);
    }
  }
  assert.equal(q.kit().harvest.specimens[index].stage,'mounted');
  q.act({op:'archive',id});q.act({op:'archive',id},false);
  return q;
}
test('conservation · aucun doublon de pièce, de qualité, de commande ou de paiement à la reprise',()=>{
  const q=raw(connect(wall(61)),1),{id}=q.kit().harvest.specimens[0];
  q.act({op:'start',id,stage:'raw',done:-1});
  for(let n=0;n<3;++n)q.act({op:'work',id,stage:'raw',done:n});
  q.act({op:'start',id,stage:'cleaned',done:-1},false);
  assert.equal(q.marks(),0);
  const s=q.save();
  for(const edit of [
    k=>k.harvest.toolCondition++,k=>k.harvest.jobs[0].costPaid--,
    k=>k.harvest.specimens[0].quality--,k=>k.harvest.specimens[0].massKg++,
    k=>k.cuts.push(k.cuts[0]),k=>k.cuts[0].take++,k=>k.cuts[1].method='quick',
    k=>k.harvest.reinforcedTool=true,k=>k.harvest.toolUseIds=[],k=>k.cuts[1].where='bench',
    k=>k.cuts[0]=null,k=>k.harvest.archive.push({}),
  ]){const v=copy(s);edit(v.provinces.tool);assert.equal(w.isSpeeState(v),false,edit.toString());}
});

test('renfort V146 · deux espèces, trois gestes, pause, reprise et remise au seul poste ayant reçu l’outil',()=>{
  let q=raw(connect(wall()),2);
  q=mountPiece(mountPiece(q));
  assert.equal(q.marks(),52);assert.equal(q.kit().harvest.archive.length,2);
  counter(q.s);
  const offer={op:'deposit',...q.desk().proposals[0]};
  assert.equal(offer.key,'combined-lots');
  q.act({...offer,quote:'invalide'},false);
  q.act(offer);q.act(offer,false);
  assert.match(q.r.missing,/déposé/);
  assert.equal(q.kit().harvest.archive.length,0);
  assert.equal(q.kit().harvest.fieldToolServiceV1.materials.length,2);
  q.act({op:'sharpen'},false);
  const service=(step,ok=true)=>{
    const req=w.fieldToolServiceRequestV1(q.kit().harvest.fieldToolServiceV1);
    const act={op:'service',action:'tool-service-'+step,request:req};
    q.act(act,ok);return act;
  };
  service('receive',false);q.act(service('work'));
  assert.equal(q.kit().harvest.fieldToolServiceV1.workDone,1);
  service('pause');q=connect(q.save());service('work',false);
  counter(q.s,false);service('resume',false);
  counter(q.s);service('resume');service('work');service('work');
  assert.equal(q.kit().harvest.reinforcedTool,undefined);
  service('receive');assert.equal(q.r.missing,null);assert.ok(q.kit().harvest.reinforcedTool);
  assert.equal(q.kit().harvest.toolCondition,80);
  assert.equal(q.marks(),52);
  q=connect(q.save());
  const s=q.save(),tamper=copy(s);
  tamper.provinces.tool.harvest.fieldToolServiceV1.materials[0].qualityTotal--;
  assert.equal(w.isSpeeState(tamper),false);
  const p=prey(q,2);
  if(p.hunt.save.takes[2].value>0){
    p.cut('flay');assert.equal(q.kit().harvest.toolCondition,76);
  }
  q.save();
});
