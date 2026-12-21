import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
  export * from './app/game/spee/simulation';
  export * from './app/game/spee/launch';
  export {MONACO,VERDANT} from './app/game/spee/geo';
  export {createTerrain} from './app/game/spee/terrainModel';
  export {createSpeeStore} from './app/game/spee/storage';
`,resolveDir:fileURLToPath(new URL('../',import.meta.url))},format:'esm',platform:'node',bundle:true,write:false});
const {bayPose,chaseArm,arcHeading,LAUNCH_SECONDS,SILL_Z,act,step,createSpeeState,createTerrain,
  chooseSite,MONACO,VERDANT,isSpeeState,createSpeeStore,neutral,rate,localTerrain,trajectory}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const still=neutral(),map=createTerrain(MONACO);
const ticks=LAUNCH_SECONDS*60;
const run=(s,n)=>{for(let i=0;i<n;i++)step(s,still,map);};
function seat(){
  const s=createSpeeState();
  s.realtime=true;s.third=false;
  assert.ok(chooseSite(s,MONACO));
  for(let i=0;i<240;i++)step(s,{...still,forward:1},map);
  act(s,'interact',map);
  assert.equal(s.phase,'cockpit');
  return s;
}
test('Launch closes the ramp, raises the hull over the sill and clears the trailing camera',()=>{
  let z=0;
  for(let i=0;i<=ticks;i++){
    const pose=bayPose(i/ticks);
    assert.ok(pose.z<=z);
    z=pose.z;
    if(pose.y>0)assert.equal(pose.ramp,0);
    if(z<0)assert.equal(pose.door,0);
    if(Math.abs(z-SILL_Z)<7)assert.ok(pose.y>2&&pose.gear===0);
    if(i===ticks)for(const aspect of [16/9,390/844]){
      const arm=chaseArm(aspect,pose.clear,408000,408000,42);
      assert.ok(z+arm.length<SILL_Z);
      assert.deepEqual(arm,chaseArm(aspect,1,408000,408000,42));
    }
  }
});
test('A checkpoint inside the aperture resumes at exactly the same deck metre and enters the selected arc at ×1',async()=>{
  const s=seat();
  const departure=s.physical;
  act(s,'interact',map);run(s,263);
  assert.equal(s.phase,'launch');
  assert.ok(Math.abs(s.ship.z-SILL_Z)<.4);
  assert.equal(localTerrain(s),false);
  assert.equal(chooseSite(s,VERDANT),false);
  for(const action of ['fast','interact','view'])act(s,action,map);
  assert.equal(rate(s,map),1);
  assert.ok(s.third&&!s.fast&&isSpeeState(s));
  for(const corrupt of [{ship:{...s.ship,y:0}},{player:{...s.player,z:6}},{elapsed:0},{progress:1}]){
    assert.equal(isSpeeState({...s,...corrupt}),false);
  }
  const store=createSpeeStore('launch');
  const copy=(await store.previewImport(await store.exportSave(s))).state;
  store.cancelImport();
  for(const state of [s,copy]){
    run(state,ticks-264);
    assert.equal(state.phase,'launch');
    run(state,1);
    assert.equal(state.phase,'descent');
    assert.equal(rate(state,map),1);
    act(state,'view',map);
    assert.equal(state.third,true);
    assert.ok(Math.abs(state.physical-departure-LAUNCH_SECONDS)<1e-8);
    assert.equal(state.siteId,MONACO.id);
    assert.equal(state.ship.x,map.pad.x);
    assert.equal(state.ship.z,map.pad.z);
    const start=trajectory(state);
    run(state,60);
    assert.ok(start.range>trajectory(state).range&&start.height>state.ship.y);
    assert.ok(Math.abs(state.physical-departure-LAUNCH_SECONDS-1)<1e-8);
  }
  assert.deepEqual(copy,s);
});
test('X returns to the berth along the same track and permits a fresh departure',()=>{
  const s=seat();
  act(s,'interact',map);run(s,326);
  act(s,'back',map);
  for(let i=325;i>0;i--){
    run(s,1);
    assert.ok(Math.abs(s.ship.z-bayPose(i/ticks).z)<1e-7);
  }
  run(s,1);assert.equal(s.phase,'cockpit');
  assert.ok(!s.abort&&isSpeeState(s));
  act(s,'interact',map);run(s,ticks);assert.equal(s.phase,'descent');
});
test('A previous terrain, submerged site or missing pad cannot take over a launch',()=>{
  const s=seat(),stale=createTerrain(VERDANT);
  for(const invalid of [stale,{...map,pad:null},{...map,landing:()=> 'Water'}]){
    act(s,'interact',invalid);assert.equal(s.phase,'cockpit');
  }
  act(s,'interact',map);run(s,140);
  const position=structuredClone(s);
  step(s,still,stale);assert.deepEqual(s,position);
  run(s,ticks-140);assert.equal(s.phase,'descent');
  assert.equal(s.siteId,map.site.id);
});
test('The camera uses the short route across the date line and stays finite at the poles',()=>{
  for(const lat of [-90,-70,0,70,90]){
    const a=arcHeading({lat,lon:179.9},{lat,lon:-179.9});
    assert.ok(Math.abs(a-Math.PI/2)<.002);
  }
});
