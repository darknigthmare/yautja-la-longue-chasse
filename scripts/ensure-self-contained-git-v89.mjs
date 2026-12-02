/**
 * Materialize a genuine borrowed Git clone before the unchanged V89 guards.
 * Never changes HEAD, refs, index, config, shallow boundaries or asset bytes.
 * Production mutation is restricted to the literal Linux Vercel checkout.
 */
import * as fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const BUILD_ROOT='/vercel/path0';
const QUARANTINE='alternates.self-contained-v89.quarantine';
const GIB=1024**3;
const LIMITS=Object.freeze({
  totalMs:300_000,commandMs:120_000,maxOutputBytes:64*1024**2,
  maxObjects:500_000,maxFiles:600_000,maxObjectBytes:512*1024**2,
  maxRequiredBytes:48*GIB,maxLocalBytes:64*GIB,maxMetadataBytes:128*1024**2,
  reserveBytes:GIB,
});
const inside=(root,target)=>{const rel=path.relative(root,target);return rel===''||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep));};
const same=(a,b)=>a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mode===b.mode&&a.nlink===b.nlink&&a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs&&a.uid===b.uid&&a.gid===b.gid;
const snapshotStat=stat=>Object.fromEntries(['dev','ino','size','mode','nlink','mtimeNs','ctimeNs','uid','gid'].map(key=>[key,String(stat[key])]));
const fail=message=>{throw new Error('Self-contained Git refused: '+message);};
const missing=error=>error.code==='ENOENT';
function alive(context){if(Date.now()>=context.deadline)fail('total time limit reached');}
async function statOrNull(file){try{return await fs.lstat(file,{bigint:true});}catch(error){if(missing(error))return null;throw error;}}
async function literal(root,target,{optional=false}={}){
  if(!inside(root,target))fail('external metadata path');
  let current=root;
  for(const part of ['',...path.relative(root,target).split(path.sep).filter(Boolean)]){
    if(part)current=path.join(current,part);
    const stat=await statOrNull(current);
    if(!stat&&optional)return null;
    if(!stat||stat.isSymbolicLink())fail('missing or linked metadata path');
    if(current!==target&&!stat.isDirectory())fail('non-directory metadata ancestor');
  }
  if(await fs.realpath(target)!==target)fail('non-literal metadata path');
  return fs.lstat(target,{bigint:true});
}
/** st_dev alone does not detect same-volume bind mounts. */
export function assertPrivateGitMountsV89(root,mountinfo){
  if(!path.posix.isAbsolute(root)||path.posix.normalize(root)!==root||!mountinfo.trim())fail('literal mount information required');
  const git=path.posix.join(root,'.git');
  for(const line of mountinfo.trim().split('\n')){
    const separator=line.indexOf(' - '),fields=line.slice(0,separator).split(' ');
    if(separator<0||fields.length<6||!/^\d+$/.test(fields[0])||!/^\d+:\d+$/.test(fields[2]))fail('malformed mount information');
    const point=fields[4].replace(/\\([0-7]{3})/g,(_,octal)=>String.fromCharCode(parseInt(octal,8)));
    if(!path.posix.isAbsolute(point)||path.posix.normalize(point)!==point)fail('non-literal mount point');
    if(inside(git,point))fail('mounted Git metadata, including bind mounts');
  }
}
async function checkMounts(root,context){
  alive(context);
  const bytes=await fs.readFile('/proc/self/mountinfo','utf8');
  if(bytes.length>4*1024**2)fail('mount information limit');
  assertPrivateGitMountsV89(root,bytes);
}
function command(root,args,context,input=''){
  alive(context);
  const timeout=Math.min(context.limits.commandMs,context.deadline-Date.now());
  return new Promise((resolve,reject)=>{
    const child=spawn('git',['--no-replace-objects','-c','gc.auto=0','-c','maintenance.auto=false',...args],{
      cwd:root,env:context.env,stdio:['pipe','pipe','pipe'],shell:false,detached:process.platform==='linux',
    });
    let count=0,error=null;const stdout=[];
    const abort=message=>{
      if(error)return;
      error=new Error('Self-contained Git refused: '+message);
      try{if(process.platform==='linux'&&child.pid)process.kill(-child.pid,'SIGKILL');else child.kill('SIGKILL');}catch(killError){if(killError.code!=='ESRCH')error=killError;}
    };
    const timer=setTimeout(()=>abort('Git command time limit'),timeout);
    child.stdout.on('data',chunk=>{
      count+=chunk.length;
      if(count>context.limits.maxOutputBytes)abort('Git command output limit');else stdout.push(chunk);
    });
    child.stderr.on('data',chunk=>{count+=chunk.length;if(count>context.limits.maxOutputBytes)abort('Git command output limit');});
    child.stdin.on('error',stdinError=>{if(stdinError.code!=='EPIPE')abort('Git command input failure');});
    child.on('error',spawnError=>{error=spawnError;});
    child.on('close',(code,signal)=>{
      clearTimeout(timer);
      if(error||code!==0||signal)reject(error??new Error('Self-contained Git refused: Git '+args.find(arg=>!arg.startsWith('-'))+' failed'));
      else resolve(Buffer.concat(stdout).toString('utf8'));
    });
    child.stdin.end(input);
  });
}
async function hashMetadata(root,file,context){
  alive(context);
  const stat=await literal(root,file,{optional:true});
  if(!stat)return null;
  if(!stat.isFile()||stat.nlink!==1n||stat.uid!==BigInt(process.getuid())||(stat.mode&0o022n)!==0n||stat.size>BigInt(context.limits.maxMetadataBytes)||file.endsWith('.lock'))fail('non-private, locked or oversized protected metadata');
  const handle=await fs.open(file,constants.O_RDONLY|(constants.O_NOFOLLOW??0));
  try{
    if(!same(stat,await handle.stat({bigint:true})))fail('protected metadata changed before hashing');
    const hash=createHash('sha256');
    for await(const chunk of handle.createReadStream({autoClose:false})){alive(context);hash.update(chunk);}
    if(!same(stat,await handle.stat({bigint:true})))fail('protected metadata changed during hashing');
    return {hash:hash.digest('hex'),stat:snapshotStat(stat)};
  }finally{await handle.close();}
}
async function protectedMetadata(root,context){
  const git=path.join(root,'.git'),result={};let count=0;
  async function visit(file){
    alive(context);
    if(++count>context.limits.maxFiles)fail('protected metadata file limit');
    const stat=await literal(root,file,{optional:true}),relative=path.relative(git,file);
    if(!stat){result[relative]=null;return;}
    if(stat.isDirectory()){
      if(stat.uid!==BigInt(process.getuid())||(stat.mode&0o022n)!==0n)fail('non-private metadata directory');
      result[relative]=file===path.join(git,'objects')?'/':{directory:snapshotStat(stat)};
      if(file!==path.join(git,'objects'))for(const name of (await fs.readdir(file)).sort())await visit(path.join(file,name));
    }else result[relative]=await hashMetadata(root,file,context);
  }
  await visit(git);
  return JSON.stringify(result);
}
async function scanObjects(root,context){
  const objectRoot=path.join(root,'.git','objects'),files=new Map();let count=0,bytes=0n;
  async function visit(file){
    alive(context);
    if(++count>context.limits.maxFiles)fail('local object file limit');
    const stat=await literal(root,file);
    if(typeof process.getuid==='function'&&(stat.uid!==BigInt(process.getuid())||(stat.mode&0o022n)!==0n))fail('Git objects are not privately owned');
    if(stat.isDirectory()){for(const name of (await fs.readdir(file)).sort())await visit(path.join(file,name));return;}
    if(!stat.isFile()||stat.nlink!==1n)fail('linked or special local object');
    if(file.endsWith('.lock')||file.endsWith('.promisor'))fail('locked or partial local object store');
    bytes+=stat.size;
    if(bytes>BigInt(context.limits.maxLocalBytes))fail('local object size limit');
    files.set(file,stat);
  }
  await visit(objectRoot);
  return files;
}
async function identity(root,context){
  const head=(await command(root,['rev-parse','--verify','HEAD^{commit}'],context)).trim();
  const tree=(await command(root,['rev-parse','--verify','HEAD^{tree}'],context)).trim();
  if(!/^[a-f0-9]{40}$/.test(head)||head!==context.sha||!/^[a-f0-9]{40}$/.test(tree))fail('deployment SHA differs from genuine HEAD');
  return {head,tree,metadata:await protectedMetadata(root,context)};
}
async function assertIdentity(root,context,before){
  const after=await identity(root,context);
  if(JSON.stringify(after)!==JSON.stringify(before))fail('HEAD, tree, refs, index, config, logs or shallow metadata changed');
}
async function preflight(root,context){
  alive(context);
  if(Object.keys(context.env).some(key=>key.startsWith('GIT_')&&context.env[key]!==undefined))fail('external Git environment');
  const rootStat=await literal(root,root),git=path.join(root,'.git');
  const gitStat=await literal(root,git);
  if(!rootStat.isDirectory()||!gitStat.isDirectory()||gitStat.uid!==BigInt(process.getuid())||(gitStat.mode&0o022n)!==0n)fail('private standalone checkout required');
  await checkMounts(root,context);
  const gitDir=(await command(root,['rev-parse','--absolute-git-dir'],context)).trim();
  const common=(await command(root,['rev-parse','--git-common-dir'],context)).trim();
  if(path.resolve(gitDir)!==git||path.resolve(root,common)!==git)fail('shared Git metadata');
  for(const name of ['worktrees','commondir','modules','reftable','info/grafts','refs/replace','index.lock','config.lock','HEAD.lock','shallow.lock'])
    if(await literal(root,path.join(git,name),{optional:true}))fail('shared, replaced, grafted or locked Git metadata: '+name);
  const refs=await command(root,['for-each-ref','--format=%(refname)'],context);
  if(refs.split('\n').some(ref=>ref.startsWith('refs/replace/')))fail('replacement refs');
  const config=await command(root,['config','--list','--null','--includes'],context);
  if(/(?:^|\0)(?:extensions\.(?:partialclone|worktreeconfig|refstorage)|remote\.[^\0\n]+\.promisor|include(?:if\.[^\0\n]+)?\.path|core\.(?:worktree|alternaterefscommand|alternaterefsprefixes))\n/i.test(config))fail('partial, included or external Git configuration');
  await scanObjects(root,context);
  return identity(root,context);
}
async function requiredObjects(root,context){
  const output=await command(root,['rev-list','--objects','--all','--reflog','--indexed-objects','--no-object-names','--missing=error'],context);
  const ids=new Set(output.trim().split('\n').filter(Boolean));
  if(!ids.size||ids.size>context.limits.maxObjects||[...ids].some(id=>!/^[a-f0-9]{40}$/.test(id)))fail('required object graph limit or invalid object');
  const sizes=await command(root,['cat-file','--batch-check=%(objectname) %(objecttype) %(objectsize)'],context,[...ids].join('\n')+'\n');
  const lines=sizes.trim().split('\n');let bytes=0n;
  if(lines.length!==ids.size)fail('incomplete object sizing');
  const seen=new Set();
  for(const line of lines){
    const match=/^([a-f0-9]{40}) (blob|tree|commit|tag) (\d+)$/.exec(line);
    if(!match||!ids.has(match[1])||seen.has(match[1]))fail('missing or invalid required object');
    const size=BigInt(match[3]);seen.add(match[1]);bytes+=size;
    if(size>BigInt(context.limits.maxObjectBytes)||bytes>BigInt(context.limits.maxRequiredBytes))fail('required object byte limit');
  }
  return {ids,bytes};
}
async function verifyLocalPacks(root,context,required){
  await checkMounts(root,context);
  const files=await scanObjects(root,context),verified=new Set(),proof=new Map();
  const packRoot=path.join(root,'.git','objects','pack');
  for(const [index,stat] of files){
    if(path.dirname(index)!==packRoot||!/^pack-[a-f0-9]{40}\.idx$/.test(path.basename(index)))continue;
    const pack=index.slice(0,-4)+'.pack',packStat=files.get(pack);
    if(!packStat)fail('local pack index has no private local pack');
    const output=await command(root,['verify-pack','-v',index],context);
    for(const line of output.split('\n')){
      const match=/^([a-f0-9]{40})[ \t]+(blob|tree|commit|tag)[ \t]+\d+[ \t]+\d+[ \t]+\d+(?:[ \t]+\d+[ \t]+[a-f0-9]{40})?[ \t]*$/.exec(line);
      if(match){verified.add(match[1]);if(verified.size>context.limits.maxObjects)fail('verified object count limit');}
    }
    proof.set(index,stat);proof.set(pack,packStat);
  }
  // repack -a must pack every required object. Loose-only entries never certify
  // independence: they are bounded by scanObjects but cannot mask a missing pack.
  for(const id of required.ids)if(!verified.has(id))fail('required object absent from verified local packs');
  if(!proof.size)fail('no verified local packs');
  await unchangedPacks(root,context,proof);
  return proof;
}
async function unchangedPacks(root,context,proof){
  await checkMounts(root,context);
  for(const [file,stat] of proof){alive(context);if(!same(stat,await literal(root,file)))fail('verified local pack changed');}
}
async function readAlternate(root,file,context){
  const stat=await literal(root,file);
  if(!stat.isFile()||stat.nlink!==1n||stat.size>65536n||stat.uid!==BigInt(process.getuid())||(stat.mode&0o022n)!==0n)fail('non-private alternate pointer');
  const handle=await fs.open(file,constants.O_RDONLY|(constants.O_NOFOLLOW??0));
  try{
    if(!same(stat,await handle.stat({bigint:true})))fail('alternate changed before read');
    const bytes=Buffer.alloc(Number(stat.size));let offset=0;
    while(offset<bytes.length){const read=await handle.read(bytes,offset,bytes.length-offset,null);if(!read.bytesRead)fail('alternate truncated during read');offset+=read.bytesRead;}
    if(!same(stat,await handle.stat({bigint:true})))fail('alternate changed during read');
    if(!bytes.length||bytes.includes(0)||bytes.toString('utf8').includes('\ufffd'))fail('invalid alternate pointer');
    alive(context);return {stat,bytes};
  }finally{await handle.close();}
}
async function sameAlternate(root,file,context,before){
  const now=await readAlternate(root,file,context);
  if(!same(before.stat,now.stat)||!before.bytes.equals(now.bytes))fail('alternate pointer changed');
}
async function restoreAlternate(root,alternate,quarantine,context,before,quarantineProof){
  // Never overwrite a concurrently created pointer. The quarantined bytes are
  // retained even after rollback; no shared object store is removed or altered.
  await literal(root,path.dirname(alternate));
  await sameAlternate(root,quarantine,context,quarantineProof);
  const handle=await fs.open(alternate,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|(constants.O_NOFOLLOW??0),Number(before.stat.mode&0o777n));
  try{await handle.writeFile(before.bytes);await handle.chmod(Number(before.stat.mode&0o777n));await handle.sync();}finally{await handle.close();}
}
async function normalize(root,sha,{limits=LIMITS,env=process.env,hooks={},available}={}){
  if(!/^[a-f0-9]{40}$/.test(sha??''))fail('valid deployment commit required');
  const context={sha,limits,env,deadline:Date.now()+limits.totalMs};
  const before=await preflight(root,context),alternate=path.join(root,'.git','objects','info','alternates');
  if(!(await literal(root,alternate,{optional:true})))return {status:'already-self-contained',sha:before.head,tree:before.tree};
  const quarantine=path.join(path.dirname(alternate),QUARANTINE);
  if(await literal(root,quarantine,{optional:true}))fail('existing alternate quarantine with active borrowing');
  const saved=await readAlternate(root,alternate,context),required=await requiredObjects(root,context);
  const info=available?await available():await fs.statfs(root,{bigint:true});
  const free=info.bavail*info.bsize,needed=required.bytes*2n+BigInt(limits.reserveBytes);
  if(free<needed)fail('insufficient private checkout capacity for bounded repack');
  let quarantined=false,quarantineProof;
  try{
    await hooks.beforeRepack?.();
    await command(root,['-c','pack.threads=1','-c','pack.windowMemory=64m','-c','pack.deltaCacheSize=32m','repack','-a','-n','--window=0','--depth=0','--max-pack-size=512m','--no-write-bitmap-index'],context);
    await hooks.afterRepack?.();
    const proof=await verifyLocalPacks(root,context,required);
    await assertIdentity(root,context,before);
    await hooks.beforeQuarantine?.();
    await sameAlternate(root,alternate,context,saved);
    await unchangedPacks(root,context,proof);
    const handle=await fs.open(quarantine,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|(constants.O_NOFOLLOW??0),Number(saved.stat.mode&0o777n));
    try{await handle.writeFile(saved.bytes);await handle.chmod(Number(saved.stat.mode&0o777n));await handle.sync();}finally{await handle.close();}
    quarantineProof=await readAlternate(root,quarantine,context);
    if(!saved.bytes.equals(quarantineProof.bytes))fail('quarantine copy differs from alternate');
    await sameAlternate(root,alternate,context,saved);
    await fs.unlink(alternate);quarantined=true;
    await sameAlternate(root,quarantine,context,quarantineProof);
    await hooks.afterQuarantine?.();
    await command(root,['fsck','--full','--no-dangling','--no-progress'],context);
    await scanObjects(root,context);
    await unchangedPacks(root,context,proof);
    await assertIdentity(root,context,before);
    if(await literal(root,alternate,{optional:true}))fail('alternate reappeared during local verification');
    await sameAlternate(root,quarantine,context,quarantineProof);
    return {status:'materialized-self-contained',sha:before.head,tree:before.tree,objects:required.ids.size,requiredBytes:String(required.bytes),alternatePreserved:true};
  }catch(error){
    if(quarantined){
      // A fresh rollback budget only permits restoring the saved pointer; it
      // does not allow more materialization, verification or a successful result.
      const rollback={...context,deadline:Date.now()+5000};
      try{await restoreAlternate(root,alternate,quarantine,rollback,saved,quarantineProof);}
      catch(restoreError){throw new AggregateError([error,restoreError],'Self-contained Git failed; quarantine preserved and pointer restoration refused');}
    }
    throw error;
  }
}
export async function ensureSelfContainedGitFixtureV89({fixtureRoot,sha,limits={},hooks={},available,env=process.env}){
  if(process.platform!=='linux')fail('Linux private fixtures required');
  const project=await fs.realpath(process.cwd()),base=path.join(project,'work-local','v89'),root=path.resolve(fixtureRoot);
  if(!inside(base,root)||root===base||!path.basename(root).startsWith('git-self-contained-fixture-'))fail('only self-created private Git fixtures allowed');
  const stat=await literal(project,root);
  if(!stat.isDirectory()||(stat.mode&0o077n)!==0n||stat.uid!==BigInt(process.getuid()))fail('private fixture owner and mode required');
  for(const [key,value] of Object.entries(limits))if(!(key in LIMITS)||!Number.isSafeInteger(value)||value<0||value>LIMITS[key])fail('fixture limits may only lower production limits');
  return normalize(root,sha,{limits:{...LIMITS,...limits},hooks,available,env});
}
export async function runEnsureSelfContainedGitV89(){
  if(process.env.VERCEL!=='1'||process.platform!=='linux'||process.cwd()!==BUILD_ROOT||await fs.realpath(process.cwd())!==BUILD_ROOT)
    return {status:'skipped',reason:'not-exact-linux-vercel-build-root'};
  if(process.env.VERCEL_GIT_PROVIDER!=='github'||process.env.VERCEL_GIT_REPO_OWNER!=='darknigthmare'||process.env.VERCEL_GIT_REPO_SLUG!=='yautja-la-longue-chasse')
    fail('unexpected published repository');
  return normalize(BUILD_ROOT,process.env.VERCEL_GIT_COMMIT_SHA);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(await runEnsureSelfContainedGitV89()));}
  catch(error){console.error(error instanceof Error?error.message:'Self-contained Git failed');process.exitCode=1;}
}
