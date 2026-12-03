/** Private, source-bound Git and document trees for faithful historical replays. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHistoricalLockedDependencyInstaller20261203} from './historical-locked-dependencies-20261203.mjs';
import {assertNoExternalGitPathOverrides,historicalGitEnvironment,attachHistoricalGitObjects,fetchHistoricalGitBlobs,historicalGitFailure} from './historical-git.mjs';

const ORIGIN='https://github.com/darknigthmare/yautja-la-longue-chasse.git';
const gitStates=new WeakMap(),docStates=new WeakMap();
const objectSha=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const local=file=>typeof file==='string'&&file&&!path.isAbsolute(file)&&!file.includes('\\')&&
 !/[\u0000-\u001f\u007f]/.test(file)&&file.split('/').every(part=>part&&part!=='.'&&part!=='..');
function git(root,args,{buffer=false}={}){
 const env=historicalGitEnvironment();
 try{const value=execFileSync('git',['-C',root,...args],{env,timeout:120000,maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']});
  return buffer?value:value.toString('utf8').trim();}
 catch(error){throw historicalGitFailure(error,{operation:args[0],label:'Private historical source',env});}
}
async function regular(root,file){
 assert(local(file));const absolute=path.join(root,file),stat=await fs.lstat(absolute);
 assert(stat.isFile()&&!stat.isSymbolicLink(),'Historical document must be a regular file: '+file);
 assert.equal(await fs.realpath(absolute),absolute,'Historical document traverses a symlink: '+file);
 return{absolute,stat};
}

/** For old capsules without frozen Git files only. Existing capsule Git is never replaced. */
export async function initializePrivateHistoricalGit20261203({root,repository,sourceCommit}){
 assertNoExternalGitPathOverrides();
 assert.match(sourceCommit,/^[a-f0-9]{40}$/);
 root=await fs.realpath(root);repository=await fs.realpath(repository);
 assert.notEqual(root,repository,'Historical Git must have a private root');
 assert.equal(await fs.lstat(path.join(root,'.git')).then(()=>true,error=>error.code==='ENOENT'?false:Promise.reject(error)),false,
  'Existing historical Git must not be overwritten');
 git(root,['init','--quiet']);
 await attachHistoricalGitObjects({root,objectRepository:repository});
 git(root,['remote','add','origin',ORIGIN]);
 git(root,['config','remote.origin.promisor','true']);
 git(root,['config','remote.origin.partialclonefilter','blob:none']);
 const env=historicalGitEnvironment();
 if(spawnSync('git',['-C',root,'cat-file','-e',sourceCommit+'^{commit}'],{env,stdio:'ignore'}).status!==0)
  git(root,['-c','protocol.file.allow=never','fetch','--no-tags','--depth=1','--filter=blob:none','origin',sourceCommit]);
 assert.equal(git(root,['cat-file','-t',sourceCommit]),'commit');
 git(root,['read-tree',sourceCommit]);
 await fs.writeFile(path.join(root,'.git/HEAD'),sourceCommit+'\n');
 const protectedFiles=[];
 for(const file of ['.git/HEAD','.git/config','.git/objects/info/alternates']){
  const target=path.join(root,file),bytes=await fs.readFile(target);
  await fs.chmod(target,0o444);protectedFiles.push({path:file,bytes});
 }
 const context=Object.freeze({root,sourceCommit});
 const indexRows=git(root,['ls-files','--stage','-z'],{buffer:true});
 gitStates.set(context,{root,repository,sourceCommit,protectedFiles,indexSha256:sha(indexRows)});
 await verifyPrivateHistoricalGit20261203(context);
 return context;
}
export async function verifyPrivateHistoricalGit20261203(context){
 const state=gitStates.get(context);assert(state,'Unrecognized private historical Git context');
 assert.equal(context.root,state.root);assert.equal(context.sourceCommit,state.sourceCommit);
 const gitDir=await fs.lstat(path.join(state.root,'.git'));assert(gitDir.isDirectory()&&!gitDir.isSymbolicLink());
 for(const row of state.protectedFiles){const {absolute,stat}=await regular(state.root,row.path);
  assert.equal(stat.mode&0o222,0,'Historical Git metadata is writable: '+row.path);
  assert((await fs.readFile(absolute)).equals(row.bytes),'Historical Git metadata changed: '+row.path);
 }
 await regular(state.root,'.git/index');
 assert.equal(sha(git(state.root,['ls-files','--stage','-z'],{buffer:true})),state.indexSha256,'Historical Git staged source changed');
 assert.equal(git(state.root,['rev-parse','HEAD']),state.sourceCommit);
 return{sourceCommit:state.sourceCommit,privateGit:true,currentRuntimeCovered:false};
}

/** Exact source Git namespace. Reuse matching local bytes, fetch only different/missing blobs privately. */
export async function materializeHistoricalDocuments20261203({root,repository,sourceCommit,sourceGit}){
 assertNoExternalGitPathOverrides();
 root=await fs.realpath(root);repository=await fs.realpath(repository);
 assert(sourceGit&&sourceGit.root===root&&sourceGit.sourceCommit===sourceCommit,'Documents require their own private source Git');
 await verifyPrivateHistoricalGit20261203(sourceGit);
 const directory=path.join(root,'docs');
 assert.equal(await fs.lstat(directory).then(()=>true,error=>error.code==='ENOENT'?false:Promise.reject(error)),false,
  'Historical documents must start in a new private namespace');
 const encoded=git(root,['ls-tree','-r','-z',sourceCommit,'--','docs'],{buffer:true}).toString('utf8');
 const rows=encoded.split('\0').filter(Boolean).map(line=>{
  const match=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line);assert(match,'Historical docs must be regular Git files');
  assert(local(match[3])&&match[3].startsWith('docs/'),'Historical document escaped docs');
  return{path:match[3],gitBlob:match[2],mode:match[1]};
 });
 assert(rows.length>0&&rows.length<=15000,'Historical document namespace exceeds its bound');
 assert.equal(new Set(rows.map(row=>row.path)).size,rows.length);
 const current=[],changed=[];
 for(const row of rows){
  const info=await fs.lstat(path.join(repository,row.path)).catch(error=>error.code==='ENOENT'?null:Promise.reject(error));
  if(!info){current.push({path:row.path,missing:true});changed.push(row);continue;}
  assert(info.isFile()&&!info.isSymbolicLink(),'Current evidence must be regular: '+row.path);
  assert.equal(await fs.realpath(path.join(repository,row.path)),path.join(repository,row.path));
  assert(info.size<=64*1024*1024,'Current document exceeds 64 MiB bound');
  const bytes=await fs.readFile(path.join(repository,row.path)),fingerprint={path:row.path,bytes:bytes.length,sha256:sha(bytes),gitBlob:objectSha(bytes)};
  current.push(fingerprint);if(fingerprint.gitBlob!==row.gitBlob)changed.push(row);
 }
 const fetched=fetchHistoricalGitBlobs({root,origin:'origin',blobShas:[...new Set(changed.map(row=>row.gitBlob))],
  env:historicalGitEnvironment(),timeout:120000,label:'Historical document preimages'});
 const currentMap=new Map(current.map(row=>[row.path,row])),expected=[];
 let total=0,copied=0,restored=0;
 await fs.mkdir(directory);
 for(const row of rows){
  const target=path.join(root,row.path);await fs.mkdir(path.dirname(target),{recursive:true});
  assert.equal(await fs.realpath(path.dirname(target)),path.dirname(target),'Historical document parent became a symlink');
  if(currentMap.get(row.path).gitBlob===row.gitBlob){
   await fs.copyFile(path.join(repository,row.path),target,constants.COPYFILE_FICLONE|constants.COPYFILE_EXCL);copied++;
  }else{
   const bytes=git(root,['cat-file','blob',row.gitBlob],{buffer:true});
   assert(bytes.length<=64*1024*1024,'Historical document exceeds 64 MiB bound');
   assert.equal(objectSha(bytes),row.gitBlob);await fs.writeFile(target,bytes,{flag:'wx'});restored++;
  }
  await fs.chmod(target,row.mode==='100755'?0o555:0o444);
  const bytes=await fs.readFile(target);assert.equal(objectSha(bytes),row.gitBlob,'Historical document differs from source tree');
  total+=bytes.length;assert(total<=2*1024**3,'Historical document tree exceeds 2 GiB bound');
  expected.push({...row,bytes:bytes.length,sha256:sha(bytes)});
 }
 const context=Object.freeze({root,sourceCommit});
 docStates.set(context,{root,repository,sourceCommit,sourceGit,current,expected,copied,restored,total,fetched});
 await verifyHistoricalDocuments20261203(context);
 return context;
}
export async function verifyHistoricalDocuments20261203(context){
 const state=docStates.get(context);assert(state,'Unrecognized historical document context');
 assert.equal(context.root,state.root);assert.equal(context.sourceCommit,state.sourceCommit);
 await verifyPrivateHistoricalGit20261203(state.sourceGit);
 const actual=[];
 async function walk(relative){
  for(const entry of await fs.readdir(path.join(state.root,relative),{withFileTypes:true})){
   const file=relative+'/'+entry.name;assert(!entry.isSymbolicLink(),'Historical document namespace contains a symlink');
   if(entry.isDirectory())await walk(file);else{assert(entry.isFile(),'Historical document namespace contains a special file');actual.push(file);}
  }
 }
 await walk('docs');assert.deepEqual(actual.sort(),state.expected.map(row=>row.path).sort(),'Historical document namespace changed');
 for(const row of state.expected){
  const {absolute,stat}=await regular(state.root,row.path);assert.equal(stat.mode&0o777,row.mode==='100755'?0o555:0o444,'Historical document mode changed');
  const bytes=await fs.readFile(absolute);assert.equal(bytes.length,row.bytes);assert.equal(sha(bytes),row.sha256);
  assert.equal(objectSha(bytes),row.gitBlob);
  const current=await fs.stat(path.join(state.repository,row.path)).catch(error=>error.code==='ENOENT'?null:Promise.reject(error));
  if(current)assert(stat.ino!==current.ino||stat.dev!==current.dev,'Historical document aliases current evidence');
 }
 for(const row of state.current){
  if(row.missing){assert.equal(await fs.lstat(path.join(state.repository,row.path)).then(()=>true,error=>error.code==='ENOENT'?false:Promise.reject(error)),false,'Missing current evidence was created');continue;}
  const {absolute}=await regular(state.repository,row.path),bytes=await fs.readFile(absolute);
  assert.equal(bytes.length,row.bytes,'Current evidence size changed during replay: '+row.path);
  assert.equal(sha(bytes),row.sha256,'Current evidence changed during replay: '+row.path);
 }
 return{sourceCommit:state.sourceCommit,documentsVerified:state.expected.length,bytes:state.total,
  copiedCurrent:state.copied,restoredGit:state.restored,requestedBlobs:state.fetched.requestedBlobs,
  fetchedBlobs:state.fetched.fetchedBlobs,currentRuntimeCovered:false};
}

/** Bind an actual installed package tree to the same immutable historical source. */
export async function installHistoricalContextDependencies20261203({root,sourceCommit}){
 assertNoExternalGitPathOverrides();assert.match(sourceCommit,/^[a-f0-9]{40}$/);
 const packageBlob=git(root,['rev-parse',sourceCommit+':package.json']);
 const lockBlob=git(root,['rev-parse',sourceCommit+':package-lock.json']);
 for(const [file,expected]of [['package.json',packageBlob],['package-lock.json',lockBlob]]){
  const {absolute}=await regular(root,file);
  assert.equal(objectSha(await fs.readFile(absolute)),expected,'Private dependency input differs from immutable source: '+file);
 }
 const installer=createHistoricalLockedDependencyInstaller20261203({packageBlob,lockBlob,sourceCommits:[sourceCommit]});
 const handle=await installer.prepare({sourceRoot:root,sourceCommit}),installed=await installer.verify(handle);
 return Object.freeze({nodeModules:installed.nodeModules,verify:()=>installer.verify(handle),
  recordCommand:command=>installer.recordCommand(handle,command)});
}

/** Hydrate only explicitly reviewed source files into the private object store in one batch. */
export async function primeHistoricalSourceFiles20261203({sourceGit,sourceCommit,paths}){
 assertNoExternalGitPathOverrides();await verifyPrivateHistoricalGit20261203(sourceGit);
 assert.match(sourceCommit,/^[a-f0-9]{40}$/);assert(Array.isArray(paths)&&paths.length>0&&paths.length<=10000);
 const wanted=[...new Set(paths)];assert(wanted.every(local),'Unsafe historical source selection');
 const env=historicalGitEnvironment(),root=sourceGit.root;
 if(spawnSync('git',['-C',root,'cat-file','-e',sourceCommit+'^{commit}'],{env,stdio:'ignore'}).status!==0)
  git(root,['-c','protocol.file.allow=never','fetch','--no-tags','--depth=1','--filter=blob:none','origin',sourceCommit]);
 const rows=git(root,['--literal-pathspecs','ls-tree','-r','-z',sourceCommit,'--',...wanted],{buffer:true}).toString('utf8')
  .split('\0').filter(Boolean).map(line=>{
   const match=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line);assert(match,'Historical source must be a regular Git blob');
   assert(wanted.includes(match[3]),'Unexpected historical source path');return{path:match[3],gitBlob:match[2]};
  });
 assert.equal(new Set(rows.map(row=>row.path)).size,wanted.length,'Historical source selection is incomplete');
 const fetched=fetchHistoricalGitBlobs({root,origin:'origin',blobShas:rows.map(row=>row.gitBlob),env,timeout:120000,label:'Historical source preimages'});
 await verifyPrivateHistoricalGit20261203(sourceGit);
 return{sourceCommit,files:rows.length,...fetched,currentRuntimeCovered:false};
}

/** Preserve both streams at this unchanged historical Node command boundary. */
export async function executeHistoricalNodeCommand20261203({root,args,dependencies=null,env,timeout=300000,maxBuffer=8*1024*1024,label='Historical assertions'}){
 assertNoExternalGitPathOverrides();assert(Array.isArray(args)&&args.every(value=>typeof value==='string'));
 assert(Number.isSafeInteger(timeout)&&timeout>0&&timeout<=300000,'Historical assertion timeout cannot be enlarged');
 assert(Number.isSafeInteger(maxBuffer)&&maxBuffer>0&&maxBuffer<=8*1024*1024,'Historical assertion output bound cannot be enlarged');
 const environment={...(env??historicalGitEnvironment())};delete environment.NODE_TEST_CONTEXT;assertNoExternalGitPathOverrides(environment);
 const run=spawnSync(process.execPath,args,{cwd:root,env:environment,encoding:'utf8',timeout,maxBuffer});
 const stdout=String(run.stdout??''),stderr=String(run.stderr??'');
 if(dependencies)await dependencies.recordCommand({args,stdout,stderr,exitCode:run.status,signal:run.signal??null});
 if(run.error||run.status!==0||run.signal){
  process.stdout.write(stdout);process.stderr.write(stderr);
  const failure=Error(label+' failed:\n'+stdout+stderr);
  Object.assign(failure,{stdout,stderr,status:run.status,signal:run.signal??null});
  if(run.error)failure.cause=run.error;
  throw failure;
 }
 return{stdout,stderr};
}
