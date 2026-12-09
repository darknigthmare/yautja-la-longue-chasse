#!/usr/bin/env node
/** Preserve the published V111 Homeworld workbook under its exact pinned source.
 * Current V111 runtime regressions must still run separately on the current tree.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {initializePrivateHistoricalGit20261203,materializeHistoricalDocuments20261203,verifyHistoricalDocuments20261203,installHistoricalContextDependencies20261203,primeHistoricalSourceFiles20261203,executeHistoricalNodeCommand20261203} from './lib/historical-document-context-20261203.mjs';
import {assertNoExternalGitPathOverrides,historicalGitEnvironment} from './lib/historical-git.mjs';
import {gitBlobHashV112,restorePinnedSourceV112,restoreChangedFrozenSourceV112,verifyFrozenInputsV112} from './check-excel-history-v112.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const HOMEWORLD_SOURCE_COMMIT_V112='a5a951e3f6dbb3fa399bd38f774a1f0b6ec58f5e';
export const HOMEWORLD_FREEZE_BLOB_V112='9d60b34636ec1aa8d343baccbdd1ba63fa68a5c4';
const git=(root,args,timeout=30000)=>execFileSync('git',args,{cwd:root,timeout,maxBuffer:16*1024*1024,env:historicalGitEnvironment(),stdio:['ignore','pipe','pipe']});
export async function prepareHistoricalHomeworldV111V112(repository=ROOT){
 assertNoExternalGitPathOverrides();
 const freezeBytes=await fs.readFile(path.join(repository,'docs/v111-runtime-freeze.json'));
 assert.equal(gitBlobHashV112(freezeBytes),HOMEWORLD_FREEZE_BLOB_V112,'Published V111 Homeworld freeze changed');
 const freeze=JSON.parse(freezeBytes),root=await fs.mkdtemp(path.join(os.tmpdir(),'yautja-homeworld-v111-history-v112-'));
 try{
  for(const directory of ['app','scripts','tests','desktop','db','drizzle','build','worker']){
   const source=path.join(repository,directory);
   if(await fs.stat(source).catch(()=>null))await fs.cp(source,path.join(root,directory),{recursive:true});
  }
  for(const entry of await fs.readdir(repository,{withFileTypes:true}))if(entry.isFile()&&entry.name!=='.git')await fs.copyFile(path.join(repository,entry.name),path.join(root,entry.name));
  for(const directory of ['public','art-source','.openai'])await fs.symlink(path.join(repository,directory),path.join(root,directory));
  const sourceGit=await initializePrivateHistoricalGit20261203({root,repository,sourceCommit:HOMEWORLD_SOURCE_COMMIT_V112});
  const historicalDocuments=await materializeHistoricalDocuments20261203({root,repository,sourceCommit:HOMEWORLD_SOURCE_COMMIT_V112,sourceGit});
  const originalTests=git(root,['ls-tree','-r','-z',HOMEWORLD_SOURCE_COMMIT_V112,'--','tests']).toString().split('\0').filter(Boolean).map(line=>{
   const at=line.indexOf('\t'),[mode,type,gitBlobSha]=line.slice(0,at).split(' ');return{path:line.slice(at+1),mode,type,gitBlobSha};
  }).filter(row=>/^tests\/homeworld-.*-v111\.test\.mjs$/.test(row.path));
  assert.ok(originalTests.length>=5,'Original V111 Homeworld assertions missing');
  await primeHistoricalSourceFiles20261203({sourceGit,sourceCommit:HOMEWORLD_SOURCE_COMMIT_V112,paths:[...freeze.entries.filter(row=>!row.path.includes('/')||['app','scripts','tests','desktop','db','drizzle','build','worker'].includes(row.path.split('/')[0])).map(row=>row.path),...originalTests.map(row=>row.path)]});
  const allowed=new Set(freeze.entries.filter(row=>row.path.startsWith('app/')).map(row=>row.path));
  const prune=async relative=>{for(const entry of await fs.readdir(path.join(root,relative),{withFileTypes:true})){
   const file=relative+'/'+entry.name;if(entry.isDirectory())await prune(file);else if(!allowed.has(file))await fs.rm(path.join(root,file));
  }};await prune('app');
  const restored=await restoreChangedFrozenSourceV112(root,freeze,file=>Promise.resolve(git(root,['show',HOMEWORLD_SOURCE_COMMIT_V112+':'+file])));
  for(const row of originalTests){
   assert.equal(row.type,'blob');assert.equal(row.mode,'100644');
   await restorePinnedSourceV112(root,row,file=>Promise.resolve(git(root,['show',HOMEWORLD_SOURCE_COMMIT_V112+':'+file])));
  }
  const dependencies=await installHistoricalContextDependencies20261203({root,sourceCommit:HOMEWORLD_SOURCE_COMMIT_V112});
  await fs.symlink(dependencies.nodeModules,path.join(root,'node_modules'),'dir');
  await verifyFrozenInputsV112(root,freeze);
  return{root,freeze,originalTests,restored,dependencies,historicalDocuments,verifyDocuments:()=>verifyHistoricalDocuments20261203(historicalDocuments),dispose:()=>fs.rm(root,{recursive:true,force:true})};
 }catch(error){await fs.rm(root,{recursive:true,force:true});throw error;}
}
export async function checkHistoricalHomeworldV111V112({tests=false,repository=ROOT}={}){
 const context=await prepareHistoricalHomeworldV111V112(repository);
 try{
  if(tests){
   const env=historicalGitEnvironment();delete env.NODE_TEST_CONTEXT;
   const captured=await executeHistoricalNodeCommand20261203({root:context.root,
    args:['--experimental-strip-types','--test','--test-reporter=tap','--test-concurrency=1',...context.originalTests.map(row=>row.path)],
    dependencies:context.dependencies,env,timeout:300000,maxBuffer:8*1024*1024,label:'Original V111 Homeworld assertions'});
   const output=captured.stdout;process.stderr.write(captured.stderr);
   assert.match(output,/# fail 0(?:\r?\n|$)/);assert.match(output,/# skipped 0(?:\r?\n|$)/);process.stdout.write(output);
  }
  const original=await import(pathToFileURL(path.join(context.root,'scripts/build-homeworld-followup-v111.mjs')).href);
  assert.equal(original.ROOT,context.root);
  const result=await original.generateFollowupV111({check:true});
  await verifyFrozenInputsV112(context.root,context.freeze);
  await context.verifyDocuments();await context.dependencies.verify();
  return{result:'PASS_HISTORICAL_HOMEWORLD_V111',sourceCommit:HOMEWORLD_SOURCE_COMMIT_V112,sha256:result.workbookSha256,bytes:result.bytes,
   frozenInputsVerified:context.freeze.files,restoredSources:context.restored,originalTestFiles:context.originalTests.length,originalTestsExecuted:tests,currentRuntimeCovered:false};
 }finally{await context.dispose();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const args=process.argv.slice(2);
 assert.ok(args.includes('--check')&&args.every(arg=>['--check','--tests'].includes(arg))&&new Set(args).size===args.length,'Usage: node scripts/check-homeworld-history-v112.mjs --check [--tests]');
 console.log(JSON.stringify(await checkHistoricalHomeworldV111V112({tests:args.includes('--tests')})));
}
