import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './biosphere';
    export * from './habitatCells';
    export {starSystem,mul} from './starCatalog';
    export {starTarget,starCommand,starLanding,stepStarflight} from './starflight';
    export {newSpace,separate,validSpace} from './space';
    export {departSystem} from './navigation';
    export {stepExo,exoCommand} from './exoSurface';
    export {travel,surfaceFrame,rangeTo,makeTerrain} from './exoTerrain';
    export {createSpeeState} from './simulation';
    export {createSpeeStore,MAX_SPEE_BYTES} from './storage';
    export {ExoHabitat} from './ExoHabitat';
    export {localChart} from './ExoGround';
    export {PerspectiveCamera,Vector3} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {ANIMAL_LIMIT,REGION_LIMIT,stepBiosphere,disturbBiosphere,validBiosphere,biosphereAudit,
  localHabitats,biosphereForHud,starSystem,starLanding,starTarget,starCommand,stepStarflight,
  createSpeeStore,createSpeeState,MAX_SPEE_BYTES,newSpace,separate,departSystem,validSpace,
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
      assert.equal(h.animals.length,initial[i]+h.births-h.kills-h.losses);
      assert.ok(h.animals.length<=ANIMAL_LIMIT);
    }
    const change=log.biosphere.regions.flatMap(h=>h.animals).some(a=>a.age<120);
    assert.ok(change);
  }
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
test('the history survives small chart shifts, pauses at altitude and stays bounded across long voyages',()=>{
  const log=scene();
  stepBiosphere(log,1);
  const selected=log.biosphere.regions.find(h=>h.animals.length);
  Object.assign(log.exo,travel(log.exo,0,9,body().radius));
  stepBiosphere(log,.5);
  assert.ok(localHabitats(log.biosphere,log.exo,body()).includes(selected));
  const snapshot=json(log.biosphere);
  log.exo.altitude=500;
  stepBiosphere(log,30);
  assert.deepEqual(json(log.biosphere),snapshot);
  log.exo.altitude=0;
  for(let i=0;i<24;i++){
    log.exo.lat=-70+i*5;
    stepBiosphere(log,.125);
    assert.ok(validBiosphere(log.biosphere));
    assert.ok(log.biosphere.regions.length<=REGION_LIMIT);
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
