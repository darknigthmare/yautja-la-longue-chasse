import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {productionBuildStepsV94,runProductionBuildV94 as runNativeProductionBuildV94,probeProductionMemoryV94,nextOldSpaceCapV94,typecheckOldSpaceCapV94,typecheckEnvV94} from '../scripts/build-production-v94.mjs';
const root='/tmp/yautja-fixture', nextCli='/tmp/yautja-fixture/node_modules/next/dist/bin/next';
const memoryFixture=Object.freeze({nodeVersion:'v24.fixture',heapLimitMiB:2240,totalMemoryMiB:8192,constrainedMemoryMiB:8192,availableMemoryMiB:6000});
const separateTypecheckIds=Object.freeze(['typegen','typecheck']);
const tscCli=root+'/node_modules/typescript/bin/tsc';
/** The eight historical stages; the separate TypeScript stages are asserted by their own tests below. */
const coreSteps=()=>productionBuildStepsV94(root,nextCli).filter(step=>!separateTypecheckIds.includes(step.id));
const isSeparateTypecheck=args=>args?.[1]==='typegen'||args?.[0]===tscCli;
/** Records the separate TypeScript stages apart, and removes the marker that only `next build` receives,
 * so the historical assertions keep describing the eight original stages. */
const runProductionBuildV94=options=>{
 const separate=[];
 const spawn=options?.spawn?(command,args,spawnOptions)=>{
  if(isSeparateTypecheck(args)){separate.push({command,args,options:spawnOptions});return {status:0};}
  if(args?.includes(nextCli)&&args?.includes('build')){
   assert.equal(spawnOptions.env.YAUTJA_TYPECHECK_V94,'separate-step');
   const env={...spawnOptions.env};delete env.YAUTJA_TYPECHECK_V94;
   return options.spawn(command,args,{...spawnOptions,env});
  }
  return options.spawn(command,args,spawnOptions);
 }:undefined;
 return runNativeProductionBuildV94({execArgv:[],probeMemory:()=>memoryFixture,...options,...(spawn?{spawn}:{})});
};
test('production retains all existing verification and guarded packaging stages',()=>{
 const steps=productionBuildStepsV94(root,nextCli);
 assert.deepEqual(steps.map(s=>s.id),['native-git','dlc','audio','pit-dlc','next','typegen','typecheck','pit-css','native-origin','static-output']);
 assert.deepEqual(steps[3].args,[root+'/scripts/prepare-pit-dlc-web.mjs']);
 assert.deepEqual(steps[4].args,[nextCli,'build','--webpack']);assert.ok(steps.every(s=>s.command===process.execPath));
});
test('success runs the native Git preflight and all seven subsequent stages without a shell',()=>{
 const calls=[];const result=runProductionBuildV94({root,nextCli,log:()=>{},spawn:(command,args,options)=>{calls.push({command,args,options});return {status:0};}});
 assert.equal(result.ok,true);assert.equal(calls.length,8);assert.ok(calls.every(c=>c.options.cwd===root&&c.options.shell===false));
});
test('only the Next stage receives the default module-task limit and the parent environment is preserved',()=>{
 const env=Object.freeze({NODE_OPTIONS:'--max-old-space-size=6144',YAUTJA_PIPELINE_SENTINEL:'preserved'});
 const before={...env},calls=[];
 const result=runProductionBuildV94({root,nextCli,env,log:()=>{},spawn:(command,args,options)=>{calls.push({command,args,options});return {status:0};}});
 assert.equal(result.ok,true);assert.equal(calls.length,8);
 for(const [index,step] of coreSteps().entries()){
  const call=calls[index];
  assert.equal(call.command,step.command);assert.deepEqual(call.args,step.args);
  assert.deepEqual(call.options.env,step.id==='next'?{...before,NEXT_WEBPACK_PARALLELISM:'2',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1'}:before);
  if(step.id==='next')assert.notEqual(call.options.env,env);
  else assert.equal(call.options.env,env);
 }
 assert.deepEqual(env,before);assert.equal(Object.hasOwn(env,'NEXT_WEBPACK_PARALLELISM'),false);
});
test('only Next receives a conditional 4 GiB old-space cap when its actual probe lowers the heap limit',()=>{
 const env=Object.freeze({NODE_OPTIONS:'--trace-warnings',YAUTJA_PIPELINE_SENTINEL:'not-logged'}),calls=[],probes=[],logs=[];
 const result=runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
  probeMemory:(childEnv,args)=>{probes.push({env:childEnv,args});return {...memoryFixture,heapLimitMiB:probes.length===1?6336:4288};},
  spawn:(command,args,options)=>{calls.push({command,args,options});return {status:0};}});
 assert.equal(result.ok,true);assert.equal(calls.length,8);assert.equal(probes.length,2);
 for(const [index,step] of coreSteps().entries()){
  assert.equal(calls[index].command,step.command);assert.deepEqual(calls[index].args,step.args);
  if(step.id==='next')assert.deepEqual(calls[index].options.env,{...env,NEXT_WEBPACK_PARALLELISM:'2',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1',NODE_OPTIONS:'--trace-warnings --max-old-space-size=4096'});
  else assert.equal(calls[index].options.env,env);
 }
 assert.equal(env.NODE_OPTIONS,'--trace-warnings');assert.equal(Object.hasOwn(env,'NEXT_WEBPACK_PARALLELISM'),false);
 assert.match(logs.join('\n'),/conditional-old-space-4096/);assert.match(logs.join('\n'),/"heapLimitMiB":6336/);
 assert.match(logs.join('\n'),/"heapLimitMiB":4288/);assert.doesNotMatch(logs.join('\n'),/not-logged|--trace-warnings/);
});
test('a lower native heap is never raised to the proposed 4 GiB old-space budget',()=>{
 for(const heapLimitMiB of [1024,2240,4096]){
  let probes=0;const calls=[];
  const result=runProductionBuildV94({root,nextCli,env:{},log:()=>{},
   probeMemory:()=>{probes++;return {...memoryFixture,heapLimitMiB};},
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(probes,1);assert.equal(calls.length,8);
  assert.ok(calls.every(call=>!Object.hasOwn(call.env,'NODE_OPTIONS')));
 }
});
test('the old-space cap follows the measured memory: 6144 MiB from 12 GiB, a smaller container limit wins',()=>{
 assert.equal(nextOldSpaceCapV94({totalMemoryMiB:8192,constrainedMemoryMiB:8192}),4096);
 assert.equal(nextOldSpaceCapV94({totalMemoryMiB:16384,constrainedMemoryMiB:0}),6144);
 assert.equal(nextOldSpaceCapV94({totalMemoryMiB:12288,constrainedMemoryMiB:0}),6144);
 assert.equal(nextOldSpaceCapV94({totalMemoryMiB:12287,constrainedMemoryMiB:0}),4096);
 assert.equal(nextOldSpaceCapV94({totalMemoryMiB:16384,constrainedMemoryMiB:8192}),4096,'a container of 8 GiB on a large host');
 assert.equal(nextOldSpaceCapV94({totalMemoryMiB:16384,constrainedMemoryMiB:1e9}),6144,'an unbounded constraint is ignored');
 assert.equal(nextOldSpaceCapV94(null),4096);
});
const runner16=Object.freeze({...memoryFixture,totalMemoryMiB:16384,constrainedMemoryMiB:0});
test('on a 16 GiB runner the native heap is raised to 6144 MiB only when a second probe proves it',()=>{
 const env=Object.freeze({NODE_OPTIONS:'--trace-warnings'}),calls=[],logs=[];let probes=0;
 const result=runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
  probeMemory:(childEnv)=>{probes++;return {...runner16,heapLimitMiB:/max-old-space-size=6144/.test(childEnv.NODE_OPTIONS??'')?6192:4144};},
  spawn:(_command,args,options)=>{calls.push({args,options});return {status:0};}});
 assert.equal(result.ok,true);assert.equal(probes,2);assert.equal(calls.length,8);
 assert.equal(calls[4].options.env.NODE_OPTIONS,'--trace-warnings --max-old-space-size=6144');
 assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.options.env===env));
 assert.match(logs.join('\n'),/conditional-old-space-6144-raised/);
});
test('on a 16 GiB runner an explicit 8192 MiB heap is brought down to 6144 MiB, and a probe that does not rise keeps the native heap',()=>{
 let probes=0;const calls=[],logs=[];
 assert.equal(runProductionBuildV94({root,nextCli,env:{NODE_OPTIONS:'--max-old-space-size=8192'},log:line=>logs.push(line),
  probeMemory:()=>({...runner16,heapLimitMiB:++probes===1?8240:6192}),
  spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}}).ok,true);
 assert.equal(probes,2);assert.equal(calls[4].env.NODE_OPTIONS,'--max-old-space-size=6144');
 assert.match(logs.join('\n'),/conditional-old-space-6144-replaced-explicit/);
 for(const candidate of [null,{...runner16,heapLimitMiB:4144},{...runner16,heapLimitMiB:4000}]){
  let count=0;const seen=[];
  assert.equal(runProductionBuildV94({root,nextCli,env:{},log:()=>{},probeMemory:()=>++count===1?{...runner16,heapLimitMiB:4144}:candidate,
   spawn:(_command,_args,options)=>{seen.push(options);return {status:0};}}).ok,true);
  assert.equal(count,2);assert.ok(seen.every(call=>!Object.hasOwn(call.env,'NODE_OPTIONS')),'native heap kept');
 }
 // An explicit lower budget is never raised, even on a large runner.
 let low=0;const kept=[];
 assert.equal(runProductionBuildV94({root,nextCli,env:{NODE_OPTIONS:'--max-old-space-size=2048'},log:()=>{},probeMemory:()=>{low++;return {...runner16,heapLimitMiB:2096};},
  spawn:(_command,_args,options)=>{kept.push(options);return {status:0};}}).ok,true);
 assert.equal(low,1);assert.equal(kept[4].env.NODE_OPTIONS,'--max-old-space-size=2048');
});
test('a non-reducing or unavailable candidate probe preserves the original heap policy and all stages',()=>{
 for(const candidate of [null,{...memoryFixture,heapLimitMiB:6144},{...memoryFixture,heapLimitMiB:6400}]){
  let probes=0;const calls=[],env=Object.freeze({NODE_OPTIONS:'--trace-warnings'});
  const result=runProductionBuildV94({root,nextCli,env,log:()=>{},
   probeMemory:()=>++probes===1?{...memoryFixture,heapLimitMiB:6144}:candidate,
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(probes,2);assert.equal(calls.length,8);
  assert.ok(calls.every(call=>call.env.NODE_OPTIONS===env.NODE_OPTIONS));
 }
 let probes=0;const calls=[];
 assert.equal(runProductionBuildV94({root,nextCli,env:{},log:()=>{},probeMemory:()=>{probes++;return null;},
  spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}}).ok,true);
 assert.equal(probes,1);assert.equal(calls.length,8);assert.ok(calls.every(call=>!Object.hasOwn(call.env,'NODE_OPTIONS')));
});
test('high explicit limits, aliases, quoted values and percentages are replaced only after a reducing probe',()=>{
 for(const option of ['--max-old-space-size=8192','--max-old-space-size 8192','--max_old_space_size=8192',
  '--max-old-space-size="8192"','"--max-old-space-size=8192"','"--max_old_space_size" "8192"','--max-old-space-size-percentage=70',
  '--max_old_space_size_percentage=70','--max-heap-size=8192','--max_heap_size 8192','--max-semi-space-size=128',
  '--max-old-space-size=6144 --max_old_space_size 8192 --max-old-space-size-percentage=90']){
  const env=Object.freeze({NODE_OPTIONS:`--trace-warnings ${option}`}),calls=[];let probes=0;
  assert.equal(runProductionBuildV94({root,nextCli,env,log:()=>{},
   probeMemory:()=>({...memoryFixture,heapLimitMiB:++probes===1?8384:4288}),
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}}).ok,true);
  assert.equal(probes,2,option);assert.equal(calls.length,8,option);
  for(const [index,step] of coreSteps().entries())
   assert.equal(calls[index].env.NODE_OPTIONS,step.id==='next'?'--trace-warnings --max-old-space-size=4096':env.NODE_OPTIONS,option);
 }
});
test('low explicit heap budgets are preserved and a failed candidate cannot discard an existing CLI limit',()=>{
 for(const candidate of [null,{...memoryFixture,heapLimitMiB:8384},{...memoryFixture,heapLimitMiB:8448}]){
  const env=Object.freeze({NODE_OPTIONS:'--trace-warnings --max-old-space-size=8192'}),calls=[];let probes=0;
  assert.equal(runProductionBuildV94({root,nextCli,env,execArgv:['--max_old_space_size','8192'],log:()=>{},
   probeMemory:()=>++probes===2?candidate:{...memoryFixture,heapLimitMiB:8384},
   spawn:(_command,args,options)=>{calls.push({args,options});return {status:0};}}).ok,true);
  assert.equal(probes,3);assert.equal(calls.length,8);
  assert.ok(calls.every(call=>call.options.env.NODE_OPTIONS===env.NODE_OPTIONS));
  assert.deepEqual(calls[4].args,[nextCli,'build','--webpack']);
 }
 const env=Object.freeze({NODE_OPTIONS:'--max-old-space-size="768" --trace-warnings'}),calls=[];let probes=0;
 runProductionBuildV94({root,nextCli,env,log:()=>{},probeMemory:()=>{probes++;return {...memoryFixture,heapLimitMiB:960};},
  spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
 assert.equal(probes,2);assert.equal(calls[4].env.NODE_OPTIONS,'--trace-warnings --max-old-space-size=768');
 assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.env===env));
});
test('only high parent CLI memory arguments are replaced, and unrelated CLI flags never enter Next',()=>{
 for(const memoryArgs of [['--max-old-space-size=8192'],['--max_old_space_size','8192'],
  ['--max-old-space-size-percentage=70'],['--max-heap-size','8192']]){
  for(const high of [false,true]){
  const calls=[],env=Object.freeze({NODE_OPTIONS:'--trace-warnings'});let probes=0;
  assert.equal(runProductionBuildV94({root,nextCli,env,execArgv:['--test',...memoryArgs],log:()=>{},
   probeMemory:(_env,args)=>{probes++;assert.deepEqual(args,probes===1?memoryArgs:[]);return {...memoryFixture,heapLimitMiB:high?(probes===1?8384:4288):2240};},
   spawn:(command,args,options)=>{calls.push({command,args,options});return {status:0};}}).ok,true);
  assert.equal(probes,2);assert.equal(calls.length,8);
  for(const [index,step] of coreSteps().entries()){
   assert.deepEqual(calls[index].args,step.args);
   const memoryOption=high?'--max-old-space-size=4096':memoryArgs.join('=').replaceAll('_','-');
   assert.equal(calls[index].options.env.NODE_OPTIONS,step.id==='next'?`--trace-warnings ${memoryOption}`:env.NODE_OPTIONS);
  }
  }
 }
});
test('rewriting memory options preserves quoted non-memory values and never rewrites malformed quotes',()=>{
 const kept='--trace-warnings --require "/tmp/a path/with \\\"quotes\\\" and \\\\slashes.cjs" --title="--max-old-space-size=8192" --conditions="--max-old-space-size-percentage=70"';
 const env=Object.freeze({NODE_OPTIONS:`${kept} --max_old_space_size "8192"`}),calls=[];let probes=0;
 runProductionBuildV94({root,nextCli,env,log:()=>{},probeMemory:()=>({...memoryFixture,heapLimitMiB:++probes===1?8384:4288}),
  spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
 assert.equal(probes,2);assert.equal(calls[4].env.NODE_OPTIONS,`${kept} --max-old-space-size=4096`);
 for(const nodeOptions of ['--require "unterminated --max-old-space-size=8192','--require "trailing\\']){
  let attempted=0;const seen=[];
  runProductionBuildV94({root,nextCli,env:{NODE_OPTIONS:nodeOptions},log:()=>{},probeMemory:()=>{attempted++;return {...memoryFixture,heapLimitMiB:8384};},
   spawn:(_command,_args,options)=>{seen.push(options);return {status:0};}});
  assert.equal(attempted,1);assert.ok(seen.every(call=>call.env.NODE_OPTIONS===nodeOptions));
 }
});
test('an unverified Worker memory harmonization fails before the Next compiler is launched',()=>{
 for(const [baseline,normalized] of [[{...memoryFixture,heapLimitMiB:960},null],[{...memoryFixture,heapLimitMiB:960},{...memoryFixture,heapLimitMiB:8384}],[null,null]]){
  let probes=0;const calls=[],logs=[];
  const result=runProductionBuildV94({root,nextCli,env:{NODE_OPTIONS:'--max-old-space-size=8192'},execArgv:['--max-old-space-size=768'],
   log:line=>logs.push(line),probeMemory:()=>++probes===1?baseline:normalized,
   spawn:(_command,args)=>{calls.push(args);return {status:0};}});
  assert.deepEqual(result,{ok:false,step:'next',exitCode:1});assert.equal(calls.length,4);assert.equal(probes,baseline?2:1);
  assert.match(logs.join('\n'),/worker-memory-policy-unverified/);assert.ok(calls.every(args=>!args.includes(nextCli)));
 }
});
test('the small native Node probe reports the effective heap without allocating a build workload',()=>{
 const memory=probeProductionMemoryV94({...process.env,NODE_OPTIONS:'--max-old-space-size=768'});
 assert.equal(memory.nodeVersion,process.version);assert.ok(memory.heapLimitMiB>=768&&memory.heapLimitMiB<1536);
 assert.ok(memory.totalMemoryMiB>0);assert.ok(memory.availableMemoryMiB>=0);assert.ok(memory.constrainedMemoryMiB>=0);
 assert.equal(probeProductionMemoryV94({},[],()=>({status:null,signal:'SIGKILL'})),null);
 assert.equal(probeProductionMemoryV94({},[],()=>({status:0,stdout:'not a memory record'})),null);
});
test('an explicitly configured module-task limit remains intact for every production stage',()=>{
 for(const parallelism of ['1','2','3','4']){
  const env=Object.freeze({NEXT_WEBPACK_PARALLELISM:parallelism,NODE_OPTIONS:'--trace-warnings'}),calls=[];
  const result=runProductionBuildV94({root,nextCli,env,log:()=>{},spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(calls.length,8);
  assert.ok(calls.every(options=>options.env.NEXT_WEBPACK_PARALLELISM===parallelism));
  assert.ok(calls.every(options=>options.env.NODE_OPTIONS==='--trace-warnings'));
  assert.deepEqual(env,{NEXT_WEBPACK_PARALLELISM:parallelism,NODE_OPTIONS:'--trace-warnings'});
 }
});
test('invalid or excessive module-task overrides are replaced only for Next and raw values are not logged',()=>{
 for(const parallelism of ['0','-1','2.5','12','100','Infinity','', 'private-invalid-value']){
  const env=Object.freeze({NEXT_WEBPACK_PARALLELISM:parallelism}),calls=[],logs=[];
  assert.equal(runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}}).ok,true);
  assert.equal(calls[4].env.NEXT_WEBPACK_PARALLELISM,'2');
  assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.env===env));
  assert.match(logs.join('\n'),/Webpack : 2 \(invalid-module-limit-replaced\)/);
  assert.doesNotMatch(logs.join('\n'),/private-invalid-value/);
 }
});
test('native minification concurrency is bounded without changing earlier or later build stages',()=>{
 for(const [configured,expected] of [[undefined,'1'],['1','1'],['2','2'],['4','1'],['0','1'],['private-invalid-value','1']]){
  const env=Object.freeze(configured===undefined?{}:{UV_THREADPOOL_SIZE:configured}),calls=[],logs=[];
  const result=runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(calls.length,8);
  assert.equal(calls[4].env.UV_THREADPOOL_SIZE,expected);
  assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.env===env));
  assert.equal(env.UV_THREADPOOL_SIZE,configured);
  assert.doesNotMatch(logs.join('\n'),/private-invalid-value/);
 }
});
test('Rayon is bounded independently of libuv and does not change any other production stage',()=>{
 for(const [configured,expected] of [[undefined,'1'],['1','1'],['2','2'],['4','1'],['0','1'],['-1','1'],['1.5','1'],['','1'],['private-invalid-value','1']]){
  const env=Object.freeze({UV_THREADPOOL_SIZE:'2',...(configured===undefined?{}:{RAYON_NUM_THREADS:configured})}),calls=[],logs=[];
  const result=runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(calls.length,8);
  assert.equal(calls[4].env.RAYON_NUM_THREADS,expected);assert.equal(calls[4].env.UV_THREADPOOL_SIZE,'2');
  assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.env===env));
  assert.equal(env.RAYON_NUM_THREADS,configured);
  assert.match(logs.join('\n'),new RegExp(`Threads Rayon SWC/Tailwind : ${expected} \\(`));
  assert.doesNotMatch(logs.join('\n'),/private-invalid-value/);
 }
});
for(let failed=0;failed<8;failed++)test(`production is fail-fast at stage ${failed+1}`,()=>{
 let calls=0;const result=runProductionBuildV94({root,nextCli,log:()=>{},spawn:()=>({status:calls++===failed?7:0})});
 assert.equal(result.ok,false);assert.equal(result.exitCode,7);assert.equal(calls,failed+1);
});
test('process spawn errors fail rather than reporting a successful build',()=>{
 const result=runProductionBuildV94({root,nextCli,log:()=>{},spawn:()=>({error:new Error('ENOENT'),status:null})});assert.equal(result.ok,false);assert.equal(result.exitCode,1);
});
test('a killed build is an error even without an exit status',()=>{
 const result=runProductionBuildV94({root,nextCli,log:()=>{},spawn:()=>({signal:'SIGTERM',status:null})});assert.equal(result.ok,false);assert.equal(result.exitCode,1);
});
test('npm production and Vercel invoke the very same checked pipeline',()=>{
 const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 const vercel=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
 assert.equal(pkg.scripts['build:production'],'node scripts/build-production-v94.mjs');assert.equal(vercel.buildCommand,pkg.scripts['build:production']);
 assert.match(pkg.scripts['qa:production'],/npm run test:audit:v94/);assert.match(pkg.scripts['qa:production'],/npm run build:production/);
 assert.match(pkg.scripts['qa:production'],/npm run typecheck/);assert.match(pkg.scripts['qa:production'],/npm run qa:next-production/);
});

// Use Git's ignore-pattern engine in a private fixture, not an exact-line
// assertion: a later exclusion must not silently undo an earlier exception.
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,relative} from 'node:path';
import {spawnSync} from 'node:child_process';
test('the installed native Next webpack worker inherits the configured heap limit',()=>{
 const dir=mkdtempSync(join(tmpdir(),'yautja-next-memory-'));
 try {
  const workerFile=join(dir,'memory-worker.cjs'),entryFile=join(dir,'memory-entry.cjs');
  const workerClass=createRequire(import.meta.url).resolve('next/dist/lib/worker.js');
  writeFileSync(workerFile,"exports.memory=()=>({nodeVersion:process.version,heapLimitMiB:require('node:v8').getHeapStatistics().heap_size_limit/1048576});\n");
  writeFileSync(entryFile,`const {Worker}=require(${JSON.stringify(workerClass)});(async()=>{const worker=new Worker(${JSON.stringify(workerFile)},{exposedMethods:['memory'],isolatedMemory:false,numWorkers:1,maxRetries:0,debuggerPortOffset:-1});try{console.log(JSON.stringify(await worker.memory()));}finally{await worker.end();}})().catch(error=>{console.error(error);process.exitCode=1;});\n`);
  const env={...process.env,NODE_OPTIONS:'--max-old-space-size=768'};
  const expected=probeProductionMemoryV94(env);
  const result=spawnSync(process.execPath,[entryFile],{env,encoding:'utf8',timeout:10000});
  assert.equal(result.status,0,result.error?.message??result.stderr);
  const observed=JSON.parse(result.stdout.trim());
  assert.equal(observed.nodeVersion,expected.nodeVersion);assert.equal(observed.heapLimitMiB,expected.heapLimitMiB);
  const compilation=readFileSync(createRequire(import.meta.url).resolve('next/dist/build/webpack-build/index.js'),'utf8');
  assert.match(compilation,/isolatedMemory:\s*false/);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
test('the real pipeline probes and Next worker agree after replacing external memory flags without losing preloads',t=>{
 const dir=mkdtempSync(join(tmpdir(),'yautja-next-budget-'));
 try {
  const workerFile=join(dir,'memory-worker.cjs'),entryFile=join(dir,'memory-entry.cjs');
  const preloadFile=join(dir,'preload with "quotes" and \\slash.cjs');
  const workerClass=createRequire(import.meta.url).resolve('next/dist/lib/worker.js');
  writeFileSync(preloadFile,"globalThis.YAUTJA_MEMORY_PRELOAD_V94='native-preload';\n");
  writeFileSync(workerFile,"exports.memory=()=>({nodeVersion:process.version,heapLimitMiB:require('node:v8').getHeapStatistics().heap_size_limit/1048576,preload:globalThis.YAUTJA_MEMORY_PRELOAD_V94,nativePool:process.env.UV_THREADPOOL_SIZE,rayonPool:process.env.RAYON_NUM_THREADS});\n");
  writeFileSync(entryFile,`const {Worker}=require(${JSON.stringify(workerClass)});(async()=>{const worker=new Worker(${JSON.stringify(workerFile)},{exposedMethods:['memory'],isolatedMemory:false,numWorkers:1,maxRetries:0,debuggerPortOffset:-1});try{console.log(JSON.stringify(await worker.memory()));}finally{await worker.end();}})().catch(error=>{console.error(error);process.exitCode=1;});\n`);
  const preloadOptions=`--trace-warnings --require ${JSON.stringify(preloadFile)}`;
  for(const fixture of [
   {name:'external NODE_OPTIONS',options:'--max_old_space_size="8192"',args:[]},
   {name:'percentage and CLI',options:'--max-old-space-size-percentage=90',args:['--max-old-space-size=8192']},
   {name:'boolean alias and percentage',retained:'--experimental-strip-types',options:'--max-old-space-size-percentage=90',args:[]},
   {name:'external CLI',options:'',args:['--max_old_space_size=8192']},
   {name:'low CLI and high environment',options:'--max-old-space-size=8192',args:['--max-old-space-size=768'],selectedMemory:'--max-old-space-size=768'},
   {name:'duplicate memory aliases',options:'--max_old_space_size=8192 --max-old-space-size=768 --max_old_space_size=512',args:[],selectedMemory:'--max-old-space-size=512'},
   {name:'native default',options:'',args:[]},
  ]){
   const retained=[preloadOptions,fixture.retained].filter(Boolean).join(' ');
   const env=Object.freeze({...process.env,NODE_OPTIONS:[retained,fixture.options].filter(Boolean).join(' ')}),calls=[],probes=[];
   let observed;
   const result=runNativeProductionBuildV94({root,nextCli,env,execArgv:['--test',...fixture.args],log:()=>{},
    probeMemory:(childEnv,args)=>{const memory=probeProductionMemoryV94(childEnv,args);probes.push(memory);return memory;},
    spawn:(command,args,options)=>{
     if(isSeparateTypecheck(args))return {status:0};
     calls.push({args,options});
     const nextIndex=args.indexOf(nextCli);
     if(nextIndex<0)return {status:0};
     const child=spawnSync(command,[...args.slice(0,nextIndex),entryFile],{cwd:dir,env:options.env,encoding:'utf8',timeout:10000});
     assert.equal(child.status,0,child.error?.message??child.stderr);
     observed=JSON.parse(child.stdout.trim());return child;
    }});
   assert.equal(result.ok,true);assert.equal(calls.length,8);assert.ok(probes[0]);
   // The cap of this machine, as the pipeline computes it from its own probe.
   const cap=nextOldSpaceCapV94(probes[0]);
   const reduced=probes.length===2&&probes[1]?.heapLimitMiB<probes[0].heapLimitMiB;
   const raised=fixture.name==='native default'&&probes.length===2&&probes[1]?.heapLimitMiB>probes[0].heapLimitMiB;
   if(fixture.name!=='native default'&&!fixture.selectedMemory)assert.equal(reduced,true,fixture.name);
   if(fixture.selectedMemory)assert.equal(reduced,false,fixture.name);
   if(fixture.name==='native default'&&probes[0].heapLimitMiB<=cap&&cap===4096)assert.equal(probes.length,1);
   if(fixture.name==='native default'&&probes[0].heapLimitMiB<cap&&cap>4096)assert.equal(raised,true,'native heap raised to '+cap);
   assert.equal(observed.heapLimitMiB,(reduced||raised?probes[1]:probes[0]).heapLimitMiB);
   assert.equal(observed.nodeVersion,process.version);assert.equal(observed.preload,'native-preload');
   assert.equal(observed.nativePool,'1');assert.equal(observed.rayonPool,'1');
   const selectedMemory=reduced||raised?`--max-old-space-size=${cap}`:fixture.selectedMemory;
   assert.equal(calls[4].options.env.NODE_OPTIONS,selectedMemory?`${retained} ${selectedMemory}`:env.NODE_OPTIONS);
   assert.deepEqual(calls[4].args,[nextCli,'build','--webpack']);
   assert.equal(calls[4].options.env.YAUTJA_TYPECHECK_V94,'separate-step');
   assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.options.env===env));
   t.diagnostic(`${fixture.name}: baseline ${probes[0].heapLimitMiB} MiB; Next worker ${observed.heapLimitMiB} MiB; preload preserved`);
  }
 } finally {rmSync(dir,{recursive:true,force:true});}
});
function withDeploymentIgnore(inspect) {
 const dir=mkdtempSync(join(tmpdir(),'yautja-deployment-ignore-'));
 try {
  writeFileSync(join(dir,'.gitignore'),readFileSync(new URL('../.vercelignore',import.meta.url),'utf8'));
  const init=spawnSync('git',['-c','core.hooksPath=/dev/null','init','--quiet',dir],{encoding:'utf8'});
  assert.equal(init.status,0,init.error?.message??init.stderr);
  const ignored=file=>{
   const result=spawnSync('git',['-c','core.excludesFile=/dev/null','-C',dir,'check-ignore','--no-index','--quiet','--',file],{encoding:'utf8'});
   assert.ok(result.status===0||result.status===1,result.error?.message??result.stderr);
   return result.status===0;
  };
  inspect(ignored);
 } finally {rmSync(dir,{recursive:true,force:true});}
}
test('Vercel packaging includes the shared orchestrator and every local build stage',()=>{
 withDeploymentIgnore(ignored=>{
  assert.equal(ignored('scripts/native-asset-origin-v1.mjs'),false,'Required native provenance helper is excluded');
  assert.equal(ignored('scripts/native-asset-origin-v1.json'),false,'Optional delivery provenance manifest is excluded');
  const files=['desktop/pit-dlc.mjs','desktop/protocol.mjs','scripts/build-production-v94.mjs','scripts/game-build-identity.ts',...productionBuildStepsV94(root,nextCli).filter(step=>!['next','typegen','typecheck'].includes(step.id)).map(step=>relative(root,step.args[0]).split('\\').join('/'))];
  for(const file of files)assert.equal(ignored(file),false,`Required build entry excluded by .vercelignore: ${file}`);
 });
});
test('allowing the build orchestrator does not expose test tooling, private art or environment files',()=>{
 withDeploymentIgnore(ignored=>{
  for(const file of ['scripts/qa-native-assets-browser-v94.mjs','scripts/qa-campaign-storage-browser-v94.mjs','tests/browser/native-assets-v94.fixture.tsx','art-source/v94/source.png','work-local/private.json','.env.local','public/game/imports/v85/sample.png'])
   assert.equal(ignored(file),true,`Private or externalized source must stay excluded: ${file}`);
 });
});

test('the TypeScript check runs after next build as its own blocking stage, with the arguments of Next\'s CLI checker',()=>{
 const steps=productionBuildStepsV94(root,nextCli,tscCli);
 const ids=steps.map(step=>step.id);
 assert.ok(ids.indexOf('next')<ids.indexOf('typegen')&&ids.indexOf('typegen')<ids.indexOf('typecheck')&&ids.indexOf('typecheck')<ids.indexOf('pit-css'));
 assert.deepEqual(steps[ids.indexOf('typegen')].args,[nextCli,'typegen']);
 assert.deepEqual(steps[ids.indexOf('typecheck')].args,[tscCli,'--project','tsconfig.json','--noEmit','--declarationMap','false','--emitDeclarationOnly','false']);
 for(const failing of ['typegen','typecheck']){
  const calls=[],logs=[];
  const result=runNativeProductionBuildV94({root,nextCli,tscCli,env:{},execArgv:[],probeMemory:()=>memoryFixture,log:line=>logs.push(line),
   spawn:(_command,args,options)=>{calls.push({args,options});return {status:steps[calls.length-1].id===failing?2:0};}});
  assert.deepEqual(result,{ok:false,step:failing,exitCode:2});
  assert.equal(calls.length,ids.indexOf(failing)+1,'no packaging after a failed type stage');
 }
});
test('only next build receives the in-process check marker, and next.config.ts skips its checker only for that marker',()=>{
 const calls=[];
 assert.equal(runNativeProductionBuildV94({root,nextCli,tscCli,env:Object.freeze({NODE_OPTIONS:'--trace-warnings'}),execArgv:[],probeMemory:()=>memoryFixture,log:()=>{},
  spawn:(_command,args,options)=>{calls.push({args,options});return {status:0};}}).ok,true);
 const steps=productionBuildStepsV94(root,nextCli,tscCli);
 for(const [index,step] of steps.entries())
  assert.equal(calls[index].options.env.YAUTJA_TYPECHECK_V94,step.id==='next'?'separate-step':undefined,step.id);
 const config=readFileSync(new URL('../next.config.ts',import.meta.url),'utf8');
 assert.match(config,/ignoreBuildErrors: process\.env\.YAUTJA_TYPECHECK_V94 === "separate-step"/);
});
test('the TypeScript stage gets 6144 MiB from an 8 GiB container and keeps unrelated NODE_OPTIONS',()=>{
 assert.equal(typecheckOldSpaceCapV94({totalMemoryMiB:8403,constrainedMemoryMiB:8192}),6144,'Vercel builder');
 assert.equal(typecheckOldSpaceCapV94({totalMemoryMiB:16384,constrainedMemoryMiB:0}),6144,'GitHub runner');
 assert.equal(typecheckOldSpaceCapV94({totalMemoryMiB:16384,constrainedMemoryMiB:4096}),null,'a small container keeps its environment');
 assert.equal(typecheckOldSpaceCapV94(null),null);
 const vercel={nodeVersion:'v24.fixture',heapLimitMiB:8384,totalMemoryMiB:8403,constrainedMemoryMiB:8192,availableMemoryMiB:7269};
 const env=Object.freeze({NODE_OPTIONS:'--trace-warnings --max_old_space_size=8192'}),calls=[],logs=[];let probes=0;
 assert.equal(runNativeProductionBuildV94({root,nextCli,tscCli,env,execArgv:[],log:line=>logs.push(line),
  probeMemory:()=>({...vercel,heapLimitMiB:++probes===1?8384:4288}),
  spawn:(_command,args,options)=>{calls.push({args,options});return {status:0};}}).ok,true);
 const ids=productionBuildStepsV94(root,nextCli,tscCli).map(step=>step.id);
 assert.equal(calls[ids.indexOf('next')].options.env.NODE_OPTIONS,'--trace-warnings --max-old-space-size=4096','Next keeps its 4 GiB cap');
 assert.equal(calls[ids.indexOf('typecheck')].options.env.NODE_OPTIONS,'--trace-warnings --max-old-space-size=6144');
 assert.equal(calls[ids.indexOf('typegen')].options.env,env);
 assert.match(logs.join('\n'),/Mémoire de la vérification TypeScript : typecheck-old-space-6144/);
 const unparsed=typecheckEnvV94({NODE_OPTIONS:'--require "unterminated'},vercel);
 assert.deepEqual(unparsed,{env:{NODE_OPTIONS:'--require "unterminated'},policy:'node-options-unparsed'});
});
