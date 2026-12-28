import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './biosphere';
    export {worldSite} from './worlds';
    export {exoResidentId} from './exoTrophies';
    export * from './habitatCells';
    export {starSystem,mul} from './starCatalog';
    export {starTarget,starCommand,starLanding,stepStarflight} from './starflight';
    export {newSpace,separate,validSpace} from './space';
    export {departSystem} from './navigation';
    export {stepExo,exoCommand} from './exoSurface';
    export {travel,surfaceFrame,rangeTo,makeTerrain} from './exoTerrain';
    export {createSpeeState,step} from './simulation';
    export {createSpeeStore,MAX_SPEE_BYTES} from './storage';
    export {ExoHabitat} from './ExoHabitat';
    export {localChart} from './ExoGround';
    export {PerspectiveCamera,Vector3} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {worldSite,exoResidentId,SOIL_LIMIT,HISTORY_LIMIT,HISTORY_BYTES,ANIMAL_LIMIT,REGION_LIMIT,ARCHIVE_LIMIT,stepBiosphere,disturbBiosphere,disturbCollapse,validBiosphere,biosphereAudit,
  localHabitats,biosphereForHud,starSystem,starLanding,starTarget,starCommand,stepStarflight,
  createSpeeStore,createSpeeState,step,MAX_SPEE_BYTES,newSpace,separate,departSystem,validSpace,
  stepExo,exoCommand,makeTerrain,surfaceFrame,mul,rangeTo,travel,regionKey,regionOf,regionSites,nearbyRegions,
  habitatSites,ExoHabitat,localChart,PerspectiveCamera,Vector3}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const demo='sys-c0de2a7b104f',native='system-nivalis',idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0};
const json=o=>JSON.parse(JSON.stringify(o));
const body=(system=demo)=>starSystem(system).bodies.find(n=>n.kind==='planet');
function scene(system=demo,lat=43.72,lon=7.42){
  return {interstellar:{systemId:system},exo:{lat,lon,body:body(system).id,altitude:0,onFoot:true,alert:0}};
}
function ground(){
  const log=newSpace({lat:43.72,lon:7.42});
  separate(log);
  assert.ok(departSystem(log,demo,2450000));
  const f=log.interstellar;
  stepStarflight(f,idle,f.leg.duration);
  assert.ok(starTarget(f,body().id)&&starCommand(f,'jump'));
  stepStarflight(f,idle,f.leg.duration);
  assert.equal(starLanding(f).id,body().id);
  assert.ok(exoCommand(log,'land'));
  stepExo(log,idle,13);
  assert.ok(exoCommand(log,'interact')&&exoCommand(log,'interact'));
  assert.ok(validSpace(log));
  return log;
}
test('legacy saves initialise the ecology lazily and genuine exports restore the entire food web',async()=>{
  const log=ground();
  delete log.biosphere;
  assert.ok(validSpace(log));
  stepExo(log,idle,2);
  assert.ok(exoCommand(log,'dig'));
  assert.ok(validBiosphere(log.biosphere));
  assert.equal(biosphereAudit(log).drills,1);
  assert.ok(biosphereAudit(log).stress>0);
  const state=createSpeeState();state.phase='space';state.space=log;
  const store=createSpeeStore('biosphere');
  const text=await store.exportSave(state);
  assert.ok(Buffer.byteLength(text)<MAX_SPEE_BYTES);
  const next=(await store.previewImport(text)).state.space;
  store.cancelImport();
  assert.deepEqual(next,json(log));
  for(const record of [log,next])stepExo(record,idle,4);
  assert.deepEqual(json(log),next);
  assert.ok(exoCommand(log,'interact'));
  assert.ok(exoCommand(log,'land'));
  stepExo(log,idle,18);
  assert.equal(log.exo,undefined);
  assert.equal(biosphereForHud(log),undefined);
  assert.ok(log.biosphere.regions.length&&validSpace(log));
});
test('fixed simulation ticks and JSON resume are independent of frame rate and camera',()=>{
  const a=scene(),b=scene();
  stepBiosphere(a,6.25);
  for(let i=0;i<375;i++)stepBiosphere(b,1/60);
  assert.deepEqual(a.biosphere,b.biosphere);
  const copy=json(a),old=json(a.biosphere);
  const view=new ExoHabitat(),chart=localChart(a.exo,makeTerrain(body()));
  const camera=new PerspectiveCamera(65,1.8,.1,420);
  camera.position.copy(chart.position(a.exo));camera.position.y+=8;
  const draws=[];
  for(const yaw of [0,Math.PI,0]){
    camera.rotation.y=yaw;
    view.update(a.exo,body(),chart,camera,new Vector3(),1,a.biosphere);
    draws.push(view.root.children.map(batch=>batch.count));
  }
  assert.deepEqual(draws[0],draws[2]);
  assert.ok(draws[0].some(n=>n>0));
  assert.notDeepEqual(draws[0],draws[1]);
  assert.deepEqual(old,json(a.biosphere));
  view.dispose();
  for(const log of [a,copy])stepBiosphere(log,7);
  assert.deepEqual(json(a.biosphere),json(copy.biosphere));
});
test('actual migrations, births and predation drive the population balance on native and generated worlds',()=>{
  for(const system of [native,demo]){
    const log=scene(system);
    stepBiosphere(log,.125);
    const initial=log.biosphere.regions.map(r=>r.animals.length);
    for(let i=0;i<2;i++)stepBiosphere(log,60);
    assert.ok(validBiosphere(log.biosphere));
    const a=biosphereAudit(log);
    assert.ok(a.births>0&&a.kills>0&&a.migrations>0);
    for(const [i,h] of log.biosphere.regions.entries()){
      assert.equal(h.animals.length,initial[i]+h.births-h.kills-h.losses+(h.crossings?.arrivals??0)-(h.crossings?.departures??0));
      assert.ok(h.animals.length<=ANIMAL_LIMIT);
    }
    const change=log.biosphere.regions.flatMap(h=>h.animals).some(a=>a.age<120);
    assert.ok(change);
  }
});
test('une onde souterraine fait partir les mêmes animaux à pied, avant et après sauvegarde',()=>{
  const log=scene();
  stepBiosphere(log,.125);
  const h=log.biosphere.regions.find(q=>q.animals.length>10),a=h.animals[0];
  const p={lat:a.lat,lon:a.lon},id=exoResidentId(h,a.seed);
  log.exo.underground=true;
  const total=log.biosphere.regions.reduce((n,q)=>n+q.animals.length,0);
  const evacuated=disturbCollapse(log,p);
  assert.ok(evacuated>0);
  assert.equal(a.activity,'flee');
  assert.equal(rangeTo(a,p,body().radius).distance,0);
  assert.ok(rangeTo(a,a.home,body().radius).distance>84);
  const owner=log.biosphere.regions.find(q=>q.animals.includes(a));
  assert.equal(exoResidentId(owner,a.seed),id);
  assert.equal(log.biosphere.regions.reduce((n,q)=>n+q.animals.length,0),total);
  assert.ok(validBiosphere(json(log.biosphere)));
  const bad=json(log.biosphere);
  bad.regions.find(h=>h.shock).shock.until+=1;
  assert.equal(validBiosphere(bad),false);
  const resumed=json(log);
  stepBiosphere(log,4);
  for(let i=0;i<32;i++)stepBiosphere(resumed,.125);
  assert.deepEqual(json(log.biosphere),json(resumed.biosphere));
  assert.ok(rangeTo(p,a,body().radius).distance>14);
  stepBiosphere(log,17);
  assert.ok(log.biosphere.regions.every(q=>!q.shock));
  log.exo.underground=false;
  assert.equal(biosphereAudit(log).evacuations,evacuated);
  assert.ok(validBiosphere(log.biosphere));
});
test('les jeunes suivent et reçoivent de la nourriture de leur parent après une reprise',()=>{
  const log=scene();
  stepBiosphere(log,.125);
  const h=log.biosphere.regions.find(q=>q.animals.length>10);
  const [a,b]=h.animals.filter(v=>!v.hunter);
  for(const candidate of [a,b])Object.assign(candidate,{lat:a.lat,lon:a.lon,plot:a.plot,home:{lat:a.lat,lon:a.lon},age:91,energy:1,rest:0});
  h.animals=[a,b];h.plots[a.plot].food=1;log.exo.underground=true;
  stepBiosphere(log,1);
  const child=h.animals.find(v=>v.kin);
  assert.ok(child&&child.kin.parent===a.seed&&child.kin.generation===1);
  const start=json(log),key=regionKey(h);
  const family=start.biosphere.regions.find(q=>regionKey(q)===key);
  const pup=family.animals.find(v=>v.kin),parent=family.animals.find(v=>v.seed===pup.kin.parent);
  const place=travel(parent,0,16,body().radius);
  Object.assign(pup,{lat:place.lat,lon:place.lon,energy:.54});
  const gap=()=>rangeTo(pup,parent,body().radius).distance;
  stepBiosphere(start,4);
  assert.ok(gap()<10);
  stepBiosphere(start,4);
  assert.ok(gap()<6&&pup.energy>.54);
  assert.ok(validBiosphere(start.biosphere));
  pup.kin.parent=pup.seed;
  assert.ok(!validBiosphere(start.biosphere));
  for(let i=0;i<8&&!log.biosphere.archive?.some(q=>regionKey(q)===key);i++){
    log.exo.lat=-70+i*5;stepBiosphere(log,.125);
  }
  const packed=log.biosphere.archive.find(q=>regionKey(q)===key);
  assert.ok(packed.animals.some(v=>v.length===15&&v[13]===a.seed));
  assert.ok(validBiosphere(json(log.biosphere)));
});
test('drilling reduces forage, scares residents and heals without filling the crater',()=>{
  const log=scene();
  stepBiosphere(log,.125);
  const h=log.biosphere.regions.find(r=>r.animals.length>5);
  const animal=h.animals[0],p={lat:animal.lat,lon:animal.lon};
  Object.assign(log.exo,p,{alert:6});
  const patch=h.plots[animal.plot],old=patch.food;
  log.exoDigs=[{...p,system:demo,body:body().id,depth:4}];
  const natural=makeTerrain(body()).sample(p);
  disturbBiosphere(log,p);
  assert.equal(animal.activity,'flee');
  assert.ok(patch.food<old&&patch.stress>0);
  const damaged=patch.food;
  stepBiosphere(log,3);
  assert.ok(rangeTo(p,animal,body().radius).distance>8);
  log.exo.alert=0;
  stepBiosphere(log,60);
  assert.equal(patch.stress,0);
  assert.ok(patch.food>damaged);
  assert.ok(Math.abs(natural-makeTerrain(body(),log.exoDigs,demo).sample(p)-4)<.001);
  const copy=json(log.biosphere);
  log.exo.underground=true;
  disturbBiosphere(log,p);
  assert.deepEqual(json(log.biosphere),copy);
  assert.equal(biosphereAudit(log),undefined);
});
test('Cartesian residency covers the shell at the date line and poles with no duplicates',()=>{
  const b=body(),seed=makeTerrain(b).seed;
  for(const [lat,lon] of [[90,0],[-90,90],[0,180],[0,-180],[43.72,7.42]]){
    const sample={lat,lon},centre=mul(surfaceFrame(sample).up,b.radius);
    const visible=habitatSites(centre,b.radius,seed);
    const zones=nearbyRegions(sample,b);
    assert.ok(zones.length<=REGION_LIMIT);
    const all=new Set();
    for(const index of zones){
      for(const entry of regionSites(index,b.radius,seed)){
        assert.equal(regionKey(regionOf(entry.position)),regionKey(index));
        assert.ok(!all.has(entry.seed));
        all.add(entry.seed);
      }
    }
    assert.ok(visible.every(s=>all.has(s.seed)));
  }
});
test('the history survives chart shifts, progresses at altitude and stays bounded across long voyages',()=>{
  const log=scene();
  stepBiosphere(log,1);
  const selected=log.biosphere.regions.find(h=>h.animals.length);
  Object.assign(log.exo,travel(log.exo,0,9,body().radius));
  stepBiosphere(log,.5);
  assert.ok(localHabitats(log.biosphere,log.exo,body()).includes(selected));
  const snapshot=json(log.biosphere);
  log.exo.altitude=500;
  stepBiosphere(log,30);
  assert.notDeepEqual(json(log.biosphere),snapshot);
  for(const [i,h] of log.biosphere.regions.entries()){
    const old=snapshot.regions[i];
    assert.equal(h.away.ticks-(old.away?.ticks??0),240);
    assert.equal(h.ticks+h.away.pending,old.ticks+(old.away?.pending??0)+240);
  }
  log.exo.altitude=0;
  for(let i=0;i<24;i++){
    log.exo.lat=-70+i*5;
    stepBiosphere(log,.125);
    assert.ok(validBiosphere(log.biosphere));
    assert.ok(log.biosphere.regions.length<=REGION_LIMIT);
    assert.ok((log.biosphere.archive?.length??0)<=ARCHIVE_LIMIT);
    assert.ok(JSON.stringify(log.biosphere).length<160*1024);
  }
  assert.ok(!log.biosphere.regions.includes(selected));
});
test('malformed saves reject foreign bodies, duplicated cells, illegal roles and impossible energy',()=>{
  const log=scene();
  stepBiosphere(log,.125);
  const source=log.biosphere.regions.find(r=>r.animals.length>1);
  const life={fraction:0,regions:[source]};
  assert.ok(validBiosphere(life));
  for(const edit of [{fraction:-.4},{fraction:.125},{regions:[source,source]},{regions:new Array(9).fill(source)},
    {newState:true},{regions:[null]}])assert.equal(validBiosphere({...life,...edit}),false);
  for(const edit of [{body:'missing'},{system:native},{ticks:Infinity},{x:1e11},{plots:[]},{births:-1},
    {animals:[source.animals[0],source.animals[0]]},{animals:new Array(49).fill(source.animals[0])}]){
    assert.equal(validBiosphere({...life,regions:[{...source,...edit}]}),false);
  }
  for(const edit of [{energy:Infinity},{energy:-1},{age:999},{plot:27},{hunter:false,activity:'hunt'},
    {hunter:true,activity:'graze'},{seed:2},{heading:NaN},{home:null},{lat:110},{extra:1}]){
    assert.equal(validBiosphere({...life,regions:[{...source,animals:[{...source.animals[0],...edit}]}]}),false);
  }
});
test('organic matter from a natural death feeds the next vegetation cycle',()=>{
  const log=scene();
  stepBiosphere(log,.125);
  const h=log.biosphere.regions.find(r=>r.animals.length>1);
  const animal=h.animals[0],plot=h.plots[animal.plot];
  h.animals=[animal];h.losses=0;
  plot.food=.1;plot.litter=0;animal.energy=.00001;
  stepBiosphere(log,.125);
  assert.equal(h.losses,1);
  assert.equal(h.animals.length,0);
  assert.ok(plot.litter>0);
  const control=json(log);
  const bare=control.biosphere.regions.find(r=>regionKey(r)===regionKey(h)).plots[animal.plot];
  bare.litter=0;
  const before=plot.litter;
  for(const record of [log,control])stepBiosphere(record,8);
  assert.ok(plot.litter<before&&plot.food>bare.food);
  assert.ok(validBiosphere(log.biosphere));
});
test('HUD filtering preserves every reading without cloning residents outside sensor range',()=>{
  const log=scene();
  stepBiosphere(log,4);
  const snapshot=biosphereForHud(log);
  assert.ok(snapshot);
  const animals=b=>b.regions.flatMap(h=>h.animals).length;
  assert.ok(animals(snapshot)<animals(log.biosphere));
  assert.deepEqual(biosphereAudit({...log,biosphere:snapshot}),biosphereAudit(log));
  log.exo.underground=true;
  assert.equal(biosphereForHud(log),undefined);
});

test('orbital absence advances the food web, even through reloads and differing frame rates',()=>{
  const a=scene();
  stepBiosphere(a,.125);
  const initial=a.biosphere.regions.map(h=>h.animals.length);
  disturbBiosphere(a,a.exo);
  a.exo.altitude=500;
  const b=json(a);
  for(let i=0;i<3;i++)stepBiosphere(a,60);
  for(let i=0;i<60*180;i++){
    stepBiosphere(b,1/60);
    if(i===371)b.biosphere=json(b.biosphere);
  }
  assert.equal(biosphereForHud(b),undefined);
  assert.deepEqual(json(a.biosphere),json(b.biosphere));
  assert.ok(validBiosphere(a.biosphere));
  a.exo.altitude=0;
  stepBiosphere(a,.125);
  const audit=biosphereAudit(a);
  assert.equal(audit.awaySeconds,180);
  assert.ok(audit.arrivals>0);
  assert.equal(audit.arrivals,audit.departures);
  assert.ok(audit.awayBirths>0&&audit.awayKills>0&&audit.awayMigrations>0);
  assert.equal(audit.stress,0);
  for(const [i,h] of a.biosphere.regions.entries()){
    assert.equal(h.away.pending,0);
    assert.equal(h.ticks,1442);
    assert.equal(h.animals.length,initial[i]+h.births-h.kills-h.losses+(h.crossings?.arrivals??0)-(h.crossings?.departures??0));
  }
  assert.deepEqual(biosphereAudit({...a,biosphere:biosphereForHud(a)}),audit);
});

test('a remote region keeps the same identities and soil when evicted and restored',()=>{
  const log=scene();
  stepBiosphere(log,.125);
  const origin=json(log.exo),h=log.biosphere.regions.find(r=>r.animals.length>5);
  const where=r=>r.body===h.body&&regionKey(h)===regionKey(r);
  h.drills=7;
  const seeds=h.animals.map(a=>a.seed);
  h.plots[h.animals[0].plot].stress=.8;
  for(let i=0;i<6&&!log.biosphere.archive?.some(where);i++){
    log.exo.lat=-65+10*i;
    stepBiosphere(log,.125);
  }
  assert.ok(!log.biosphere.regions.some(where));
  assert.ok(log.biosphere.archive.some(where));
  const saved=json(log);
  for(const record of [log,saved]){
    record.exo.altitude=400;
    stepBiosphere(record,16);
    record.exo=json(origin);
    stepBiosphere(record,.125);
    const restored=record.biosphere.regions.find(where);
    assert.equal(restored.drills,7);
    assert.ok(restored.away.ticks>=128);
    assert.ok(restored.plots[h.animals[0].plot].stress<.8);
    assert.ok(restored.animals.some(a=>seeds.includes(a.seed)&&a.age>16));
    assert.ok(!record.biosphere.archive.some(where));
    assert.ok(validBiosphere(record.biosphere));
  }
  assert.deepEqual(json(log),json(saved));
});

test('space, orbit and the hangar keep the same ecosystem clock without ticking twice',async()=>{
  const log=ground();
  const state=createSpeeState();state.phase='space';state.space=log;
  const local=log.biosphere.regions[0],atStart=local.ticks;
  for(let i=0;i<60;i++)step(state,idle);
  assert.equal(local.ticks,atStart+8);
  assert.ok(exoCommand(log,'interact')&&exoCommand(log,'land'));
  stepExo(log,idle,18);
  assert.equal(log.exo,undefined);
  const before=local.away.ticks;
  for(let i=0;i<60*12;i++)step(state,idle);
  assert.equal(local.away.ticks,before+96);
  const hangar=createSpeeState();
  hangar.space=newSpace({lat:0,lon:0});
  hangar.space.biosphere=json(log.biosphere);
  for(let i=0;i<60;i++)step(hangar,idle);
  assert.equal(hangar.space.biosphere.regions[0].away.ticks,before+104);
  const store=createSpeeStore('biosphere-remote');
  const text=await store.exportSave(state);
  const resumed=(await store.previewImport(text)).state;
  store.cancelImport();
  for(let i=0;i<60*9;i++){step(state,idle);step(resumed,idle);}
  assert.deepEqual(json(state.space.biosphere),json(resumed.space.biosphere));
});

test('invalid dormant data and impossible counters do not enter a save',()=>{
  const log=scene();
  for(let i=0;i<8;i++){log.exo.lat=33+i;stepBiosphere(log,.125);}
  const life=json(log.biosphere),row=life.archive.find(h=>h.animals.length>2);
  assert.ok(validBiosphere(life));
  for(const archive of [null,{},[null],[row,row],Array(ARCHIVE_LIMIT+1).fill(row),
    [{...row,animals:[null]}],[{...row,animals:[row.animals[0],row.animals[0]]}],
    [{...row,away:{...row.away,pending:64}}],[{...row,away:{...row.away,births:row.births+1}}]]){
    assert.equal(validBiosphere({...life,archive}),false);
  }
  for(const [index,bad] of [[0,NaN],[1,1e11],[2,1.2],[11,7],[12,-1],[8,0],[4,'forge']]){
    const animals=json(row.animals);
    animals[0][index]=bad;
    assert.equal(validBiosphere({...life,archive:[{...row,animals}]}),false);
  }
});

test('un même individu migre hors de sa région sans créer une seconde cible ni perdre son identité',()=>{
  const log=scene();
  stepBiosphere(log,.125);
  const known=new Map(log.biosphere.regions.flatMap(h=>h.animals.map(a=>[a.seed,{id:exoResidentId(h,a.seed),a}])));
  let migrant;
  for(let i=0;i<320&&!migrant;i++){
    stepBiosphere(log,.125);
    for(const h of log.biosphere.regions){
      const a=h.animals.find(a=>a.origin&&known.has(a.seed));
      if(a){migrant={a,h};break;}
    }
  }
  assert.ok(migrant);
  const {h,a}=migrant;
  assert.equal(known.get(a.seed).a,a);
  assert.equal(known.get(a.seed).id,exoResidentId(h,a.seed));
  assert.equal(a.activity,'migrate');
  assert.equal(log.biosphere.regions.flatMap(q=>q.animals).filter(q=>q.seed===a.seed).length,1);
  assert.notEqual(regionKey(h),regionKey(a.origin));
  assert.ok(rangeTo(a,a.home,body().radius).distance<=172);
  const audit=biosphereAudit(log);
  assert.ok(audit.arrivals>0);
  assert.equal(audit.arrivals,audit.departures);
  assert.ok(validBiosphere(json(log.biosphere)));
  for(const change of [h=>h.crossings.arrivals=0,h=>h.crossings.departures=-1,h=>h.animals.find(q=>q.origin).origin.x=1e10]){
    const life=json(log.biosphere);
    change(life.regions.find(q=>regionKey(q)===regionKey(h)));
    assert.equal(validBiosphere(life),false);
  }
  const start=json(log.exo);
  for(let i=0;i<6&&!log.biosphere.archive?.some(q=>regionKey(q)===regionKey(h));i++){
    log.exo.lat=-70+i*5;
    stepBiosphere(log,.125);
  }
  const packed=log.biosphere.archive.find(q=>regionKey(q)===regionKey(h));
  assert.ok(packed.animals.some(row=>row[0]===a.seed&&row.length===16));
  const resumed=json(log);
  assert.ok(validBiosphere(resumed.biosphere));
  resumed.exo=start;
  stepBiosphere(resumed,.125);
  const back=resumed.biosphere.regions.find(q=>regionKey(q)===regionKey(h));
  assert.ok(back.animals.some(q=>q.seed===a.seed));
  assert.equal(exoResidentId(back,a.seed),known.get(a.seed).id);
});

test('une région forée bien au-delà des 128 sols chauds survit à un export et revient une seule fois',async t=>{
  const log=scene();
  let probe;
  for(let i=0;i<248;i++){
    log.exo.lat=-70+i*.5;
    stepBiosphere(log,.125);
    disturbBiosphere(log,log.exo);
    const key=regionKey(regionOf(mul(surfaceFrame(log.exo).up,body().radius)));
    const h=log.biosphere.regions.find(q=>q.drills&&regionKey(q)===key);
    if(!probe&&h)probe={e:json(log.exo),key,drills:h.drills};
  }
  assert.ok(probe);
  const life=json(log.biosphere),match=h=>regionKey(h)===probe.key;
  assert.ok(validBiosphere(life));
  assert.ok(!life.soils.some(match));
  const row=life.history.find(match);
  assert.ok(row);
  assert.ok(life.history.length<=HISTORY_LIMIT);
  assert.ok(Buffer.byteLength(JSON.stringify(life.history))<=HISTORY_BYTES);
  for(const history of [null,[null],{},[life.soils[0]],[row,row],[{...row,patches:[]}],Array(HISTORY_LIMIT+1).fill(row)]){
    assert.equal(validBiosphere({...life,history}),false);
  }
  const state=createSpeeState();state.phase='space';state.space=ground();
  state.space.biosphere=life;
  const store=createSpeeStore('biosphere-19');
  const text=await store.exportSave(state);
  t.diagnostic('Historique '+life.history.length+' sols, export '+Buffer.byteLength(text)+' octets');
  const restored=(await store.previewImport(text)).state.space.biosphere;
  store.cancelImport();
  assert.deepEqual(restored.history,life.history);
  const resumed={...scene(),exo:probe.e,biosphere:restored};
  stepBiosphere(resumed,.125);
  assert.equal(restored.regions.find(match)?.drills,probe.drills);
  assert.ok(!restored.history.some(match));
  assert.ok(validBiosphere(restored));
});

test('la biosphère conserve le sol exploité après éviction et un export réel à capacité maximale',async t=>{
  const log=scene();
  let probe;
  for(let i=0;i<SOIL_LIMIT+12;i++){
    log.exo.lat=-70+i;
    stepBiosphere(log,.125);
    disturbBiosphere(log,log.exo);
    const h=log.biosphere.regions.find(h=>h.drills&&h.plots.some(p=>p?.stress>.3)&&h.body===log.exo.body&&
      regionKey(regionOf(mul(surfaceFrame(log.exo).up,body().radius)))===regionKey(h));
    if(i>SOIL_LIMIT-5&&!probe&&h)probe={e:json(log.exo),h:json(h),clock:log.biosphere.clock};
  }
  const life=json(log.biosphere);
  assert.equal(life.regions.length,REGION_LIMIT);
  assert.equal(life.archive.length,ARCHIVE_LIMIT);
  assert.equal(life.soils.length,SOIL_LIMIT);
  assert.ok(validBiosphere(life));
  assert.ok(probe);
  const key=regionKey(probe.h),soil=life.soils.find(q=>regionKey(q)===key);
  assert.ok(soil);
  const state=createSpeeState();state.phase='space';state.space=ground();
  state.space.biosphere=life;
  const store=createSpeeStore('biosphere-17');
  const baseline=Buffer.byteLength(await store.exportSave(state));
  // Occupy all edit slots. Eight pairs in each system, 128 off-world
  // drill marks and 112 solar pits distributed over four solid bodies.
  const keyOf={body:body().id,system:demo};
  state.space.exoDigs=Array.from({length:128},(_,i)=>({...keyOf,lat:-56,lon:i,depth:6}));
  state.space.exoGalleries=[];state.solarCuts=[];
  const site=worldSite('mars',2,45).id;
  for(let i=0;i<8;i++){
    const a={...keyOf,lat:0,lon:i,heading:0,sections:6,blocked:false,link:i*2+1};
    const end=travel(a,0,117,body().radius);
    state.space.exoGalleries.push(a,{...a,lat:end.lat,lon:end.lon,heading:Math.PI,link:i*2});
    const g={x:-240+i*16,z:100,heading:0,sections:6,blocked:false,link:i*2+1};
    state.solarCuts.push({site,gallery:g},{site,gallery:{...g,z:-17,heading:Math.PI,link:i*2}});
  }
  for(const id of ['mars','moon','europa','mercury']){
    const site=worldSite(id,2,45).id;
    for(let i=0;i<28;i++)state.solarCuts.push({site,pit:{x:50+i%7*15,z:35+Math.floor(i/7)*15,level:4}});
  }
  const text=await store.exportSave(state),bytes=Buffer.byteLength(text);
  t.diagnostic('Sauvegarde UTF-8 '+baseline+' puis '+bytes+' / '+MAX_SPEE_BYTES+' octets avec chantiers, sols '+Buffer.byteLength(JSON.stringify(life.soils)));
  assert.ok(bytes<MAX_SPEE_BYTES);
  const full=(await store.previewImport(text)).state,restored=full.space;
  store.cancelImport();
  assert.deepEqual(full.solarCuts,json(state.solarCuts));
  assert.deepEqual(restored.exoDigs,state.space.exoDigs);
  assert.deepEqual(restored.exoGalleries,state.space.exoGalleries);
  assert.deepEqual(restored.biosphere,life);
  const resumed={...scene(),exo:probe.e,biosphere:restored.biosphere};
  stepBiosphere(resumed,.125);
  const h=resumed.biosphere.regions.find(q=>regionKey(q)===key);
  assert.equal(h.drills,probe.h.drills);
  const i=probe.h.plots.findIndex(p=>p?.stress>.3);
  const previousStress=probe.h.plots[i].stress;
  const expected=Math.max(0,previousStress-(life.clock-probe.clock+1)*.125/100);
  assert.ok(h.plots[i].stress<=previousStress&&h.plots[i].scar>0);
  assert.ok(Math.abs(h.plots[i].stress-expected)<.004);
  assert.ok(!resumed.biosphere.soils.some(q=>regionKey(q)===key));
  assert.ok(validBiosphere(resumed.biosphere));
  for(const soils of [null,[null],[soil,soil],[{...soil,patches:[]}],[{...soil,patches:Array(27).fill(0x1000000)}],
    [...life.soils,soil],[{...soil,x:Number.MAX_SAFE_INTEGER}]])assert.equal(validBiosphere({...life,soils}),false);
});

test('sauvegarde en cours de traversée et reprise à pied à la seconde ouverture',async()=>{
  const log=ground();
  assert.ok(exoCommand(log,'bore'));
  stepExo(log,{...idle,forward:1},8);
  log.exo.pitch=1;
  assert.ok(exoCommand(log,'bore'),log.interstellar.warning);
  log.exo.pitch=0;
  stepExo(log,{...idle,forward:1},1.6);
  assert.ok(log.exo.underground);
  const state=createSpeeState();state.phase='space';state.space=log;
  const store=createSpeeStore('galleries-17');
  const restored=(await store.previewImport(await store.exportSave(state))).state.space;
  store.cancelImport();
  assert.deepEqual(restored,json(log));
  assert.equal(restored.exoGalleries.length,2);
  assert.equal(restored.biosphere.regions.reduce((n,h)=>n+h.drills,0),2);
  stepExo(restored,{...idle,forward:1},8);
  assert.ok(!restored.exo.underground&&validSpace(restored));
});

test('une région épuisée conserve sa raréfaction, puis récupère au rythme du jeu après éviction',()=>{
  const log=scene();
  stepBiosphere(log,.125);
  const h=log.biosphere.regions.find(q=>q.animals.length>10);
  const animal=h.animals[0],origin={lat:animal.lat,lon:animal.lon};
  Object.assign(log.exo,origin);
  disturbBiosphere(log,origin);
  const key=regionKey(h),index=h.plots.findIndex(p=>p?.scar);
  assert.ok(index>=0&&biosphereAudit(log).pioneers>0);
  h.losses+=h.animals.length;h.animals=[];
  for(let i=0;i<16&&!log.biosphere.soils?.some(q=>regionKey(q)===key);i++){
    log.exo.lat=-67+i*4;
    stepBiosphere(log,.125);
  }
  const life=json(log.biosphere),soil=life.soils.find(q=>regionKey(q)===key);
  assert.ok(validBiosphere(life));
  assert.deepEqual(soil.survey.slice(1,3),[0,0]);
  const start={fraction:0,clock:life.clock,regions:[],soils:[soil]};
  const legacy=json(start);
  delete legacy.clock;
  delete legacy.soils[0].survey;
  assert.ok(validBiosphere(legacy));
  for(const survey of [null,[],[life.clock+1,0,0],[0,48,1],[0,0,0,0],[0,0,0,7000],
    [0,0,0,soil.survey[3],soil.survey[3]]])assert.equal(validBiosphere({...start,soils:[{...soil,survey}]}),false);
  function revisit(seconds,rate){
    const q={...scene(),biosphere:json(start)};
    q.exo.altitude=500;
    for(let i=0;i<seconds;i+=rate)stepBiosphere(q,rate);
    q.exo.altitude=0;
    Object.assign(q.exo,origin);
    stepBiosphere(q,.125);
    assert.ok(validBiosphere(q.biosphere));
    return q.biosphere.regions.find(q=>regionKey(q)===key);
  }
  const early=revisit(0,1),middle=revisit(120,60),late=revisit(600,60);
  assert.equal(early.animals.length,0);
  assert.ok(early.plots[index].stress>.3);
  assert.ok(middle.plots[index].scar<early.plots[index].scar);
  assert.equal(middle.plots[index].stress,0);
  assert.equal(late.plots[index].scar,undefined);
  assert.ok(early.plots[index].cover<middle.plots[index].cover);
  assert.ok(middle.plots[index].cover<late.plots[index].cover);
  assert.ok(late.plots[index].cover>.78);
  assert.equal(validBiosphere({...start,soils:[{...soil,cover:[0,0]}]}),false);
  assert.ok(late.animals.length>early.animals.length);
  assert.ok(late.plots[index].food>early.plots[index].food);
  assert.equal(late.drills,1);
  assert.deepEqual(middle,revisit(120,.5));
  late.plots[index].scar=1.5;
  assert.equal(validBiosphere({fraction:0,regions:[late]}),false);
});
