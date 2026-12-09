import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {productionBuildStepsV94,runProductionBuildV94 as runNativeProductionBuildV94,probeProductionMemoryV94} from '../scripts/build-production-v94.mjs';
const root='/tmp/yautja-fixture', nextCli='/tmp/yautja-fixture/node_modules/next/dist/bin/next';
const memoryFixture=Object.freeze({nodeVersion:'v24.fixture',heapLimitMiB:2240,totalMemoryMiB:8192,constrainedMemoryMiB:8192,availableMemoryMiB:6000});
const runProductionBuildV94=options=>runNativeProductionBuildV94({execArgv:[],probeMemory:()=>memoryFixture,...options});
test('production retains all existing verification and guarded packaging stages',()=>{
 const steps=productionBuildStepsV94(root,nextCli);
 assert.deepEqual(steps.map(s=>s.id),['native-git','dlc','audio','pit-dlc','next','pit-css','native-origin','static-output']);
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
 for(const [index,step] of productionBuildStepsV94(root,nextCli).entries()){
  const call=calls[index];
  assert.equal(call.command,step.command);assert.deepEqual(call.args,step.args);
  assert.deepEqual(call.options.env,step.id==='next'?{...before,NEXT_WEBPACK_PARALLELISM:'2',UV_THREADPOOL_SIZE:'1'}:before);
  if(step.id==='next')assert.notEqual(call.options.env,env);
  else assert.equal(call.options.env,env);
 }
 assert.deepEqual(env,before);assert.equal(Object.hasOwn(env,'NEXT_WEBPACK_PARALLELISM'),false);
});
test('only a measured bounded builder defaults the native pool and explicit choices survive',()=>{
 for(const capacity of [8192,15701,0])for(const override of [undefined,'1','2','custom-value-kept']){
  const env=Object.freeze(override===undefined?{}:{UV_THREADPOOL_SIZE:override}),calls=[],logs=[];
  const result=runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
   probeMemory:()=>({...memoryFixture,totalMemoryMiB:capacity,constrainedMemoryMiB:0}),
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(calls.length,8);
  assert.equal(calls[4].env.UV_THREADPOOL_SIZE,override??(capacity===8192?'1':undefined));
  assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.env===env));
  assert.doesNotMatch(logs.join('\n'),/custom-value-kept/);
 }
});
test('only Next receives a conditional 4 GiB old-space cap when its actual probe lowers the heap limit',()=>{
 const env=Object.freeze({NODE_OPTIONS:'--trace-warnings',YAUTJA_PIPELINE_SENTINEL:'not-logged'}),calls=[],probes=[],logs=[];
 const result=runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
  probeMemory:(childEnv,args)=>{probes.push({env:childEnv,args});return {...memoryFixture,heapLimitMiB:probes.length===1?8384:4288};},
  spawn:(command,args,options)=>{calls.push({command,args,options});return {status:0};}});
 assert.equal(result.ok,true);assert.equal(calls.length,8);assert.equal(probes.length,2);
 for(const [index,step] of productionBuildStepsV94(root,nextCli).entries()){
  assert.equal(calls[index].command,step.command);assert.deepEqual(calls[index].args,step.args);
  if(step.id==='next')assert.deepEqual(calls[index].options.env,{...env,NEXT_WEBPACK_PARALLELISM:'2',UV_THREADPOOL_SIZE:'1',NODE_OPTIONS:'--trace-warnings --max-old-space-size=4096'});
  else assert.equal(calls[index].options.env,env);
 }
 assert.equal(env.NODE_OPTIONS,'--trace-warnings');assert.equal(Object.hasOwn(env,'NEXT_WEBPACK_PARALLELISM'),false);
 assert.match(logs.join('\n'),/conditional-old-space-4096/);assert.match(logs.join('\n'),/"heapLimitMiB":8384/);
 assert.match(logs.join('\n'),/"heapLimitMiB":4288/);assert.doesNotMatch(logs.join('\n'),/not-logged|--trace-warnings/);
});
test('a roomy CI runner retains the heap that already passes the real TypeScript check',()=>{
 for(const heapLimitMiB of [4144,6192]){
  const env=Object.freeze(heapLimitMiB===4144?{}:{NODE_OPTIONS:'--max-old-space-size=6144'}),calls=[],logs=[];let probes=0;
  const result=runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
   probeMemory:()=>{probes++;return {...memoryFixture,heapLimitMiB,totalMemoryMiB:15701.5546875,constrainedMemoryMiB:17592186044416};},
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(probes,1);assert.equal(calls.length,8);
  assert.ok(calls.every(call=>call.env.NODE_OPTIONS===env.NODE_OPTIONS));
  assert.match(logs.join('\n'),/"memoryBudgetMiB":15701.5546875/);
 }
});
test('a real container bound wins over host RAM, while unknown capacity cannot invent a cap',()=>{
 for(const bounded of [true,false]){
  const env=Object.freeze({NODE_OPTIONS:'--max-old-space-size=8192'}),calls=[];let probes=0;
  const result=runProductionBuildV94({root,nextCli,env,log:()=>{},
   probeMemory:()=>{probes++;return {...memoryFixture,heapLimitMiB:probes===1?8384:4288,
    totalMemoryMiB:bounded?32768:0,constrainedMemoryMiB:bounded?8192:0};},
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(probes,bounded?2:1);
  assert.equal(calls[4].env.NODE_OPTIONS,bounded?'--max-old-space-size=4096':env.NODE_OPTIONS);
  assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.env===env));
 }
});
test('a lower native heap is never raised to the proposed 4 GiB old-space budget',()=>{
 for(const heapLimitMiB of [1024,2240,3072,4096]){
  let probes=0;const calls=[];
  const result=runProductionBuildV94({root,nextCli,env:{},log:()=>{},
   probeMemory:()=>{probes++;return {...memoryFixture,heapLimitMiB};},
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(probes,1);assert.equal(calls.length,8);
  assert.ok(calls.every(call=>!Object.hasOwn(call.env,'NODE_OPTIONS')));
 }
});
test('a non-reducing or unavailable candidate probe preserves the original heap policy and all stages',()=>{
 for(const candidate of [null,{...memoryFixture,heapLimitMiB:6192},{...memoryFixture,heapLimitMiB:6400}]){
  let probes=0;const calls=[],env=Object.freeze({NODE_OPTIONS:'--trace-warnings'});
  const result=runProductionBuildV94({root,nextCli,env,log:()=>{},
   probeMemory:()=>++probes===1?{...memoryFixture,heapLimitMiB:6192}:candidate,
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
  for(const [index,step] of productionBuildStepsV94(root,nextCli).entries())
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
  for(const [index,step] of productionBuildStepsV94(root,nextCli).entries()){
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
  const files=['desktop/pit-dlc.mjs','desktop/protocol.mjs','scripts/build-production-v94.mjs','scripts/game-build-identity.ts',...productionBuildStepsV94(root,nextCli).filter(step=>step.id!=='next').map(step=>relative(root,step.args[0]).split('\\').join('/'))];
  for(const file of files)assert.equal(ignored(file),false,`Required build entry excluded by .vercelignore: ${file}`);
 });
});
test('allowing the build orchestrator does not expose test tooling, private art or environment files',()=>{
 withDeploymentIgnore(ignored=>{
  for(const file of ['scripts/qa-native-assets-browser-v94.mjs','scripts/qa-campaign-storage-browser-v94.mjs','tests/browser/native-assets-v94.fixture.tsx','art-source/v94/source.png','work-local/private.json','.env.local','public/game/imports/v85/sample.png'])
   assert.equal(ignored(file),true,`Private or externalized source must stay excluded: ${file}`);
 });
});
