import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import {createIslesWorldClockV269, ISLES_WORLD_CLOCK_LIMIT_V269} from '../app/game/isles/islesWorldClockV269.ts';

const bundle=await build({stdin:{contents:`export {createIslesFieldcraftV268,stepIslesFieldcraftV268,commandIslesFieldcraftV268} from './app/game/isles/islesFieldcraftV268';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const field=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('world time starts from the external scene clock and following a lower or higher host never changes it',()=>{
 const clock=createIslesWorldClockV269(),simulation={seconds:100};
 assert.equal(clock.worldSeconds(simulation.seconds),100);
 assert.equal(clock.follow(12,simulation.seconds),true);assert.equal(simulation.seconds,100);assert.equal(clock.worldSeconds(simulation.seconds),12);
 simulation.seconds+=.25;assert.equal(clock.worldSeconds(simulation.seconds),12.25);
 assert.equal(clock.follow(800,simulation.seconds),true);assert.equal(simulation.seconds,100.25);assert.equal(clock.worldSeconds(simulation.seconds),800);
 simulation.seconds+=.25;assert.equal(clock.worldSeconds(simulation.seconds),800.25);
});
test('the existing half-second threshold compares the shared time and does not accumulate tiny corrections',()=>{
 const clock=createIslesWorldClockV269();clock.follow(50,100);
 for(const host of [49.5,50,50.5]){assert.equal(clock.follow(host,100),false);assert.equal(clock.worldSeconds(100),50);}
 assert.equal(clock.follow(50.5001,100),true);assert.equal(clock.worldSeconds(100),50.5001);
 assert.equal(clock.follow(50.5,100),false);assert.equal(clock.worldSeconds(100),50.5001);
 assert.equal(clock.follow(50.5001,101),true);assert.equal(clock.worldSeconds(101),50.5001);
});
test('a promoted follower preserves the world hour and sends it unchanged to the next follower',()=>{
 const first=createIslesWorldClockV269(),promoted=createIslesWorldClockV269(),joining=createIslesWorldClockV269();
 const firstTime=600,promotedTime=17,joiningTime=90;
 assert.equal(promoted.follow(first.worldSeconds(firstTime),promotedTime),true);
 // The first host leaves. Authority changes externally; the offset is retained.
 const sent={type:'clock',seconds:promoted.worldSeconds(promotedTime+5)};
 assert.equal(sent.seconds,605);assert.notEqual(sent.seconds,promotedTime+5);
 assert.equal(joining.follow(sent.seconds,joiningTime),true);assert.equal(joining.worldSeconds(joiningTime+2),607);
 assert.equal(promoted.worldSeconds(promotedTime+7),607);
});
test('world corrections cannot alter an external message cadence or action deadline',()=>{
 const clock=createIslesWorldClockV269();let scene=10,lastSent=10;const deadline=12,sendEvery=1,sends=[];
 for(const [host,dt] of [[2,.25],[900,.25],[5,.25],[100,.25],[3,.25],[700,.25],[1,.25],[850,.25]]){
  scene+=dt;clock.follow(host,scene);
  if(scene-lastSent>=sendEvery){lastSent=scene;sends.push({at:scene,world:clock.worldSeconds(scene)});}
 }
 assert.deepEqual(sends.map(s=>s.at),[11,12]);assert.deepEqual(sends.map(s=>s.world),[100,850]);assert.equal(scene,deadline);
});
test('invalid timestamps cannot poison the offset and all reads stay in the wire domain',()=>{
 const clock=createIslesWorldClockV269();clock.follow(250,20);
 for(const invalid of [NaN,Infinity,-Infinity,-1,ISLES_WORLD_CLOCK_LIMIT_V269+1]){
  assert.equal(clock.follow(invalid,20),false);assert.equal(clock.follow(250,invalid),false);assert.equal(clock.worldSeconds(20),250);
  const read=clock.worldSeconds(invalid);assert.ok(Number.isFinite(read)&&read>=0&&read<=ISLES_WORLD_CLOCK_LIMIT_V269);
 }
 assert.equal(clock.follow(ISLES_WORLD_CLOCK_LIMIT_V269,0),true);assert.equal(clock.worldSeconds(100),ISLES_WORLD_CLOCK_LIMIT_V269);
 assert.equal(clock.follow(0,ISLES_WORLD_CLOCK_LIMIT_V269),true);assert.equal(clock.worldSeconds(0),0);
});
test('reset affects only the world offset and another session keeps its own time',()=>{
 const a=createIslesWorldClockV269(),b=createIslesWorldClockV269();a.follow(500,20);b.follow(100,20);
 a.reset();assert.equal(a.worldSeconds(20),20);assert.equal(b.worldSeconds(20),100);assert.equal(a.worldSeconds(21),21);
});
test('real fieldcraft rejects the old rewind but keeps scan cooldowns progressing with a separate world clock',()=>{
 const state=field.createIslesFieldcraftV268({runId:'clock-regression',modeId:'archipelago',kit:{armorId:'hunter',carryingCapacity:4,fieldToolIds:['flaying-tool'],toolCondition:100,reinforcedTool:false}});
 const input={actor:{x:10,y:0,z:10,health:100,grounded:true,climbing:false,speed:0},subjects:[],seconds:100,dt:.05,energy:100,maskWorn:true,clear:()=>true,groundHeight:()=>0,surfaceAt:()=> 'grass',supports:[]};
 field.stepIslesFieldcraftV268(state,input);assert.equal(state.seconds,100);
 const legacy=field.stepIslesFieldcraftV268(structuredClone(state),{...input,seconds:12});assert.equal(legacy.message,'Temps de terrain invalide.');
 const scan=field.commandIslesFieldcraftV268(state,{type:'scan'},input);assert.equal(scan.accepted,true);const ready=state.scanReadyAt;assert.ok(ready>input.seconds);
 const clock=createIslesWorldClockV269();clock.follow(12,input.seconds);assert.equal(clock.worldSeconds(input.seconds),12);
 input.seconds+=.05;const continued=field.stepIslesFieldcraftV268(state,input);assert.notEqual(continued.message,'Temps de terrain invalide.');assert.equal(state.seconds,input.seconds);
 assert.equal(state.scanReadyAt,ready);assert.equal(field.commandIslesFieldcraftV268(state,{type:'scan'},input).accepted,false);
 clock.follow(900,input.seconds);assert.equal(field.commandIslesFieldcraftV268(state,{type:'scan'},input).accepted,false,'world jump cannot bypass the local recovery');
 while(input.seconds<ready){input.seconds+=input.dt;const result=field.stepIslesFieldcraftV268(state,input);assert.notEqual(result.message,'Temps de terrain invalide.');}
 assert.equal(field.commandIslesFieldcraftV268(state,{type:'scan'},input).accepted,true);assert.ok(state.seconds>=ready);
});
