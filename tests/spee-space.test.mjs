import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/space';
    export * from './app/game/spee/simulation';
    export {newFlight,flightAction,stepFlight} from './app/game/spee/planetFlight';
    export {createSpeeStore} from './app/game/spee/storage';
    export {VERDANT} from './app/game/spee/geo';
    export {bayPose} from './app/game/spee/launch';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {createSpeeState,isSpeeState,act,step,pilotSpace,chooseSite,VERDANT,neutral,newSpace,validSpace,
  helm,speed,separate,berthPoint,berthOffset,spaceCommand,stepSpace,setCourse,bayPose,
  createSpeeStore,newFlight,flightAction,stepFlight,missionJD}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const still=neutral(),place={lat:52.52,lon:13.405};
function run(s,frames,c=still){for(let i=0;i<frames;i++)step(s,c);}
function arrive(log){
  spaceCommand(log,'fast');
  for(let i=0;i<12000;i++){
    const signal=stepSpace(log,still,1/60);
    if(signal)return signal;
  }
  assert.fail('Navigation bloquée · '+JSON.stringify(log));
}

test('Both helms share the same berth, with no inherited surface mission or invisible descent',()=>{
  const s=createSpeeState();
  assert.ok(pilotSpace(s,'carrier',place));
  const h=helm(s.space);
  run(s,120,{...still,forward:1,lift:1});
  assert.ok(h.lon>place.lon&&h.altitude>408000);
  act(s,'back');run(s,240);assert.equal(speed(h),0);
  act(s,'interact');assert.equal(s.phase,'hangar');
  run(s,240,{...still,forward:1});act(s,'interact');
  assert.equal(s.phase,'cockpit');act(s,'interact');
  for(let i=0;i<1800&&s.phase==='launch';i++)step(s,still);
  assert.equal(s.phase,'space');assert.equal(s.space.target,null);
  const pos=berthOffset(helm(s.space),h),end=bayPose(1);
  assert.ok(Math.hypot(pos.x,pos.z-end.z,pos.y-end.y)<.01);
  const anchor=structuredClone(h);
  run(s,240,{...still,forward:1,right:1,lift:1,yaw:.5});
  assert.equal(s.phase,'space');assert.ok(isSpeeState(s));assert.deepEqual(h,anchor);
  assert.ok(speed(helm(s.space))>speed(h));
  act(s,'back');run(s,300);assert.equal(speed(helm(s.space)),0);
});

test('Terre · le repère suit le pilote au seuil du hangar comme à la séparation en orbite',()=>{
  const pad={lat:-16.52,lon:126.28};
  for(const phase of ['hangar','orbit']){
    const s=createSpeeState();s.phase=phase;
    assert.ok(pilotSpace(s,'free',pad,true));
    if(phase==='hangar'){
      assert.deepEqual(s.space.mark,pad);
      assert.equal(s.space.target,null);
      run(s,240,{...still,forward:1});act(s,'interact');
      assert.equal(s.phase,'cockpit');act(s,'interact');
      for(let i=0;i<1800&&s.phase==='launch';i++)step(s,still);
    }
    assert.equal(s.phase,'space');
    assert.deepEqual(s.space.target,pad);
    assert.equal(s.space.order,'manual');
    assert.equal(s.space.mark,undefined);
    assert.ok(isSpeeState(s));
    run(s,150,{...still,right:1,lift:-1});
    assert.ok(s.space.skiff.up<0);assert.deepEqual(s.space.target,pad);
  }
  const s=createSpeeState();s.phase='orbit';s.space=newSpace(place);s.space.mark={...pad};
  assert.ok(pilotSpace(s,'free',place));
  assert.equal(s.space.target,null);
});

test('Flight planning preserves exact coordinates at the dateline, both poles and an antipode',()=>{
  const log=newSpace({lat:0,lon:0});
  for(const p of [{lat:0,lon:180},{lat:0,lon:-179.999},{lat:90,lon:-52.5},{lat:-90,lon:173.9},place]){
    setCourse(log,p);assert.equal(arrive(log),'arrival');
    assert.equal(log.carrier.lat,p.lat);assert.equal(log.carrier.lon,p.lon);
    assert.ok(validSpace(log));assert.equal(speed(log.carrier),0);
  }
});

test('A selected point in open ocean is a valid overflight, and a linked bookmark survives export',async()=>{
  const s=createSpeeState();s.phase='orbit';
  assert.ok(pilotSpace(s,'free',place));
  const log=s.space;
  setCourse(log,{lat:-24.5387,lon:-140.0703});act(s,'interact');
  assert.equal(arrive(log),'surface');
  const h=helm(log);
  s.sortie=newFlight(h,missionJD(s),h.altitude);flightAction(s.sortie,'descend');
  stepFlight(s.sortie,still,.1);
  assert.equal(s.sortie.lat,log.target.lat);
  assert.ok(Math.abs(s.sortie.lon-log.target.lon)<1e-10);
  const store=createSpeeStore('linked');
  const result=await store.previewImport(await store.exportSave(s));
  assert.deepEqual(result.state,s);
  const wrong=structuredClone(s);wrong.sortie.lat=999;
  await assert.rejects(store.exportSave(wrong));
  assert.ok(!isSpeeState({...s,space:{...log,skiff:null}}));
  assert.ok(!isSpeeState({...s,space:{...log,order:'warp'}}));
  assert.ok(!isSpeeState({...s,space:undefined}));
});

test('Boost cannot tunnel through the hangar wall and hand steering interrupts a guide',()=>{
  const log=newSpace(place);separate(log);
  Object.assign(log.skiff,berthPoint(log.carrier,{x:0,y:0,z:-4000}),{east:-11500});
  log.boost=true;stepSpace(log,still,1/60);
  assert.ok(berthOffset(log.skiff,log.carrier).z<=-56);
  assert.equal(speed(log.skiff),0);assert.ok(log.warning);
  setCourse(log,{lat:12,lon:130});
  stepSpace(log,{...still,lift:1},1/60);
  assert.equal(log.order,'manual');
});

test('Explicit mission selection cancels free launch while keeping the saved carrier',()=>{
  const s=createSpeeState();
  assert.ok(pilotSpace(s,'free',place));
  const old=structuredClone(s.space.carrier);
  assert.ok(chooseSite(s,VERDANT));assert.equal(s.space.free,false);
  assert.deepEqual(s.space.carrier,old);assert.ok(isSpeeState(s));
  s.visited=true;
  assert.equal(pilotSpace(s,'carrier',place),false);
});

test('A manual crossing at 120 km passes the actual coordinates and descent velocity to surface flight',()=>{
  const log=newSpace(place);separate(log);
  Object.assign(log.skiff,{altitude:120001,up:-150,east:12});
  assert.equal(stepSpace(log,still,1/60),'surface');
  assert.equal(log.skiff.altitude,120000);
  assert.ok(log.skiff.up<0&&log.skiff.lon>place.lon);
  assert.equal(log.target,null);assert.ok(validSpace(log));
});
