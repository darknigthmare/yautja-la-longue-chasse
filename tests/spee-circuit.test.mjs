import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const {outputFiles}=await build({
  stdin:{contents:`
    export * from './app/game/spee/simulation';
    export { RIVIERA, validReport } from './app/game/spee/places';
    export { createTerrain } from './app/game/spee/terrainModel';
    export { createSpeeStore } from './app/game/spee/storage';
    export { fieldLog } from './app/game/spee/fieldLog';
  `,resolveDir:fileURLToPath(new URL('../',import.meta.url))},
  bundle:true,platform:'node',write:false,format:'esm',logLevel:'silent',
});
const {createSpeeStore,createSpeeState,createTerrain,RIVIERA,chooseSite,act,neutral,step,isSpeeState,wrap,
  canInteract,scanReady,message,target,validReport,selectStop,fieldLog}=await import('data:text/javascript;base64,'+
    Buffer.from(outputFiles[0].text).toString('base64'));
const ground=createTerrain(RIVIERA);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const baseline=createSpeeState().manifest;

function circuit(){
  const s=createSpeeState(),store=createSpeeStore('riviera');
  assert(chooseSite(s,RIVIERA));
  const info=()=>[s.phase,s.verified,s.waypoint,s.pathIndex,JSON.stringify(s.player),JSON.stringify(s.ship),message(s,ground)].join(' ');
  function check(){
    assert.ok(isSpeeState(s),info());
    assert.deepEqual(s.manifest,baseline);
  }
  async function restore(){
    const copy=await store.previewImport(await store.exportSave(s));
    assert.deepEqual(copy.state,s);
    Object.assign(s,copy.state);
    store.cancelImport();
  }
  function tick(controls={}){
    step(s,{...neutral(),...controls},ground);
  }
  function wait(done,controls={},limit=18000){
    for(let i=0;i<limit&&!done();i++){
      tick(controls);
      if(i%240===0) check();
    }
    assert.ok(done(),info());
    check();
  }
  function press(key='interact'){
    act(s,key,ground);
    check();
  }
  function turn(goal){
    const delta=wrap(bearing(s.player,goal)-s.yaw);
    for(let i=0;i<Math.round(Math.abs(delta)*60/2.4);i++)tick({yaw:Math.sign(delta)*2.4});
  }
  function observe(){
    turn(target(s,ground));
    wait(()=>scanReady(s,ground),{forward:1},1100);
    const before=s.verified;
    press();
    assert.equal(s.verified,before|(1<<s.waypoint));
    assert(!scanReady(s,ground));
    assert.equal(s.reports.length,0);
  }
  function board(){
    turn(target(s,ground));
    wait(()=>canInteract(s,ground),{forward:1},1100);
    press();
    wait(()=>s.phase==='landed');
  }
  function finish(){
    press('fast');
    wait(()=>s.phase==='orbit');
    press();
    wait(()=>s.phase==='hangar');
    wait(()=>canInteract(s,ground),{forward:1},500);
    press();
    assert.equal(s.verified,0);
    assert.equal(s.waypoint,0);
  }
  wait(()=>canInteract(s,ground),{forward:1});
  press();press();wait(()=>s.phase==='descent');press('fast');
  wait(()=>s.phase==='flight');
  return {s,tick,wait,press,restore,observe,board,finish};
}

test('Riviera · one hull visits three landing pads, saves mid-flight and credits a single completed report',async()=>{
  const {s,wait,press,restore,observe,board,finish}=circuit();
  for(let i=0;i<3;i++){
    const district=ground.districts[i];
    assert.equal(s.waypoint,i);
    if(i>0){
      press('fast');
      wait(()=>s.elapsed>3);
      await restore();
      wait(()=>!s.auto);
    }
    assert(dist(s.ship,district.pad)<.01);
    press();wait(()=>s.phase==='landed');
    press();wait(()=>s.phase==='foot');
    observe();await restore();board();
    press();
  }
  assert.equal(s.phase,'ascent');
  finish();
  assert.deepEqual(s.reports,['riviera/survey']);
  assert.equal(fieldLog(s.reports).regional,3);
});

test('Riviera · walking with no skip, two sectors crossed and pickup with the original skiff',async()=>{
  const {s,wait,press,restore,observe,finish,tick}=circuit();
  press();wait(()=>s.phase==='landed');press();wait(()=>s.phase==='foot');
  const parked={...s.ship};
  observe();
  for(let i=1;i<=2;i++){
    press('field');press('fast');
    wait(()=>s.pathIndex>=5);
    assert.equal(s.waypoint,i);
    await restore();
    const before=s.physical;
    tick();
    assert(Math.abs(s.physical-before-.4)<.00001);
    wait(()=>s.walkFrom===-1);
    assert.deepEqual(s.ship,parked);
    assert(dist(s.player,{...ground.districts[i].pad,z:ground.districts[i].pad.z+8})<.2);
    observe();
  }
  // The regional pilot can return to the nearest safe pad to recall the ship.
  press('turn');
  wait(()=>dist(s.player,ground.districts[2].pad)<.65,{forward:1},900);
  press('recall');
  assert.equal(s.phase,'recall');
  wait(()=>s.phase==='winch',{},40000);await restore();
  wait(()=>s.phase==='ascent');finish();
  assert.deepEqual(s.reports,['riviera/survey']);
});

test('Riviera · a withdrawal seals only visited stops and invalid states cannot award the route',()=>{
  const {s,wait,press,observe,board,finish}=circuit();
  assert(!selectStop(s,-1));
  assert(!selectStop(s,3));
  assert(!isSpeeState({...s,verified:1}));
  assert(!isSpeeState({...s,walkFrom:1}));
  assert(!isSpeeState({...s,insertion:'pod'}));
  press();wait(()=>s.phase==='landed');press();wait(()=>s.phase==='foot');
  observe();board();press('back');finish();
  assert.deepEqual(s.reports,['riviera/route1']);
  assert.equal(fieldLog(['riviera/route1','riviera/route6']).regional,2);
  assert(!validReport('riviera/route7'));
  assert(!validReport('monaco/route1'));
  assert(!validReport('riviera/trail'));
  assert(validReport('riviera/route3'));
});
