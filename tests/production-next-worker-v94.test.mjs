/** Native Next Worker checks require the locked dependencies. The dependency-free
 * regression job runs production-pipeline-v94; the full application job runs both. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {runProductionBuildV94 as runNativeProductionBuildV94,probeProductionMemoryV94} from '../scripts/build-production-v94.mjs';
const root='/tmp/yautja-fixture',nextCli='/tmp/yautja-fixture/node_modules/next/dist/bin/next';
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
  writeFileSync(workerFile,"exports.memory=()=>({nodeVersion:process.version,heapLimitMiB:require('node:v8').getHeapStatistics().heap_size_limit/1048576,preload:globalThis.YAUTJA_MEMORY_PRELOAD_V94});\n");
  writeFileSync(entryFile,`const {Worker}=require(${JSON.stringify(workerClass)});(async()=>{const worker=new Worker(${JSON.stringify(workerFile)},{exposedMethods:['memory'],isolatedMemory:false,numWorkers:1,maxRetries:0,debuggerPortOffset:-1});try{console.log(JSON.stringify(await worker.memory()));}finally{await worker.end();}})().catch(error=>{console.error(error);process.exitCode=1;});\n`);
  const preloadOptions=`--trace-warnings --require ${JSON.stringify(preloadFile)}`;
  for(const fixture of [
   {name:'external NODE_OPTIONS',options:'--max_old_space_size="8192"',args:[],normalizedMemory:'--max-old-space-size=8192'},
   {name:'percentage and CLI',options:'--max-old-space-size-percentage=90',args:['--max-old-space-size=8192'],normalizedMemory:'--max-old-space-size-percentage=90 --max-old-space-size=8192'},
   {name:'boolean alias and percentage',retained:'--experimental-strip-types',options:'--max-old-space-size-percentage=90',args:[],normalizedMemory:'--max-old-space-size-percentage=90'},
   {name:'external CLI',options:'',args:['--max_old_space_size=8192'],normalizedMemory:'--max-old-space-size=8192'},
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
     calls.push({args,options});
     const nextIndex=args.indexOf(nextCli);
     if(nextIndex<0)return {status:0};
     const child=spawnSync(command,[...args.slice(0,nextIndex),entryFile],{cwd:dir,env:options.env,encoding:'utf8',timeout:10000});
     assert.equal(child.status,0,child.error?.message??child.stderr);
     observed=JSON.parse(child.stdout.trim());return child;
    }});
   assert.equal(result.ok,true);assert.equal(calls.length,8);assert.ok(probes[0]);
   const reduced=probes.length===2&&probes[1]?.heapLimitMiB<probes[0].heapLimitMiB;
   const budget=Math.min(...[probes[0].totalMemoryMiB,probes[0].constrainedMemoryMiB].filter(value=>Number.isFinite(value)&&value>0));
   if(fixture.name!=='native default'&&!fixture.selectedMemory)assert.equal(reduced,budget<=8192,fixture.name);
   if(fixture.selectedMemory)assert.equal(reduced,false,fixture.name);
   if(fixture.name==='native default'&&probes[0].heapLimitMiB<=4096)assert.equal(probes.length,1);
   assert.equal(observed.heapLimitMiB,(reduced?probes[1]:probes[0]).heapLimitMiB);
   assert.equal(observed.nodeVersion,process.version);assert.equal(observed.preload,'native-preload');
   const selectedMemory=reduced?'--max-old-space-size=4096':fixture.selectedMemory??fixture.normalizedMemory;
   assert.equal(calls[4].options.env.NODE_OPTIONS,selectedMemory?`${retained} ${selectedMemory}`:env.NODE_OPTIONS);
   assert.deepEqual(calls[4].args,[nextCli,'build','--webpack']);
   assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.options.env===env));
   t.diagnostic(`${fixture.name}: baseline ${probes[0].heapLimitMiB} MiB; Next worker ${observed.heapLimitMiB} MiB; preload preserved`);
  }
 } finally {rmSync(dir,{recursive:true,force:true});}
});
test('the real Next Worker inherits the bounded native pool and preserves an explicit override',()=>{
 const dir=mkdtempSync(join(tmpdir(),'yautja-next-native-pool-'));
 try {
  const workerFile=join(dir,'native-pool-worker.cjs'),entryFile=join(dir,'native-pool-entry.cjs');
  const workerClass=createRequire(import.meta.url).resolve('next/dist/lib/worker.js');
  writeFileSync(workerFile,"exports.pool=()=>({pool:process.env.UV_THREADPOOL_SIZE??null,heapLimitMiB:require('node:v8').getHeapStatistics().heap_size_limit/1048576});\n");
  writeFileSync(entryFile,`const {Worker}=require(${JSON.stringify(workerClass)});(async()=>{const worker=new Worker(${JSON.stringify(workerFile)},{exposedMethods:['pool'],isolatedMemory:false,numWorkers:1,maxRetries:0,debuggerPortOffset:-1});try{console.log(JSON.stringify(await worker.pool()));}finally{await worker.end();}})().catch(error=>{console.error(error);process.exitCode=1;});\n`);
  for(const capacity of [8192,16384])for(const override of [undefined,'2'])for(const heap of [768,8192]){
   const sourceEnv={...process.env,NODE_OPTIONS:`--max-old-space-size=${heap}`};
   delete sourceEnv.UV_THREADPOOL_SIZE;
   if(override!==undefined)sourceEnv.UV_THREADPOOL_SIZE=override;
   const env=Object.freeze(sourceEnv),calls=[];
   let observed;
   const result=runNativeProductionBuildV94({root,nextCli,env,execArgv:[],log:()=>{},
    // The host capacity is a controlled fixture; Node's heap and the actual
    // Next worker environment are measured, without a compilation workload.
    probeMemory:(childEnv,args)=>({...probeProductionMemoryV94(childEnv,args),totalMemoryMiB:capacity,constrainedMemoryMiB:capacity}),
    spawn:(command,args,options)=>{
     calls.push(options);
     if(!args.includes(nextCli))return {status:0};
     const child=spawnSync(command,[entryFile],{cwd:dir,env:options.env,encoding:'utf8',timeout:10000});
     assert.equal(child.status,0,child.error?.message??child.stderr);
     observed=JSON.parse(child.stdout.trim());return child;
    }});
   assert.equal(result.ok,true);assert.equal(calls.length,8);
   assert.equal(observed.pool,override??(capacity===8192?'1':null));
   const expectedEnv=capacity===8192&&heap===8192?{...env,NODE_OPTIONS:'--max-old-space-size=4096'}:env;
   assert.equal(observed.heapLimitMiB,probeProductionMemoryV94(expectedEnv).heapLimitMiB);
   assert.ok(calls.filter((_,index)=>index!==4).every(call=>call.env===env));
  }
 } finally {rmSync(dir,{recursive:true,force:true});}
});
