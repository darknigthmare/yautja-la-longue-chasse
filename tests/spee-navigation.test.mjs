import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee',import.meta.url)),contents:`
    export * from './simulation';
    export * from './space';
    export * from './navigation';
    export * from './pilotTransition';
    export {stepFlight} from './planetFlight';
    export {createSpeeStore} from './storage';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {createSpeeState,isSpeeState,act,step,pilotSpace,neutral,helm,speed,drive,selectStar,
  enterAtmosphere,stepFlight,leaveAtmosphere,createSpeeStore,missionJD}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const still=neutral(),place={lat:46.41,lon:6.53};
function depart(skiff=false){
  const s=createSpeeState();
  if(skiff)s.phase='orbit';
  assert.ok(pilotSpace(s,skiff?'free':'carrier',place));
  return s;
}
async function resume(s){
  assert.ok(isSpeeState(s));
  const store=createSpeeStore('nav-test');
  const next=await store.previewImport(await store.exportSave(s));
  return next.state;
}
function coast(s,count){
  for(let i=0;i<count;i++)step(s,still);
}
function arrive(s,id){
  for(let i=0;i<2000&&s.space.voyage;i++)step(s,still);
  assert.equal(s.space.voyage,undefined);
  assert.equal(s.space.body??'earth',id);
  assert.equal(s.space.order,'manual');
  assert.ok(isSpeeState(s));
}

test('Two consecutive jumps survive saving in transit and at the Moon, from either helm',async()=>{
  for(const skiff of [true,false]){
    let s=depart(skiff);
    const anchor=structuredClone(s.space.carrier);
    drive(s.space,'jump',missionJD(s));coast(s,90);
    assert.ok(s.space.voyage.jump);
    assert.equal(selectStar(s.space,'mars'),false);
    s=await resume(s);
    arrive(s,'moon');
    s=await resume(s);
    if(skiff){
      assert.deepEqual(s.space.carrier,anchor);
      act(s,'recall');assert.equal(s.space.star,'earth');
      assert.equal(s.space.order,'manual');
    }else{
      assert.equal(s.space.carrierBody,'moon');
      assert.equal(s.space.star,'earth');
    }
    const charge=s.space.reserve;
    drive(s.space,'jump',missionJD(s));assert.ok(s.space.voyage.jump);
    arrive(s,'earth');
    assert.ok(s.space.reserve<charge);
    if(skiff)assert.deepEqual(s.space.carrier,anchor);
    else{act(s,'interact');assert.equal(s.phase,'hangar');}
    await resume(s);
  }
});
test('The impulse follows the bow, a jump can be cancelled and K does not select a mission',async()=>{
  const s=depart(),log=s.space;
  assert.ok(selectStar(log,'mars'));
  act(s,'turn');coast(s,30);assert.ok(log.pulse);
  assert.ok(speed(helm(log))>2000);assert.equal(log.order,'manual');
  act(s,'back');coast(s,350);assert.equal(speed(helm(log)),0);
  drive(log,'system',missionJD(s));assert.equal(log.voyage.mode,'coast');
  selectStar(log,'moon');drive(log,'jump',missionJD(s));coast(s,40);
  assert.equal(log.voyage.mode,'jump');
  act(s,'back');assert.equal(log.voyage.mode,'brake');
  assert.equal(log.voyage.jump,null);await resume(s);
  assert.ok(!isSpeeState({...s,space:{...log,voyage:{...log.voyage,charge:500}}}));
});
test('A selected landmark stays inert through launch, atmospheric entry and a manual climb',async()=>{
  const s=createSpeeState();
  assert.ok(pilotSpace(s,'free',place));
  const mark={lat:12,lon:34};s.space.mark=mark;
  for(let i=0;i<240;i++)step(s,{...still,forward:1});
  act(s,'interact');act(s,'interact');
  for(let i=0;i<600&&s.phase==='launch';i++)step(s,still);
  assert.equal(s.phase,'space');
  assert.deepEqual(s.space.target,mark);assert.equal(s.space.order,'manual');
  const h=helm(s.space);
  Object.assign(h,{altitude:120001,up:-125,north:630,pitch:-.4,roll:.25});
  step(s,still);assert.equal(s.space.order,'surface');
  const f=enterAtmosphere(h,missionJD(s));
  assert.equal(f.assist,null);assert.ok(f.manual&&!f.auto);
  f.target=mark;s.sortie=f;
  await resume(s);
  let remainder;
  for(let i=0;i<180&&remainder===undefined;i++)remainder=stepFlight(f,{...still,lift:1,sprint:true},1/60,true);
  assert.ok(remainder>=0);
  const ascent=leaveAtmosphere(f);
  assert.ok(ascent.up>0&&ascent.north>600&&Math.abs(ascent.altitude-120000)<1e-4);
});

test('Time compression splits one physical step at the atmospheric boundary',()=>{
  const s=depart(true),log=s.space,h=helm(log);
  // One 60 Hz update at ×128 spans more than two seconds. Only the first
  // 50 ms belong to orbit, the rest must reach the atmosphere exactly once.
  log.boost=true;
  Object.assign(h,{altitude:120050,up:-1000,north:1000,east:0,heading:0});
  const initial=h.lat;
  let left;
  step(s,still,undefined,remaining=>{left=remaining;});
  assert.equal(h.altitude,120000);
  assert.ok(h.lat>initial&&h.lat-initial<.0005);
  assert.ok(Math.abs(s.physical-.05)<1e-10);
  assert.ok(Math.abs(s.physical+left*128-128/60)<1e-10);
  const f=enterAtmosphere(h,missionJD(s),true);
  stepFlight(f,still,left,true);
  assert.ok(f.altitude<118100&&f.altitude>117850);
  assert.ok(f.lat-initial>.016);
});
