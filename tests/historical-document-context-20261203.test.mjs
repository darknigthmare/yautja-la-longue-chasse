/** Real local Git objects and file copies; no network or full historical replay is claimed here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {fetchHistoricalGitBlobs,historicalGitEnvironment} from '../scripts/lib/historical-git.mjs';
import {initializePrivateHistoricalGit20261203,verifyPrivateHistoricalGit20261203,materializeHistoricalDocuments20261203,
 verifyHistoricalDocuments20261203,primeHistoricalSourceFiles20261203,executeHistoricalNodeCommand20261203} from '../scripts/lib/historical-document-context-20261203.mjs';
import {createHistoricalExcelContext} from '../scripts/lib/historical-excel-context.mjs';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const blob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const git=(root,args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
async function capture(root){
 const rows=[];
 async function visit(relative=''){
  for(const name of (await fs.readdir(path.join(root,relative))).sort()){
   const file=relative?relative+'/'+name:name,absolute=path.join(root,file),stat=await fs.lstat(absolute);
   if(stat.isDirectory()){rows.push([file,'directory',stat.mode]);await visit(file);}
   else if(stat.isSymbolicLink())rows.push([file,'symlink',await fs.readlink(absolute)]);
   else rows.push([file,'file',stat.mode,hash(await fs.readFile(absolute))]);
  }
 }
 await visit();return rows;
}
async function fixture(t){
 const base=await fs.mkdtemp(path.join(os.tmpdir(),'historical-docs-20261203-'));
 t.after(()=>fs.rm(base,{recursive:true,force:true}));
 const repository=path.join(base,'current'),root=path.join(base,'capsule');await fs.mkdir(repository);await fs.mkdir(root);
 git(repository,['init','-q']);
 git(repository,['remote','add','origin','https://github.com/darknigthmare/yautja-la-longue-chasse.git']);
 const originals={'docs/contract.md':'historical contract','docs/unchanged.md':'unchanged source','docs/missing.md':'removed later',
  'docs/[literal].md':'literal path','docs/tool.sh':'#!/bin/sh\nexit 0\n','scripts/fixture.mjs':'export const value = 7;\n'};
 for(const[file,text]of Object.entries(originals)){const target=path.join(repository,file);await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,text);}
 await fs.chmod(path.join(repository,'docs/tool.sh'),0o755);
 git(repository,['add','.']);
 git(repository,['-c','user.name=Fixture','-c','user.email=fixture@example.invalid','-c','commit.gpgsign=false',
  '-c','core.hooksPath=disabled-fixture-hooks','commit','-q','-m','historical source']);
 const sourceCommit=git(repository,['rev-parse','HEAD']);
 await fs.writeFile(path.join(repository,'docs/contract.md'),'current contract remains current');
 await fs.rm(path.join(repository,'docs/missing.md'));
 await fs.writeFile(path.join(repository,'docs/current-only.md'),'current namespace only');
 await fs.mkdir(path.join(repository,'node_modules'));
 return{base,repository,root,sourceCommit,originals};
}

test('historical docs use the exact source namespace, private read-only files and source Git without changing the current tree',async t=>{
 const f=await fixture(t),before=await capture(f.repository);
 const sourceGit=await initializePrivateHistoricalGit20261203(f);
 const documents=await materializeHistoricalDocuments20261203({...f,sourceGit});
 const result=await verifyHistoricalDocuments20261203(documents);
 assert.equal(result.documentsVerified,5);assert.equal(result.copiedCurrent,3);assert.equal(result.restoredGit,2);
 assert.equal(result.currentRuntimeCovered,false);
 for(const[file,value]of Object.entries(f.originals).filter(([file])=>file.startsWith('docs/'))){
  assert.equal(await fs.readFile(path.join(f.root,file),'utf8'),value);
  const old=await fs.lstat(path.join(f.root,file));assert.equal(old.isSymbolicLink(),false);assert.equal(old.mode&0o222,0);
 }
 assert.equal((await fs.stat(path.join(f.root,'docs/tool.sh'))).mode&0o777,0o555);
 await assert.rejects(fs.stat(path.join(f.root,'docs/current-only.md')),error=>error.code==='ENOENT');
 assert.equal(git(f.root,['rev-parse','HEAD']),f.sourceCommit);
 assert.equal(git(f.root,['ls-files','docs/contract.md']),'docs/contract.md','Private index describes the original source');
 assert.deepEqual(await capture(f.repository),before,'Current files and Git metadata stay exact');
});

test('tampered history, symlinks, current evidence and forged context handles are rejected',async t=>{
 const f=await fixture(t),sourceGit=await initializePrivateHistoricalGit20261203(f);
 const documents=await materializeHistoricalDocuments20261203({...f,sourceGit});
 const file=path.join(f.root,'docs/contract.md');
 await fs.chmod(file,0o644);await fs.appendFile(file,'!');await fs.chmod(file,0o444);
 await assert.rejects(verifyHistoricalDocuments20261203(documents));
 await fs.chmod(file,0o644);await fs.writeFile(file,f.originals['docs/contract.md']);await fs.chmod(file,0o444);
 const current=path.join(f.repository,'docs/contract.md');
 await fs.appendFile(current,'!');await assert.rejects(verifyHistoricalDocuments20261203(documents),/Current evidence/);
 await fs.writeFile(current,'current contract remains current');
 await fs.rm(file);await fs.symlink(current,file);
 await assert.rejects(verifyHistoricalDocuments20261203(documents),/regular file|namespace contains a symlink/);
 await assert.rejects(verifyHistoricalDocuments20261203({...documents}),/Unrecognized/);
 await assert.rejects(verifyPrivateHistoricalGit20261203({...sourceGit}),/Unrecognized/);
 const head=path.join(f.root,'.git/HEAD');await fs.chmod(head,0o644);await fs.writeFile(head,'0'.repeat(40)+'\n');await fs.chmod(head,0o444);
 await assert.rejects(verifyPrivateHistoricalGit20261203(sourceGit),/metadata changed/);
});

test('explicit source hydration is literal, source-bound and never replaces an existing Git namespace',async t=>{
 const f=await fixture(t),sourceGit=await initializePrivateHistoricalGit20261203(f);
 const result=await primeHistoricalSourceFiles20261203({sourceGit,sourceCommit:f.sourceCommit,paths:['scripts/fixture.mjs','docs/[literal].md']});
 assert.equal(result.files,2);assert.equal(result.fetchedBlobs,0);
 await assert.rejects(primeHistoricalSourceFiles20261203({sourceGit,sourceCommit:f.sourceCommit,paths:['../outside']}),/Unsafe/);
 await assert.rejects(primeHistoricalSourceFiles20261203({sourceGit,sourceCommit:f.sourceCommit,paths:['docs/absent.md']}),/incomplete/);
 await assert.rejects(initializePrivateHistoricalGit20261203(f),/must not be overwritten/);
 const before=await capture(f.repository);
 await fs.mkdir(path.join(f.root,'docs'));await fs.symlink(path.join(f.repository,'docs/contract.md'),path.join(f.root,'docs/contract.md'));
 await assert.rejects(materializeHistoricalDocuments20261203({...f,sourceGit}),/new private namespace/);
 assert.deepEqual(await capture(f.repository),before);
});

test('inherited Git overrides are refused before any private or current filesystem mutation',async t=>{
 const f=await fixture(t),before=await capture(f.repository),empty=await capture(f.root);
 const moduleUrl=new URL('../scripts/lib/historical-document-context-20261203.mjs',import.meta.url).href;
 const contextUrl=new URL('../scripts/lib/historical-excel-context.mjs',import.meta.url).href;
 const script='import assert from "node:assert/strict";import {initializePrivateHistoricalGit20261203} from '+JSON.stringify(moduleUrl)+';'
  +'import {createHistoricalExcelContext} from '+JSON.stringify(contextUrl)+';const value=JSON.parse(process.argv[1]);'
  +'for(const run of [()=>initializePrivateHistoricalGit20261203(value),()=>createHistoricalExcelContext({repository:value.repository,manifestPath:"must-not-read-before-guard.json"}).get()])await assert.rejects(run(),error=>error.code==="ERR_HISTORICAL_GIT_PATH_OVERRIDE");';
 const run=spawnSync(process.execPath,['--input-type=module','--eval',script,JSON.stringify(f)],{
  encoding:'utf8',env:{...process.env,GIT_DIR:path.join(f.repository,'.git'),GIT_WORK_TREE:f.repository},timeout:15000});
 assert.equal(run.status,0,run.stderr);
 assert.deepEqual(await capture(f.repository),before);assert.deepEqual(await capture(f.root),empty);
});

test('a data-only legacy capsule without frozen Git can restore its reviewed original document without a current alias',async t=>{
 const f=await fixture(t),relative='docs/contract.md',bytes=Buffer.from(f.originals[relative]);
 const payload={schemaVersion:1,sourceCommit:f.sourceCommit,files:[]},payloadBytes=Buffer.from(JSON.stringify(payload)),archive=gzipSync(payloadBytes);
 const row={path:relative,bytes:bytes.length,sha256:hash(bytes)};
 const manifest={schemaVersion:1,release:'Fixture',sourceCommit:f.sourceCommit,sources:[],shared:[row],materializedShared:[],
  archive:{path:'capsule.json.gz',bytes:archive.length,uncompressedBytes:payloadBytes.length,sha256:hash(archive)},historicalTests:[]};
 const raw=Buffer.from(JSON.stringify(manifest));await fs.writeFile(path.join(f.repository,'capsule.json'),raw);
 await fs.writeFile(path.join(f.repository,'capsule.json.gz'),archive);
 const current=await capture(f.repository);
 const context=createHistoricalExcelContext({repository:f.repository,manifestPath:'capsule.json',manifestSha256:hash(raw),
  archiveSha256:hash(archive),sourceCommit:f.sourceCommit,release:'Fixture',sharedPreimages:[{path:relative,gitBlobSha:blob(bytes)}]});
 const prepared=await context.get();t.after(()=>fs.rm(prepared.root,{recursive:true,force:true}));
 assert.equal(await fs.readFile(path.join(prepared.root,relative),'utf8'),f.originals[relative]);
 const checked=await context.verify();assert.equal(checked.restoredSharedVerified,1);assert.equal(checked.currentRuntimeCovered,false);
 assert.equal((await fs.lstat(path.join(prepared.root,'.git'))).isSymbolicLink(),false);
 assert.deepEqual(await capture(f.repository),current);
});

test('private Git permits stat-cache refreshes but rejects a different staged source tree',async t=>{
 const f=await fixture(t),before=await capture(f.repository),sourceGit=await initializePrivateHistoricalGit20261203(f);
 git(f.root,['status','--porcelain']);
 await verifyPrivateHistoricalGit20261203(sourceGit);
 const wrong=blob(Buffer.from(f.originals['docs/unchanged.md']));
 git(f.root,['update-index','--cacheinfo','100644,'+wrong+',docs/contract.md']);
 await assert.rejects(verifyPrivateHistoricalGit20261203(sourceGit),/staged source changed/);
 assert.deepEqual(await capture(f.repository),before);
});

test('the actual historical command boundary retains stdout and stderr on success and failure',async t=>{
 const f=await fixture(t);
 const successful=await executeHistoricalNodeCommand20261203({root:f.root,args:['--eval','process.stdout.write("stdout-success\\n");process.stderr.write("stderr-success\\n");'],timeout:10000});
 assert.equal(successful.stdout,'stdout-success\n');assert.equal(successful.stderr,'stderr-success\n');
 await assert.rejects(executeHistoricalNodeCommand20261203({root:f.root,
  args:['--eval','process.stdout.write("stdout-failure\\n");process.stderr.write("stderr-failure\\n");process.exitCode=7;'],timeout:10000}),
  error=>{assert.equal(error.status,7);assert.equal(error.stdout,'stdout-failure\n');assert.equal(error.stderr,'stderr-failure\n');return true;});
});

test('real filtered Git fetches preserve protected origin configuration only when using its configured alias',async t=>{
 const base=await fs.mkdtemp(path.join(os.tmpdir(),'historical-origin-alias-20261203-'));
 t.after(()=>fs.rm(base,{recursive:true,force:true}));
 const source=path.join(base,'source');await fs.mkdir(source);git(source,['init','-q']);
 git(source,['config','uploadpack.allowFilter','true']);
 git(source,['config','uploadpack.allowAnySHA1InWant','true']);
 const bytes=Buffer.from('real historical document blob fetched through the local Git transport\n');
 const object=execFileSync('git',['-C',source,'hash-object','-w','--stdin'],{input:bytes,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim();
 assert.equal(object,blob(bytes));
 const origin=pathToFileURL(source).href;
 assert.match(origin,/^file:\/\//,'This regression must use only a local transport');
 const env=historicalGitEnvironment();
 t.diagnostic('Real Git transport semantics: '+git(source,['--version'])+'; no remote GitHub replay is claimed.');
 for(const [name,remote]of [['url',origin],['alias','origin']]){
  const root=path.join(base,name);await fs.mkdir(root);git(root,['init','-q']);
  git(root,['remote','add','origin',origin]);
  git(root,['config','remote.origin.promisor','true']);
  git(root,['config','remote.origin.partialclonefilter','blob:none']);
  // Local fixture transport only. Production helpers keep their existing remote/protocol policy.
  git(root,['config','protocol.file.allow','always']);
  const config=path.join(root,'.git/config');await fs.chmod(config,0o444);
  const before=await fs.readFile(config),beforeStat=await fs.lstat(config);
  assert(beforeStat.isFile()&&!beforeStat.isSymbolicLink());
  assert.equal(beforeStat.mode&0o777,0o444);
  const missing=execFileSync('git',['-C',root,'cat-file','--batch-check=%(objectname) %(objecttype)'],
   {input:object+'\n',encoding:'utf8',env,stdio:['pipe','pipe','pipe']}).trim();
  assert.equal(missing,object+' missing','Each target must begin with the requested blob genuinely absent');
  const received=fetchHistoricalGitBlobs({root,origin:remote,blobShas:[object],env,timeout:15000,label:'Local filtered origin-alias regression'});
  assert.deepEqual(received,{requestedBlobs:1,fetchedBlobs:1});
  const actual=execFileSync('git',['-C',root,'cat-file','blob',object],{env,stdio:['ignore','pipe','pipe']});
  assert.deepEqual(actual,bytes,'The real requested Git blob must have arrived without lazy fetching');
  const after=await fs.readFile(config),afterStat=await fs.lstat(config);
  assert(afterStat.isFile()&&!afterStat.isSymbolicLink());
  if(name==='url'){
   assert(!after.equals(before),'The URL case must reproduce Git partial_clone_register changing protected config');
  }else{
   assert.deepEqual(after,before,'The configured promisor alias must preserve every config byte');
   assert.equal(afterStat.mode&0o777,beforeStat.mode&0o777,'The configured promisor alias must preserve read-only mode');
   assert.equal(git(root,['config','--get','remote.origin.url']),origin);
   assert.equal(git(root,['config','--get','remote.origin.promisor']),'true');
   assert.equal(git(root,['config','--get','remote.origin.partialclonefilter']),'blob:none');
  }
 }
});
