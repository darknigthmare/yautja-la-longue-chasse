import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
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
  assert.deepEqual(call.options.env,step.id==='next'?{...before,NEXT_WEBPACK_PARALLELISM:'1'}:before);
  if(step.id==='next')assert.notEqual(call.options.env,env);
  else assert.equal(call.options.env,env);
 }
 assert.deepEqual(env,before);assert.equal(Object.hasOwn(env,'NEXT_WEBPACK_PARALLELISM'),false);
});
test('only Next receives a conditional 3 GiB old-space cap when its actual probe lowers the heap limit',()=>{
 const env=Object.freeze({NODE_OPTIONS:'--trace-warnings',YAUTJA_PIPELINE_SENTINEL:'not-logged'}),calls=[],probes=[],logs=[];
 const result=runProductionBuildV94({root,nextCli,env,log:line=>logs.push(line),
  probeMemory:(childEnv,args)=>{probes.push({env:childEnv,args});return {...memoryFixture,heapLimitMiB:probes.length===1?4288:3264};},
  spawn:(command,args,options)=>{calls.push({command,args,options});return {status:0};}});
 assert.equal(result.ok,true);assert.equal(calls.length,8);assert.equal(probes.length,2);
 for(const [index,step] of productionBuildStepsV94(root,nextCli).entries()){
  assert.equal(calls[index].command,step.command);assert.deepEqual(calls[index].args,step.args);
  if(step.id==='next')assert.deepEqual(calls[index].options.env,{...env,NEXT_WEBPACK_PARALLELISM:'1',NODE_OPTIONS:'--trace-warnings --max-old-space-size=3072'});
  else assert.equal(calls[index].options.env,env);
 }
 assert.equal(env.NODE_OPTIONS,'--trace-warnings');assert.equal(Object.hasOwn(env,'NEXT_WEBPACK_PARALLELISM'),false);
 assert.match(logs.join('\n'),/conditional-old-space-3072/);assert.match(logs.join('\n'),/"heapLimitMiB":4288/);
 assert.match(logs.join('\n'),/"heapLimitMiB":3264/);assert.doesNotMatch(logs.join('\n'),/not-logged|--trace-warnings/);
});
test('a lower native heap is never raised to the proposed 3 GiB old-space budget',()=>{
 for(const heapLimitMiB of [1024,2240,3072]){
  let probes=0;const calls=[];
  const result=runProductionBuildV94({root,nextCli,env:{},log:()=>{},
   probeMemory:()=>{probes++;return {...memoryFixture,heapLimitMiB};},
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(probes,1);assert.equal(calls.length,8);
  assert.ok(calls.every(call=>!Object.hasOwn(call.env,'NODE_OPTIONS')));
 }
});
test('a non-reducing or unavailable candidate probe preserves the original heap policy and all stages',()=>{
 for(const candidate of [null,{...memoryFixture,heapLimitMiB:4096},{...memoryFixture,heapLimitMiB:4352}]){
  let probes=0;const calls=[],env=Object.freeze({NODE_OPTIONS:'--trace-warnings'});
  const result=runProductionBuildV94({root,nextCli,env,log:()=>{},
   probeMemory:()=>++probes===1?{...memoryFixture,heapLimitMiB:4096}:candidate,
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(probes,2);assert.equal(calls.length,8);
  assert.ok(calls.every(call=>call.env.NODE_OPTIONS===env.NODE_OPTIONS));
 }
 let probes=0;const calls=[];
 assert.equal(runProductionBuildV94({root,nextCli,env:{},log:()=>{},probeMemory:()=>{probes++;return null;},
  spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}}).ok,true);
 assert.equal(probes,1);assert.equal(calls.length,8);assert.ok(calls.every(call=>!Object.hasOwn(call.env,'NODE_OPTIONS')));
});
test('explicit heap limits, aliases, percentages and young-space limits are preserved verbatim',()=>{
 for(const option of ['--max-old-space-size=6144','--max-old-space-size 6144','--max_old_space_size=6144',
  '--max-old-space-size="6144"','"--max-old-space-size=6144"','--max-old-space-size-percentage=70',
  '--max_old_space_size_percentage=70','--max-heap-size=4096','--max_heap_size 4096','--max-semi-space-size=128']){
  const env=Object.freeze({NODE_OPTIONS:`--trace-warnings ${option}`}),calls=[];let probes=0;
  assert.equal(runProductionBuildV94({root,nextCli,env,log:()=>{},
   probeMemory:()=>{probes++;return {...memoryFixture,heapLimitMiB:8192};},
   spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}}).ok,true);
  assert.equal(probes,1,option);assert.equal(calls.length,8,option);
  assert.ok(calls.every(call=>call.env.NODE_OPTIONS===env.NODE_OPTIONS),option);
 }
});
test('explicit parent CLI memory arguments reach Next without forwarding unrelated CLI flags',()=>{
 for(const memoryArgs of [['--max-old-space-size=6144'],['--max_old_space_size','6144'],
  ['--max-old-space-size-percentage=70'],['--max-heap-size','6144']]){
  const calls=[],env=Object.freeze({NODE_OPTIONS:'--trace-warnings'});let probes=0;
  assert.equal(runProductionBuildV94({root,nextCli,env,execArgv:['--test',...memoryArgs],log:()=>{},
   probeMemory:(_env,args)=>{probes++;assert.deepEqual(args,memoryArgs);return {...memoryFixture,heapLimitMiB:8192};},
   spawn:(command,args,options)=>{calls.push({command,args,options});return {status:0};}}).ok,true);
  assert.equal(probes,1);assert.equal(calls.length,8);
  for(const [index,step] of productionBuildStepsV94(root,nextCli).entries()){
   assert.deepEqual(calls[index].args,step.id==='next'?[...memoryArgs,...step.args]:step.args);
   assert.equal(calls[index].options.env.NODE_OPTIONS,env.NODE_OPTIONS);
  }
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
 for(const parallelism of ['2','12']){
  const env=Object.freeze({NEXT_WEBPACK_PARALLELISM:parallelism,NODE_OPTIONS:'--trace-warnings'}),calls=[];
  const result=runProductionBuildV94({root,nextCli,env,log:()=>{},spawn:(_command,_args,options)=>{calls.push(options);return {status:0};}});
  assert.equal(result.ok,true);assert.equal(calls.length,8);
  assert.ok(calls.every(options=>options.env.NEXT_WEBPACK_PARALLELISM===parallelism));
  assert.ok(calls.every(options=>options.env.NODE_OPTIONS==='--trace-warnings'));
  assert.deepEqual(env,{NEXT_WEBPACK_PARALLELISM:parallelism,NODE_OPTIONS:'--trace-warnings'});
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
