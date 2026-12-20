import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInThisContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const {outputFiles}=await build({
  stdin:{contents:`
    export * from './app/game/spee/simulation';
    export { VIADUCT,validReport } from './app/game/spee/places';
    export { createTerrain } from './app/game/spee/terrainModel';
    export { createSpeeStore } from './app/game/spee/storage';
    export { fieldLog } from './app/game/spee/fieldLog';
    export { crossingPath,joinCrossing } from './app/game/spee/viaductMission';
  `,resolveDir:fileURLToPath(new URL('../',import.meta.url))},
  bundle:true,platform:'node',write:false,format:'iife',globalName:'underpass',logLevel:'silent',
});
const {VIADUCT,createTerrain,createSpeeStore,createSpeeState,chooseSite,act,step,isSpeeState,
  scanReady,canInteract,neutral,message,rescueBlock,fieldLog,validReport,crossingPath,joinCrossing}=
  runInThisContext(outputFiles[0].text+'\nunderpass',{filename:'spee-viaduc.js'});
const m=createTerrain(VIADUCT),b=m.bridge;

function voyage(){
  const s=createSpeeState(),store=createSpeeStore('test-bridge');
  const log=()=>[s.phase,s.verified,s.pathIndex,JSON.stringify(s.player),message(s,m),rescueBlock(s,m)].join(' ');
  function tick(c={}){
    step(s,{...neutral(),...c},m);
  }
  function wait(done,c={},limit=9000){
    for(let i=0;i<limit&&!done();i++) {
      tick(c);
      if(i%30===0) assert(isSpeeState(s),log());
    }
    assert(done(),log());
    assert(isSpeeState(s),log());
  }
  async function restore(){
    const save=await store.exportSave(s);
    const copy=await store.previewImport(save);
    assert.deepEqual(copy.state,s);
    Object.assign(s,copy.state);
    store.cancelImport();
  }
  function press(key='interact'){
    act(s,key,m);
    assert(isSpeeState(s),log());
  }
  function walk(){
    press('guide');press('fast');
    wait(()=>!s.auto);
    console.log(log());
  }
  function land(){
    s.insertion='pod';
    assert(chooseSite(s,VIADUCT));
    assert.equal(s.insertion,'ship');
    wait(()=>canInteract(s,m),{forward:1});
    press();press();wait(()=>s.phase==='descent');press('fast');
    wait(()=>s.phase==='flight');
    assert.equal(s.ship.x,b.pad.x);
    assert.equal(s.ship.z,b.pad.z);
    press();wait(()=>s.phase==='landed');
    press();wait(()=>s.phase==='foot');
  }
  function finish(){
    press('fast');
    wait(()=>s.phase==='orbit');
    press();wait(()=>s.phase==='hangar');
    wait(()=>canInteract(s,m),{forward:1});
    press();
  }
  land();
  return {s,press,tick,wait,walk,finish,restore};
}
test('Larvotto · two different heights, same map location, return via clear extraction',async()=>{
  const {s,press,wait,walk,finish,restore}=voyage();
  walk();
  assert(scanReady(s,m));
  assert(b.onDeck(s.player.x,s.player.z,s.player.y));
  await restore();
  press();
  assert.equal(s.verified,1);
  assert(!scanReady(s,m));
  assert(!isSpeeState({...s,verified:2}));
  assert(!isSpeeState({...s,pathIndex:999}));
  assert(!isSpeeState({...s,player:{...b.deck,y:b.deck.y-.2}}));
  await restore();
  press('guide');press('fast');wait(()=>s.pathIndex>=2);
  await restore();wait(()=>!s.auto);
  assert(scanReady(s,m));
  const below=s.player.y;
  assert(below<b.deck.y-2);
  press();assert.equal(s.verified,3);
  assert.match(rescueBlock(s,m),/viaduc/);
  press('recall');assert.equal(s.phase,'foot');
  await restore();
  assert.equal(s.player.y,below);
  walk();assert.equal(rescueBlock(s,m),null);
  press('recall');wait(()=>s.progress>.22);
  await restore();press('back');wait(()=>s.phase==='foot');
  assert.equal(s.verified,3);
  press('recall');wait(()=>s.phase==='winch');
  wait(()=>s.progress>.68);await restore();
  wait(()=>s.phase==='ascent');finish();
  assert.deepEqual(s.reports,['viaduc/survey']);
  assert.equal(s.verified,0);
  assert.equal(fieldLog(s.reports).levels,2);
  assert.deepEqual(fieldLog(s.reports).counters.map(c=>c.value),[1,0,0]);
});
test('Larvotto · the route distinguishes the top from the bottom after manual steering and reloading',async()=>{
  const {s,press,wait,walk,tick,restore}=voyage();
  walk();press();
  const path=crossingPath(s,b);
  assert(joinCrossing(path,b.deck)<2);
  assert.equal(joinCrossing(path,b.beacon),path.length-1);
  press('guide');press('fast');tick({forward:.2});
  assert(!s.auto&&!s.fast);
  await restore();
  press('guide');wait(()=>!s.auto);
  assert(scanReady(s,m));
  assert.equal(s.scan,.5);
  assert(!validReport('viaduc/route1'));
  assert(validReport('viaduc/upper'));
  assert.equal(fieldLog(['viaduc/upper','viaduc/withdraw']).levels,1);
});
