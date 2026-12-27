import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {writeFile} from 'node:fs/promises';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './systemMemory';
    export {starSystem} from './starCatalog';
    export {exoCommand,stepExo,validWorks} from './exoSurface';
    export {travel} from './exoTerrain';
    export {stepBiosphere,validBiosphere} from './biosphere';
    export {departSystem} from './navigation';
    export {starTarget,starCommand,stepStarflight} from './starflight';
    export {newSpace,separate,validSpace} from './space';
    export {createSpeeState} from './simulation';
    export {createSpeeStore,MAX_SPEE_BYTES,migrateSpeeState} from './storage';
  `},bundle:true,format:'esm',platform:'node',write:false
});
const {openSystem,systemReport,validMemory,starSystem,validWorks,travel,stepBiosphere,validBiosphere,departSystem,
  starTarget,starCommand,stepStarflight,exoCommand,stepExo,newSpace,separate,validSpace,createSpeeState,
  createSpeeStore,MAX_SPEE_BYTES,migrateSpeeState,SHELF_COUNT}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const A='sys-c0de2a7b104f',B='system-nivalis',idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};
const body=id=>starSystem(id).bodies.find(n=>n.kind==='planet');
const site=id=>({system:id,body:body(id).id});
const dug=(system,i)=>({...site(system),lat:20,lon:i,depth:4});
function pair(system,base=0){
  const g={...site(system),lat:0,lon:8,heading:0,sections:6,blocked:false,link:base+1};
  const {lat,lon}=travel(g,0,117,body(system).radius);
  return [g,{...g,lat,lon,heading:Math.PI,link:base}];
}
function populate(log,id,lat=43.72){
  const scene={...log,interstellar:{systemId:id},exo:{lat,lon:7.42,body:body(id).id,altitude:0,onFoot:true,alert:0}};
  stepBiosphere(scene,.125);
  log.biosphere=scene.biosphere;
}
const activate=(log,id)=>openSystem(log,id,validWorks);
const valid=log=>validMemory(log,validWorks);

test('descent loads only the target system, leaving the transit and aborted entry untouched',()=>{
  const log=newSpace({lat:0,lon:0});separate(log);
  log.exoDigs=Array.from({length:128},(_,i)=>dug(B,i));
  populate(log,B);
  assert.ok(departSystem(log,A,2450000));
  const f=log.interstellar;stepStarflight(f,idle,f.leg.duration);
  assert.ok(starTarget(f,body(A).id)&&starCommand(f,'jump'));
  stepStarflight(f,idle,f.leg.duration);
  assert.equal(exoCommand(log,'dig'),false);
  assert.equal(log.exoDigs.length,128);assert.equal(log.systemArchive,undefined);
  assert.ok(exoCommand(log,'land'));assert.equal(log.exoDigs,undefined);
  assert.equal(log.systemArchive[0].system,B);assert.ok(validSpace(log));
  assert.equal(activate(log,B),false);
  assert.equal(systemReport(log).find(r=>r.id===B).depth,512);
});

test('legacy interleaved galleries retain reciprocal links after repartition and repeated visits',()=>{
  const state=createSpeeState(),log=state.space=newSpace({lat:0,lon:0});
  const [a,c]=pair(A),[b,d]=pair(B);
  log.exoGalleries=[{...a,link:2},{...b,link:3},c,{...d,link:1}];
  log.exoDigs=[dug(A,1),dug(B,2)];
  const saved=JSON.stringify(state);
  const loaded=migrateSpeeState(JSON.parse(saved)).space;
  for(let n=0;n<12;n++){
    const id=n%2?A:B;
    assert.ok(activate(loaded,id));assert.ok(validSpace(loaded));
    assert.deepEqual(loaded.exoGalleries,pair(id));
    assert.equal(loaded.exoDigs[0].system,id);
    assert.equal(loaded.systemArchive.length,1);
  }
  assert.equal(JSON.stringify(state),saved);
});

test('long absences advance succession and family cohorts once, without wall-clock progress',()=>{
  const log={};populate(log,A);
  const h=log.biosphere.regions.find(r=>r.animals.filter(a=>!a.hunter).length>3);
  const a=h.animals.find(a=>!a.hunter);a.kin={generation:5,parent:.210479};h.births=5;
  Object.assign(h.plots[a.plot],{scar:.9,stress:.75,cover:.01});
  assert.ok(activate(log,B));
  log.biosphere.clock+=30*86400*8;
  const copy=structuredClone(log);
  assert.ok(activate(log,A));assert.ok(activate(copy,A));
  assert.deepEqual(log,copy);
  const stats=systemReport(log)[0];
  assert.ok(stats.generation>5&&stats.births>5);
  assert.ok(log.biosphere.regions.find(r=>r.x===h.x&&r.y===h.y&&r.z===h.z).plots[a.plot].cover>.4);
  assert.ok(validBiosphere(log.biosphere));
  assert.ok(activate(log,A));assert.deepEqual(log,copy);
});

test('the last local family survives individual eviction and validates its natal identity',()=>{
  const log={};populate(log,A);
  const h=log.biosphere.regions.find(q=>q.animals.length>5);
  const a=h.animals.find(v=>!v.hunter);a.kin={generation:8,parent:.31315};h.births=8;
  for(let i=0;i<14;i++)populate(log,A,-55+i*3);
  const row=log.biosphere.soils.find(q=>q.lineages?.some(r=>r[0]===a.seed));
  assert.ok(row);assert.ok(validBiosphere(log.biosphere));
  const saved=structuredClone(log);row.lineages[0][1]=row.lineages[0][0];
  assert.equal(validBiosphere(log.biosphere),false);
  populate(saved,A);assert.ok(validBiosphere(saved.biosphere));
  const back=saved.biosphere.regions.flatMap(q=>q.animals).find(v=>v.seed===a.seed);
  assert.deepEqual(back.kin,a.kin);
});

test('foreign worlds, unsupported generators, duplicate shelves and truncated records fail closed',()=>{
  const log={exoDigs:[dug(A,1)]};
  assert.ok(activate(log,B));
  const [p]=log.systemArchive;
  for(const pages of [[p,p],[null],[{...p,system:B}],[{...p,version:2}],[{...p,generator:'future'}],
    [{...p,data:'{'}],[{...p,data:JSON.stringify({exoDigs:[{...dug(A,1),depth:9}]})}],
    [{...p,data:JSON.stringify({exoDigs:[dug(B,2)]})}],Array(SHELF_COUNT+1).fill(p)]){
    assert.equal(valid({...log,systemArchive:pages}),false);
  }
  log.systemArchive=[{...p,data:'{'}];const before=structuredClone(log);
  assert.equal(activate(log,A),false);assert.deepEqual(log,before);
});

test('portable slot above the former global ceiling retains independent drill budgets',async t=>{
  const state=createSpeeState(),log=state.space=newSpace({lat:43.72,lon:7.42});
  const ids=[A,B,...Array.from({length:8},(_,i)=>'sys-'+(0xc0de2a7b1050+i).toString(16))];
  for(const id of ids){
    assert.ok(activate(log,id));assert.equal(log.exoDigs,undefined);
    log.exoDigs=Array.from({length:128},(_,i)=>dug(id,i));
    log.exoGalleries=pair(id);
    for(let i=0;i<7;i++)populate(log,id,4+i*8);
  }
  const store=createSpeeStore(),text=await store.exportSave(state),size=Buffer.byteLength(text);
  t.diagnostic('10 systèmes · '+size+' octets · 1 280 forages · 20 accès');
  assert.ok(size>MAX_SPEE_BYTES);
  const restored=(await store.previewImport(text)).state.space;
  assert.deepEqual(systemReport(restored),systemReport(log));
  for(const id of ids){
    assert.ok(activate(restored,id));
    assert.deepEqual(restored.exoGalleries,pair(id));assert.equal(restored.exoDigs.length,128);
    assert.ok(validSpace(restored));
  }
  if(process.env.SPEE_QA_WORLDS)await writeFile(process.env.SPEE_QA_WORLDS,text);
});

test('une descente aboutit à un personnage à pied jouable après export et import', async()=>{
  const state=createSpeeState(), log=state.space=newSpace({lat:43.72,lon:7.42});
  state.phase='space';
  separate(log);
  assert.ok(departSystem(log,A,2450000));
  const f=log.interstellar;
  stepStarflight(f,idle,f.leg.duration);
  assert.ok(starTarget(f,body(A).id)&&starCommand(f,'jump'));
  stepStarflight(f,idle,f.leg.duration);
  assert.ok(exoCommand(log,'land'));
  stepExo(log,idle,13);
  assert.ok(exoCommand(log,'interact')&&exoCommand(log,'interact'));
  assert.ok(validSpace(log));
  const store=createSpeeStore(), text=await store.exportSave(state);
  const loaded=(await store.previewImport(text)).state;
  assert.ok(loaded.space.exo.onFoot);
  assert.equal(loaded.space.exo.body,body(A).id);
  if(process.env.SPEE_QA_FIELD)await writeFile(process.env.SPEE_QA_FIELD,text);
});
