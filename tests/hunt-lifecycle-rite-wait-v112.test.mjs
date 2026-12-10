import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

// Execute the browser recipe's actual observer, without booting its bundle or
// Chromium. These controlled observations test guards, not a played hunt.
const source=await readFile(new URL('../scripts/qa-hunt-lifecycle-browser-v112.mjs',import.meta.url),'utf8');
const ast=ts.createSourceFile('qa-hunt-lifecycle-browser-v112.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const declaration=ast.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='waitForMountedRiteV112');
assert.ok(declaration,'The actual lifecycle observer must exist');
const waitForRite=vm.runInNewContext('('+declaration.getText(ast)+')',{performance,setTimeout,clearTimeout});
const corpseId='real-prey',runId='owned-run',species='hell-hound-stalker';
const priorEvents=action=>action==='analyze'?[]:action==='flay'?['analyze:'+corpseId]:['analyze:'+corpseId,'flay:'+corpseId];

function observation(action,{time=0,work=null,complete=false,...overrides}={}){
 const baseSeconds=action==='analyze'?1.4:action==='flay'?3.2:3.8;
 const partId=action.startsWith('harvest-')?action.slice(8):null,sourceId=runId+':'+corpseId;
 return {alive:true,runId,elapsed:time/4000,riteElapsed:time/4000,browserNow:time,
  phase:'tracking',paused:false,health:160,grounded:true,climbing:false,
  corpse:{id:corpseId,sourceEnemyId:species,analyzed:action!=='analyze'||complete,flayed:partId!==null||action==='flay'&&complete,erased:false},
  operation:work===null?null:{corpseId,action,elapsed:work,startHealth:160,supportId:null,confirmedDishonor:false},
  timing:{baseSeconds,simulationSeconds:baseSeconds*(partId?1.0325:1),toolCondition:partId?95:100},
  events:[...priorEvents(action),...(complete?[action+':'+corpseId]:[])],
  harvested:complete&&partId?[{id:sourceId+':'+partId,sourceId,speciesId:species,partId,stage:'raw'}]:[],
  inputs:{keyboard:[],touch:[],gamepad:[]},...overrides};
}
function drive(action,observe,{initial=observation(action),onClick=()=>{},clickDelayMs=0}={}){
 let time=0,reads=0,clicks=0;
 const execution=waitForRite({action,corpseId,
  read:async()=>structuredClone(reads++===0?initial:observe(time)),
  start:async()=>{clicks++;time+=clickDelayMs;onClick();},now:()=>time,delay:async milliseconds=>{time+=milliseconds;}});
 return {execution,clicks:()=>clicks,time:()=>time};
}
async function refuses(action,observe,reason,options){
 const driven=drive(action,observe,options);let failure;
 await assert.rejects(driven.execution,error=>{failure=error;return error.riteWaitV112?.reason===reason;});
 assert.equal(failure.riteWaitV112.status,'FAIL');
 assert.ok(failure.riteWaitV112.initial);
 assert.ok(failure.riteWaitV112.final);
 return {driven,diagnostic:failure.riteWaitV112};
}

for(const action of ['analyze','flay','harvest-hide'])test(action+' follows real clocks beyond the old 12-second wall budget and requires its exact receipt',async()=>{
 const {baseSeconds:duration,simulationSeconds}=observation(action).timing;
 const driven=drive(action,time=>observation(action,{time,elapsed:time/20000*simulationSeconds,riteElapsed:time/20000*simulationSeconds,
  work:time<20000?time/20000*duration:null,complete:time>=20000}));
 const diagnostic=await driven.execution;
 assert.equal(diagnostic.status,'PASS');assert.equal(driven.clicks(),1);
 assert.ok(diagnostic.final.wallMs>12000);assert.ok(diagnostic.final.wallMs<45000);
 assert.ok(diagnostic.firstOperation);assert.ok(diagnostic.firstOperation.operation.elapsed<diagnostic.initial.timing.baseSeconds);
 assert.equal(diagnostic.final.operation,null);
 assert.equal(diagnostic.final.events.filter(event=>event===action+':'+corpseId).length,1);
 assert.equal(diagnostic.completionTiming.elapsedSinceInitial,simulationSeconds);
 assert.equal(diagnostic.completionTiming.ritesSinceInitial,simulationSeconds);
 assert.equal(diagnostic.initial.wallMs,0);assert.ok(diagnostic.samples.length<=64);
});

test('a short asynchronous start is observed once and never retried',async()=>{
 const driven=drive('analyze',time=>observation('analyze',{time,work:time<750||time>=6350?null:(time-750)/4000,complete:time>=6350}));
 const diagnostic=await driven.execution;
 assert.equal(diagnostic.status,'PASS');assert.equal(driven.clicks(),1);
 assert.equal(diagnostic.firstOperation.wallMs,750);
 assert.ok(diagnostic.samples.some(sample=>sample.stage==='awaiting-start'&&sample.operation===null));
});

test('an operation disappearing after it was seen is cancellation, without startup grace or a second click',async()=>{
 const {driven,diagnostic}=await refuses('flay',time=>observation('flay',{time,work:time<500?time/1000:null}),
  'operation-cancelled');
 assert.equal(driven.time(),500);assert.equal(driven.clicks(),1);assert.ok(diagnostic.firstOperation);
});

test('an unobserved start is bounded and explicitly remains refusal or possible cancellation, never success',async()=>{
 const {driven,diagnostic}=await refuses('analyze',time=>observation('analyze',{time}),
  'start-not-observed-or-cancelled-before-observation');
 assert.equal(driven.time(),2000);assert.equal(driven.clicks(),1);assert.equal(diagnostic.firstOperation,null);
});

test('each simulation, rites and operation clock independently has a five-second stagnation guard',async()=>{
 for(const [clock,reason] of [['elapsed','simulation-clock-stalled'],['riteElapsed','rite-clock-stalled'],['work','operation-progress-stalled']]){
  const {driven}=await refuses('flay',time=>observation('flay',{time,work:clock==='work'?0:time/12000,
   ...(clock==='work'?{}:{[clock]:0})}),reason);
  assert.equal(driven.time(),5000,clock);
 }
});

test('continuous progress cannot exceed the 45-second wall budget and diagnostics stay bounded',async()=>{
 const {driven,diagnostic}=await refuses('harvest-hide',time=>observation('harvest-hide',{time,work:time/100000}),
  'wall-budget-exhausted');
 assert.equal(driven.time(),45000);assert.equal(diagnostic.samples.length,64);
 assert.ok(diagnostic.trimmedSamples>0);assert.ok(diagnostic.sampleCount>64);
 assert.equal(diagnostic.initial.wallMs,0);assert.equal(diagnostic.finishedWallMs,45000);
 assert.ok(diagnostic.final.wallMs<=45000&&45000-diagnostic.final.wallMs<=diagnostic.pollMs,
  'The last actual observation remains distinct from the final wall deadline');
});

test('pause, death, phase loss, lost support and held inputs fail on observation',async()=>{
 const cases=[
  [{paused:true},'runtime-paused'],[{alive:false},'runtime-ended'],[{health:0},'runtime-ended'],
  [{phase:'finished'},'runtime-ended'],[{phase:'extracting'},'phase-changed'],
  [{health:159},'hunter-damaged'],[{grounded:false},'physical-support-lost'],[{climbing:true},'physical-support-lost'],
  ...['keyboard','touch','gamepad'].map(channel=>[{inputs:{keyboard:[],touch:[],gamepad:[],[channel]:['right']}},'input-held']),
 ];
 for(const [change,reason] of cases){
  const {driven}=await refuses('flay',time=>observation('flay',{time,work:time/1000,...(time>=250?change:{})}),reason);
  assert.equal(driven.time(),250,reason);
 }
});

test('operation, corpse and encounter identities cannot change during the gesture',async()=>{
 for(const change of [{action:'analyze'},{corpseId:'other-prey'},{startHealth:150},{supportId:'other-support'}]){
  await refuses('flay',time=>{const sample=observation('flay',{time,work:time/1000});
   if(time>=250)Object.assign(sample.operation,change);return sample;},'operation-changed');
 }
 await refuses('flay',time=>observation('flay',{time,work:time/1000,runId:time>=250?'another-run':runId}),
  'source-owner-changed');
 await refuses('flay',time=>{const sample=observation('flay',{time,work:time/1000});
  if(time>=250)sample.corpse.sourceEnemyId='another-species';return sample;},'source-owner-changed');
 await refuses('flay',time=>observation('flay',{time,work:time/1000,...(time>=250?{corpse:null}:{})}),
  'physical-source-lost');
});

test('regressing clocks or restarting the same action cannot reset the progress guard',async()=>{
 for(const clock of ['elapsed','riteElapsed','browserNow'])await refuses('flay',time=>{
  const sample=observation('flay',{time,work:time/1000});if(time>=500)sample[clock]=-1;return sample;
 },clock+'-regressed');
 await refuses('flay',time=>observation('flay',{time,work:time>=500?0:time/1000}),'work-clock-regressed');
});

test('completed state and exact receipt must appear together and clear the operation',async()=>{
 await refuses('flay',time=>observation('flay',{time,complete:true,events:priorEvents('flay')}),'result-receipt-mismatch');
 await refuses('flay',time=>observation('flay',{time,events:[...priorEvents('flay'),'flay:'+corpseId]}),'result-receipt-mismatch');
 await refuses('flay',time=>observation('flay',{time,complete:true,events:[...priorEvents('flay'),'flay:'+corpseId,'flay:'+corpseId]}),
  'duplicate-completion-receipt');
 await refuses('flay',time=>observation('flay',{time,complete:true,work:.5}),'completed-operation-still-active');
 await refuses('flay',time=>observation('flay',{time,work:3.2}),'completion-threshold-without-result');
});

test('harvest verifies the physical source, part, raw stage and single added specimen',async()=>{
 for(const change of [{sourceId:'other-owner:real-prey'},{speciesId:'other-species'},{partId:'bone'},{stage:'mounted'}])
  await refuses('harvest-hide',time=>{const sample=observation('harvest-hide',{time,complete:true});
   Object.assign(sample.harvested[0],change);return sample;},'physical-specimen-mismatch');
 await refuses('harvest-hide',time=>{const sample=observation('harvest-hide',{time,complete:true});
  sample.harvested.push({...sample.harvested[0]});return sample;},'physical-specimen-mismatch');
});

test('a wrong or premature reward cannot substitute for the target receipt',async()=>{
 await refuses('flay',time=>observation('flay',{time,work:.5,events:[...priorEvents('flay'),'flay:other-prey']}),
  'unexpected-reward-before-completion');
 await refuses('flay',time=>observation('flay',{time,complete:true,events:['flay:'+corpseId]}),'receipt-history-changed');
});

test('pre-existing completion is rejected before any click',async()=>{
 const {driven}=await refuses('flay',()=>null,'receipt-already-present',{initial:observation('flay',{complete:true})});
 assert.equal(driven.clicks(),0);
});

test('exact completion between reads requires a real native-duration jump without inventing an operation observation',async()=>{
 const diagnostic=await drive('analyze',time=>observation('analyze',{time,complete:true}),{clickDelayMs:5600}).execution;
 assert.equal(diagnostic.status,'PASS');assert.equal(diagnostic.completedWithoutOperationSample,true);
 assert.equal(diagnostic.firstOperation,null);assert.equal(diagnostic.final.events[0],'analyze:'+corpseId);
 assert.equal(diagnostic.completionTiming.elapsedSinceInitial,1.4);
 assert.equal(diagnostic.completionTiming.ritesSinceInitial,1.4);
 assert.equal(diagnostic.final.wallMs,5600);
});

test('unchanged or insufficient native clocks cannot certify a receipt and result',async()=>{
 for(const [elapsed,riteElapsed] of [[0,0],[1.4,0],[0,1.4],[1.399,1.4],[1.4,1.399]]){
  const {diagnostic}=await refuses('analyze',time=>observation('analyze',{time,complete:true,elapsed,riteElapsed}),
   'native-duration-not-covered');
  assert.equal(diagnostic.completionTiming.elapsedSinceInitial,elapsed);
  assert.equal(diagnostic.completionTiming.ritesSinceInitial,riteElapsed);
 }
});

test('completion must cover the tool-adjusted native duration rather than its shorter base duration',async()=>{
 const {diagnostic}=await refuses('harvest-hide',time=>observation('harvest-hide',{time,complete:true,elapsed:3.8,riteElapsed:3.8}),
  'native-duration-not-covered');
 assert.equal(diagnostic.completionTiming.simulationSeconds,3.8*1.0325);
});

test('idle time cannot pay for the remaining work after an operation was observed',async()=>{
 const {diagnostic}=await refuses('flay',time=>observation('flay',{time,work:time<13000?.5:null,complete:time>=13000}),
  'remaining-work-duration-not-covered',{clickDelayMs:12000});
 assert.ok(diagnostic.completionTiming.elapsedSinceInitial>=3.2);
 assert.ok(diagnostic.completionTiming.ritesSinceInitial>=3.2);
 assert.equal(diagnostic.completionTiming.remainingSimulationSeconds,2.7);
 assert.equal(diagnostic.completionTiming.elapsedSincePrevious,.0625);
});

test('the completion tolerance only absorbs sub-microsecond floating-point differences',async()=>{
 const diagnostic=await drive('analyze',time=>observation('analyze',{time,complete:true,
  elapsed:1.4-1e-8,riteElapsed:1.4-1e-8}),{clickDelayMs:5600}).execution;
 assert.equal(diagnostic.status,'PASS');assert.equal(diagnostic.durationToleranceSeconds,1e-6);
 await refuses('analyze',time=>observation('analyze',{time,complete:true,elapsed:1.4-2e-6,riteElapsed:1.4}),
  'native-duration-not-covered',{clickDelayMs:5600});
});


// Explicit boundary observations for the two native methods. The selected
// method changes real simulation time; operation.elapsed still uses base work.
function methodObservation(action,method,simulationSeconds,options={}){
 const sample=observation(action,options);
 sample.timing={...sample.timing,simulationSeconds,methodV281:method};
 if(sample.operation)Object.assign(sample.operation,{methodV281:method,techniqueV281:(action==='flay'?'flay':'hide')+'-'+method+'-0'});
 if(action==='flay'&&sample.corpse.flayed)sample.corpse.flayMethodV281=method;
 for(const specimen of sample.harvested)specimen.methodV281=method;
 return sample;
}
const methodDurations=[
 ['flay','quick',1.984],['flay','careful',5.44],
 ['harvest-hide','quick',2.43257],['harvest-hide','careful',6.66995],
];
for(const [action,method,simulationSeconds]of methodDurations)test(action+' '+method+' preserves base-work progress and checks the selected simulation duration',async()=>{
 const initial=methodObservation(action,method,simulationSeconds),baseSeconds=initial.timing.baseSeconds;
 const diagnostic=await drive(action,time=>methodObservation(action,method,simulationSeconds,{
  time,elapsed:time/20000*simulationSeconds,riteElapsed:time/20000*simulationSeconds,
  work:time<20000?time/20000*baseSeconds:null,complete:time>=20000,
 }),{initial}).execution;
 assert.equal(diagnostic.status,'PASS');
 assert.equal(diagnostic.initial.timing.baseSeconds,baseSeconds);
 assert.equal(diagnostic.firstOperation.operation.methodV281,method);
 assert.equal(diagnostic.completionTiming.simulationSeconds,simulationSeconds);
 assert.equal(diagnostic.final.events.filter(event=>event===action+':'+corpseId).length,1);
});

test('a selected method or its technique cannot change during native work',async()=>{
 const initial=methodObservation('flay','quick',1.984);
 await refuses('flay',time=>{
  const sample=methodObservation('flay','quick',1.984,{time,work:time/1000});
  if(time>=250)sample.operation.methodV281='careful';return sample;
 },'operation-method-changed',{initial});
 await refuses('flay',time=>{
  const sample=methodObservation('flay','quick',1.984,{time,work:time/1000});
  if(time>=250)sample.operation.techniqueV281='flay-quick-1';return sample;
 },'operation-changed',{initial});
});

test('completion without an operation sample must still carry the publicly selected method',async()=>{
 for(const [action,reason]of [['flay','completed-method-mismatch'],['harvest-hide','physical-specimen-mismatch']]){
  const initial=methodObservation(action,'quick',1.984);
  await refuses(action,time=>{
   const sample=methodObservation(action,'quick',1.984,{time,complete:true,elapsed:2,riteElapsed:2});
   if(action==='flay')sample.corpse.flayMethodV281='careful';else sample.harvested[0].methodV281='careful';
   return sample;
  },reason,{initial,clickDelayMs:8000});
 }
});

test('quick and careful completion both retain the strict native-duration floor',async()=>{
 for(const [method,simulationSeconds]of [['quick',1.984],['careful',5.44]]){
  const initial=methodObservation('flay',method,simulationSeconds);
  await refuses('flay',time=>methodObservation('flay',method,simulationSeconds,{
   time,complete:true,elapsed:simulationSeconds-2e-6,riteElapsed:simulationSeconds,
  }),'native-duration-not-covered',{initial,clickDelayMs:8000});
 }
});
