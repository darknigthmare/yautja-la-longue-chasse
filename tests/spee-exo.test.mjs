import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './exoTerrain';
    export {graze,habitatSites} from './ExoHabitat';
    export {ExoGround} from './ExoGround';
    export * from './exoSurface';
    export * from './starflight';
    export {newVoyage} from './voyage';
    export {START_JD} from './physics';
    export {dot,norm,unit,sub} from './starCatalog';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {ExoGround,graze,habitatSites,travel,makeTerrain,rangeTo,DIG_LIMIT,surfaceOrbit,stepExo,exoLook,exoCommand,validExo,
  newVoyage,START_JD,newStarflight,starCommand,starTarget,stepStarflight,validStarFlight,starLanding,norm,sub,unit,dot}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};
const clone=o=>JSON.parse(JSON.stringify(o));
function visit(system='system-nivalis',body='planet-nivalis-k'){
  const home=newVoyage({lat:43.72,lon:7.42,heading:1.55,altitude:408000,east:28,north:0,up:0,pitch:.1},START_JD,true);
  const f=newStarflight(home,system);
  const log={interstellar:f};
  assert.equal(exoCommand(log,'land'),false);
  stepStarflight(f,idle,8);
  assert.ok(starTarget(f,body));
  assert.ok(starCommand(f,'jump'));
  stepStarflight(f,idle,f.leg.duration);
  assert.ok(starLanding(f));
  assert.ok(exoCommand(log,'land'));
  assert.ok(validExo(clone(log)));
  return log;
}
function toFoot(log){
  stepExo(log,idle,13);
  assert.equal(log.exo.phase,'flight');
  assert.equal(log.exo.altitude,16);
  assert.ok(exoCommand(log,'interact'));
  assert.equal(log.exo.phase,'landed');
  assert.ok(exoCommand(log,'interact'));
  assert.equal(log.exo.phase,'foot');
  assert.ok(validExo(clone(log)));
}
test('real-radius travel crosses the date line and carries the heading across both poles',()=>{
  const r=6367000;
  for(const [lat,lon,angle] of [[89.999,0,0],[-89.999,0,Math.PI],[0,179.999,Math.PI/2]]){
    const p={lat,lon},q=travel(p,angle,400,r);
    assert.ok(Math.abs(rangeTo(p,q,r).distance-400)<1e-6);
    assert.ok(Math.abs(q.lon)>179);
    const back=travel(q,angle+q.turn+Math.PI,400,r);
    assert.ok(rangeTo(p,back,r).distance<1e-6);
  }
});
test('surface starts at orbital subpoint, retains manual control, updates local traffic and returns to a valid orbit',()=>{
  const log=visit(),f=log.interstellar,b=starLanding(f),before=clone(f);
  const view=surfaceOrbit(log.exo,b,f.time);
  assert.ok(norm(sub(view.position,f.position))<1e-6);
  assert.ok(Math.abs(dot(view.up,view.forward))<1e-10);
  stepExo(log,{...idle,forward:1,lift:-1},1);
  assert.equal(log.exo.phase,'flight');
  assert.ok(log.exo.altitude<norm(f.position)-b.radius);
  assert.ok(rangeTo(visit().exo,log.exo,b.radius).distance>1000);
  assert.ok(Math.abs(f.time-before.time-1)<1e-6);
  assert.notDeepEqual(f.contacts,before.contacts);
  assert.equal(exoCommand(log,'interact'),false);
  assert.ok(exoCommand(log,'land'));
  stepExo(log,idle,16);
  assert.equal(log.exo,undefined);
  assert.ok(Math.abs(norm(f.position)-f.hold)<1e-6);
  assert.ok(validStarFlight(clone(f)));
  assert.ok(validExo(clone(log)));
  assert.ok(norm(sub(unit(f.position),unit(before.position)))>.0001);
});
test('persistent drilling changes floor, forbids undercutting the skiff and survives re-entry on a generated planet',()=>{
  const log=visit('sys-c0de2a7b104f','sys-c0de2a7b104f-b00'),b=starLanding(log.interstellar);
  toFoot(log);
  exoLook(log.exo,Math.PI,0);
  assert.equal(exoCommand(log,'dig'),false);
  exoLook(log.exo,-Math.PI,0);
  assert.ok(exoCommand(log,'dig'));
  const site=log.exoDigs[0],natural=makeTerrain(b).sample(site);
  assert.ok(exoCommand(log,'dig'));
  assert.ok(exoCommand(log,'dig'));
  assert.equal(exoCommand(log,'dig'),false);
  assert.equal(log.exoDigs.length,1);
  assert.ok(log.exo.alert>0);
  const save=clone(log);
  assert.ok(validExo(save));
  const field=makeTerrain(b,save.exoDigs);
  assert.ok(Math.abs(natural-field.sample(site)-6)<1e-6);
  assert.equal(field.sample(log.exo),makeTerrain(b).sample(log.exo));
  stepExo(log,{...idle,forward:1},5/3.85);
  assert.ok(rangeTo(log.exo,site,b.radius).distance>1);
  assert.ok(log.exo.floor<field.sample(site)+5);
  assert.ok(log.exo.motion<3.85);
  assert.equal(log.exo.floor,field.sample(log.exo));
  assert.equal(exoCommand(log,'interact'),false);
  stepExo(log,{...idle,forward:-1},5/3.85);
  assert.ok(exoCommand(log,'interact'));
  assert.ok(exoCommand(log,'land'));
  stepExo(log,idle,16);
  assert.equal(log.exo,undefined);
  assert.ok(validExo(log));
  assert.ok(exoCommand(log,'land'));
  assert.equal(makeTerrain(b,log.exoDigs).sample(site),field.sample(site));
  assert.equal(makeTerrain(b,log.exoDigs,'system-nivalis').sample(site),natural);
});
test('old saves, strict state boundaries, per-world depth and persistence limits',()=>{
  assert.equal(validExo({}),true);
  const log=visit();
  toFoot(log);
  assert.ok(exoCommand(log,'dig'));
  for(const edit of [{pitch:NaN},{floor:log.exo.floor+2},{body:'unknown'},{lat:-94},{onFoot:false},{ship:null},{extra:1}]){
    assert.equal(validExo({...log,exo:{...log.exo,...edit}}),false);
  }
  for(const change of [{depth:Infinity},{system:'invalid'},{body:'station-boreal-outpost'},{lon:180.01},{extra:true}]){
    assert.equal(validExo({exoDigs:[{...log.exoDigs[0],...change}]}),false);
  }
  assert.equal(validExo({exoDigs:new Array(DIG_LIMIT+1).fill(log.exoDigs[0])}),false);
  const digs=Array.from({length:DIG_LIMIT},(_,i)=>({...log.exoDigs[0],lat:i-70}));
  log.exoDigs=clone(digs);
  assert.equal(exoCommand(log,'dig'),false);
  assert.deepEqual(log.exoDigs,digs);
});
test('the 360-degree shell retains cells across chart changes and the herd flees a nearby drill',()=>{
  const log=visit(),b=starLanding(log.interstellar);
  toFoot(log);
  const surface=makeTerrain(b),ground=new ExoGround(null);
  const origin=ground.update(log.exo,b,surface,0);
  const a=habitatSites(origin.centre,b.radius,surface.seed);
  const p=travel(log.exo,0,20,b.radius);
  const shift=ground.update(p,b,surface,0);
  const second=habitatSites(shift.centre,b.radius,surface.seed),cells=new Set(second.map(q=>q.seed));
  assert.ok(a.length>512&&a.length<1300);
  assert.ok(a.filter(q=>cells.has(q.seed)).length>a.length*.8);
  const grazer={...p,home:p,heading:Math.PI,stride:0,seed:.01};
  assert.equal(graze(grazer,log.exo,b.radius,0,1/60),false);
  assert.ok(exoCommand(log,'dig'));
  for(let i=1;i<=60;i++)assert.equal(graze(grazer,log.exo,b.radius,i/60,1/60),true);
  assert.ok(rangeTo(log.exo,grazer,b.radius).distance>23);
});
test('a fresh cut changes both the collision sample and the rendered centre vertex, without replacing the mesh',()=>{
  const log=visit(),b=starLanding(log.interstellar);
  toFoot(log);
  assert.ok(exoCommand(log,'dig'));
  const site=log.exoDigs[0],ground=new ExoGround(null);
  const attribute=ground.mesh.geometry.getAttribute('position');
  ground.update(site,b,makeTerrain(b),0);
  const before=attribute.getY(0);
  const terrain=makeTerrain(b,log.exoDigs);
  ground.update(site,b,terrain,0);
  assert.ok(Math.abs(before-attribute.getY(0)-2)<.0001);
  assert.ok(Math.abs(terrain.sample(site)-attribute.getY(0))<.0001);
  assert.ok(ground.mesh.geometry.getAttribute('normal').getY(0)>.7);
});
test('a slightly offset repeat can change the floor directly under the walker and still save',()=>{
  const log=visit();
  toFoot(log);
  assert.ok(exoCommand(log,'dig'));
  stepExo(log,{...idle,forward:1},.84/3.85);
  const old=log.exo.floor;
  assert.ok(exoCommand(log,'dig'));
  assert.equal(log.exoDigs.length,1);
  assert.ok(log.exo.floor<old);
  assert.ok(validExo(clone(log)));
});
