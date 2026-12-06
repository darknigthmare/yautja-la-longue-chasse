import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {
  assertPrivateGitMountsV89,ensureSelfContainedGitFixtureV89,runEnsureSelfContainedGitV89,
} from '../scripts/ensure-self-contained-git-v89.mjs';

const exec=promisify(execFile),linux={skip:process.platform!=='linux'};
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GIT_')));
const sourceBytes=Buffer.from('original native sprite fixture\n');
async function git(root,args){
  return (await exec('git',['--no-replace-objects','-c','gc.auto=0','-c','maintenance.auto=false',...args],{cwd:root,env,timeout:15_000,maxBuffer:4*1024**2})).stdout;
}
async function fixture(t){
  const base=path.join(process.cwd(),'work-local','v89');
  await fs.mkdir(base,{recursive:true});
  const holder=await fs.mkdtemp(path.join(base,'git-self-contained-fixture-holder-'));
  const root=await fs.mkdtemp(path.join(base,'git-self-contained-fixture-'));
  await fs.chmod(root,0o700);
  t.after(async()=>{
    for(const dir of [root,holder]){
      assert(path.dirname(dir)===base&&path.basename(dir).startsWith('git-self-contained-fixture-'));
      await fs.rm(dir,{recursive:true,force:true});
    }
  });
  const donor=path.join(holder,'donor');await fs.mkdir(donor);
  await git(donor,['init','-q']);
  await git(donor,['config','user.name','Git fixture']);
  await git(donor,['config','user.email','fixture@example.invalid']);
  const asset='public/game/imports/v85/sprite.png';
  await fs.mkdir(path.dirname(path.join(donor,asset)),{recursive:true});
  await fs.writeFile(path.join(donor,asset),'first original\n');
  await git(donor,['add','.']);
  await git(donor,['-c','commit.gpgsign=false','commit','-qm','first real fixture commit']);
  await git(donor,['-c','tag.gpgsign=false','tag','-a','fixture-tag','-m','real annotated tag']);
  await fs.writeFile(path.join(donor,asset),sourceBytes);
  await git(donor,['add','.']);
  await git(donor,['-c','commit.gpgsign=false','commit','-qm','second real fixture commit']);
  await git(holder,['clone','--shared','--quiet',donor,root]);
  await fs.chmod(root,0o700);
  const sha=(await git(root,['rev-parse','HEAD'])).trim();
  const alternate=path.join(root,'.git','objects','info','alternates');
  const quarantine=alternate+'.self-contained-v89.quarantine';
  const originalPointer=await fs.readFile(alternate);
  const metadata=await snapshot(root);
  return {root,holder,donor,sha,asset,alternate,quarantine,originalPointer,metadata};
}
async function snapshot(root){
  const base=path.join(root,'.git'),files={};
  async function visit(file){
    const rel=path.relative(base,file);
    let stat;try{stat=await fs.lstat(file);}catch(error){if(error.code==='ENOENT'){files[rel]=null;return;}throw error;}
    if(stat.isDirectory()){files[rel]='/';if(file!==path.join(base,'objects'))for(const name of (await fs.readdir(file)).sort())await visit(path.join(file,name));}
    else files[rel]={bytes:(await fs.readFile(file)).toString('base64'),mode:stat.mode};
  }
  await visit(base);
  return files;
}
const normalize=(f,options={})=>ensureSelfContainedGitFixtureV89({fixtureRoot:f.root,sha:f.sha,env,...options});
async function unchanged(f){
  assert.deepEqual(await snapshot(f.root),f.metadata);
  assert.deepEqual(await fs.readFile(path.join(f.root,f.asset)),sourceBytes);
}
async function packs(f){
  const dir=path.join(f.root,'.git','objects','pack');
  return (await fs.readdir(dir)).filter(name=>name.endsWith('.pack')).map(name=>path.join(dir,name));
}
async function corruptFirstPack(f){
  const [file]=await packs(f);assert(file);
  await fs.chmod(file,0o644);
  const bytes=await fs.readFile(file);assert(bytes.length>32);bytes[12]^=0xff;
  await fs.writeFile(file,bytes);
}
async function absent(file){await assert.rejects(fs.lstat(file),error=>error.code==='ENOENT');}

test('genuine shared clone becomes autonomous; real HEAD, refs, index and source survive donor removal',linux,async t=>{
  const f=await fixture(t),result=await normalize(f);
  assert.equal(result.status,'materialized-self-contained');
  assert.equal(result.sha,f.sha);assert(result.objects>=7);assert.equal(result.alternatePreserved,true);
  await absent(f.alternate);
  assert.deepEqual(await fs.readFile(f.quarantine),f.originalPointer);
  await unchanged(f);
  await fs.rename(f.donor,f.donor+'-offline');
  await git(f.root,['fsck','--full','--no-dangling']);
  assert.deepEqual(Buffer.from(await git(f.root,['cat-file','blob','HEAD:'+f.asset])),sourceBytes);
  const before=await snapshot(f.root),again=await normalize(f);
  assert.equal(again.status,'already-self-contained');
  assert.deepEqual(await snapshot(f.root),before);
  assert.deepEqual(await fs.readFile(f.quarantine),f.originalPointer);
});

test('real shallow boundary and a staged loose object survive materialization unchanged',linux,async t=>{
  const f=await fixture(t);
  await git(f.root,['fetch','--quiet','--depth=1','origin',f.sha]);
  const shallow=await fs.readFile(path.join(f.root,'.git','shallow'));
  await fs.writeFile(path.join(f.root,'staged-only.txt'),'staged native input\n');
  await git(f.root,['add','staged-only.txt']);
  const staged=(await git(f.root,['rev-parse',':staged-only.txt'])).trim();
  f.metadata=await snapshot(f.root);
  await normalize(f);
  assert.deepEqual(await fs.readFile(path.join(f.root,'.git','shallow')),shallow);
  await unchanged(f);
  await fs.rename(f.donor,f.donor+'-offline');
  assert.equal(await git(f.root,['cat-file','blob',staged]),'staged native input\n');
  await git(f.root,['fsck','--full','--no-dangling']);
});

test('reflog-only real commit is materialized even when no branch points at it',linux,async t=>{
  const f=await fixture(t);
  await git(f.root,['config','user.name','Git fixture']);
  await git(f.root,['config','user.email','fixture@example.invalid']);
  await fs.writeFile(path.join(f.root,'reflog-only.txt'),'reflog preserved\n');
  await git(f.root,['add','reflog-only.txt']);
  await git(f.root,['-c','commit.gpgsign=false','commit','-qm','real reflog-only commit']);
  const reflogCommit=(await git(f.root,['rev-parse','HEAD'])).trim();
  await git(f.root,['reset','--hard',f.sha]);
  f.metadata=await snapshot(f.root);
  await normalize(f);await unchanged(f);
  await fs.rename(f.donor,f.donor+'-offline');
  assert.equal((await git(f.root,['cat-file','-t',reflogCommit])).trim(),'commit');
  await git(f.root,['fsck','--full','--no-dangling']);
});

test('missing LOCAL packs cannot be certified using the still-available donor',linux,async t=>{
  const f=await fixture(t);
  await assert.rejects(normalize(f,{hooks:{afterRepack:async()=>{
    const directory=path.join(f.root,'.git','objects','pack'),saved=path.join(f.holder,'removed-local-packs');
    await fs.mkdir(saved);
    for(const name of await fs.readdir(directory))await fs.rename(path.join(directory,name),path.join(saved,name));
  }}}),/absent from verified local packs|no verified local packs/);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  await absent(f.quarantine);
  assert.equal((await git(f.root,['rev-parse','HEAD'])).trim(),f.sha);
  assert.deepEqual(Buffer.from(await git(f.root,['cat-file','blob','HEAD:'+f.asset])),sourceBytes);
  await unchanged(f);
});

test('corrupt local pack fails before quarantine despite an intact donor',linux,async t=>{
  const f=await fixture(t);
  await assert.rejects(normalize(f,{hooks:{afterRepack:()=>corruptFirstPack(f)}}),/Git .*failed/);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  await absent(f.quarantine);
  await unchanged(f);
});

test('real repack failure leaves the alternate pointer and protected metadata intact',linux,async t=>{
  const f=await fixture(t);
  await assert.rejects(normalize(f,{hooks:{beforeRepack:()=>fs.rename(f.donor,f.donor+'-offline')}}),/Git .*failed/);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  await absent(f.quarantine);
  await unchanged(f);
});

test('capacity refusal occurs before any repack or alternate removal',linux,async t=>{
  const f=await fixture(t);let started=false;
  await assert.rejects(normalize(f,{available:async()=>({bavail:0n,bsize:1n}),hooks:{beforeRepack:()=>{started=true;}}}),/capacity/);
  assert.equal(started,false);assert.equal((await packs(f)).length,0);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  await absent(f.quarantine);await unchanged(f);
});

test('changed alternate is refused without replacing the concurrently changed pointer',linux,async t=>{
  const f=await fixture(t),changed=Buffer.concat([f.originalPointer,Buffer.from('\n')]);
  await assert.rejects(normalize(f,{hooks:{beforeQuarantine:()=>fs.writeFile(f.alternate,changed)}}),/alternate pointer changed/);
  assert.deepEqual(await fs.readFile(f.alternate),changed);
  await absent(f.quarantine);await unchanged(f);
});

test('fsck after quarantine really uses local objects; corruption restores the exact pointer and retains quarantine',linux,async t=>{
  const f=await fixture(t);
  await assert.rejects(normalize(f,{hooks:{afterQuarantine:async()=>{
    await absent(f.alternate);
    await corruptFirstPack(f);
  }}}),/Git .*failed/);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  assert.deepEqual(await fs.readFile(f.quarantine),f.originalPointer);
  await unchanged(f);
});

test('rollback never overwrites a new pointer created after quarantine',linux,async t=>{
  const f=await fixture(t),newPointer=Buffer.from('/new-concurrent-pointer\n');
  await assert.rejects(normalize(f,{hooks:{afterQuarantine:async()=>{
    await fs.writeFile(f.alternate,newPointer);throw new Error('injected failure after quarantine');
  }}}),/pointer restoration refused/);
  assert.deepEqual(await fs.readFile(f.alternate),newPointer);
  assert.deepEqual(await fs.readFile(f.quarantine),f.originalPointer);
});

test('pack modification with restored mtime is refused using ctime before alternate removal',linux,async t=>{
  const f=await fixture(t),stamp=1_700_000_000;let pack;
  await assert.rejects(normalize(f,{hooks:{
    afterRepack:async()=>{
      [pack]=await packs(f);assert(pack);
      await fs.chmod(pack,0o644);
      await fs.utimes(pack,stamp,stamp);
    },
    beforeQuarantine:async()=>{
      const before=await fs.stat(pack,{bigint:true});
      const handle=await fs.open(pack,'r+');
      try{const byte=Buffer.alloc(1);await handle.read(byte,0,1,12);byte[0]^=0xff;await handle.write(byte,0,1,12);}
      finally{await handle.close();}
      await fs.utimes(pack,stamp,stamp);
      const after=await fs.stat(pack,{bigint:true});
      assert.equal(after.mtimeNs,before.mtimeNs);
      assert.notEqual(after.ctimeNs,before.ctimeNs);
    },
  }}),/verified local pack changed/);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  await absent(f.quarantine);await unchanged(f);
});

test('quarantine creation is exclusive and never overwrites a late sentinel',linux,async t=>{
  const f=await fixture(t),sentinel=Buffer.from('concurrent quarantine owner\n');
  await assert.rejects(normalize(f,{hooks:{beforeQuarantine:()=>fs.writeFile(f.quarantine,sentinel)}}),/EEXIST/);
  assert.deepEqual(await fs.readFile(f.quarantine),sentinel);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  await unchanged(f);
});

test('symlinks and hardlinks outside objects are also refused',linux,async t=>{
  for(const kind of ['symlink','hardlink']){
    const f=await fixture(t),file=path.join(f.root,'.git','info','exclude'),other=path.join(f.holder,'private-exclude');
    if(kind==='symlink'){await fs.rename(file,other);await fs.symlink(other,file);}
    else await fs.link(file,other);
    await assert.rejects(normalize(f),/linked|non-private/);
    assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
    await absent(f.quarantine);
  }
});

test('symlink and hardlink alternate pointers are refused without following or unlinking them',linux,async t=>{
  for(const kind of ['symlink','hardlink']){
    const f=await fixture(t),other=path.join(f.holder,'pointer-copy');
    if(kind==='symlink'){await fs.rename(f.alternate,other);await fs.symlink(other,f.alternate);}
    else await fs.link(f.alternate,other);
    await assert.rejects(normalize(f),/linked|private|special/);
    assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
    assert.deepEqual(await fs.readFile(other),f.originalPointer);
    await absent(f.quarantine);
  }
});

test('a hardlinked unrelated object and world-writable object store are refused',linux,async t=>{
  {
    const f=await fixture(t),file=path.join(f.root,'.git','objects','info','unrelated');
    await fs.writeFile(file,'private');await fs.link(file,path.join(f.holder,'shared-object'));
    await assert.rejects(normalize(f),/linked or special local object/);
    assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  }
  {
    const f=await fixture(t);await fs.chmod(path.join(f.root,'.git','objects'),0o777);
    await assert.rejects(normalize(f),/privately owned/);
    assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  }
});

test('same-volume, escaped and exact .git mounts are refused by actual mount parser',()=>{
  const root='/vercel/path0',ordinary='1 1 8:1 / / rw - ext4 /dev/root rw\n';
  assert.doesNotThrow(()=>assertPrivateGitMountsV89(root,ordinary));
  for(const point of ['.git','.git/objects','.git/objects/pack','.git/objects/escaped\\040name']){
    const mounts=ordinary+'2 1 8:1 /external '+root+'/'+point+' rw shared:3 - ext4 /dev/root rw\n';
    assert.throws(()=>assertPrivateGitMountsV89(root,mounts),/mounted Git metadata/);
  }
  assert.doesNotThrow(()=>assertPrivateGitMountsV89(root,ordinary+'2 1 8:1 /external '+root+'/.git-other rw - ext4 /dev/root rw\n'));
  assert.throws(()=>assertPrivateGitMountsV89(root,'malformed'),/malformed mount/);
});

test('shared metadata, grafts and packed replacement refs are refused',linux,async t=>{
  for(const marker of ['worktrees','modules']){
    const f=await fixture(t);await fs.mkdir(path.join(f.root,'.git',marker));
    await assert.rejects(normalize(f),new RegExp('shared, replaced, grafted or locked Git metadata: '+marker+'$'));
    assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  }
  {
    const f=await fixture(t);await fs.writeFile(path.join(f.root,'.git','info','grafts'),'');
    await assert.rejects(normalize(f),/shared, replaced, grafted or locked Git metadata: info\/grafts$/);
  }
  {
    const f=await fixture(t);await git(f.root,['replace',f.sha,(await git(f.root,['rev-parse','HEAD~1'])).trim()]);
    await git(f.root,['pack-refs','--all']);await fs.rmdir(path.join(f.root,'.git','refs','replace'));
    await assert.rejects(normalize(f),/replacement refs/);
  }
});

test('external Git environment, included config and promisor configuration are refused',linux,async t=>{
  {
    const f=await fixture(t);
    await assert.rejects(normalize(f,{env:{...env,GIT_OBJECT_DIRECTORY:path.join(f.donor,'.git','objects')}}),/external Git environment/);
    await unchanged(f);
  }
  for(const key of ['include.path','remote.origin.promisor','core.alternateRefsCommand']){
    const f=await fixture(t),value=key==='include.path'?path.join(f.holder,'empty-config'):key==='remote.origin.promisor'?'true':'false';
    if(key==='include.path')await fs.writeFile(value,'');
    await git(f.root,['config',key,value]);
    await assert.rejects(normalize(f),/partial, included or external Git configuration/);
    assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
    await absent(f.quarantine);
  }
});

test('SHA mismatch, exhausted total budget and graph bounds fail before alternate removal',linux,async t=>{
  const f=await fixture(t);
  await assert.rejects(normalize(f,{sha:'a'.repeat(40)}),/differs from genuine HEAD/);
  await assert.rejects(normalize(f,{limits:{totalMs:0}}),/total time limit/);
  await assert.rejects(normalize(f,{limits:{maxObjects:1}}),/graph limit/);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  await absent(f.quarantine);await unchanged(f);
});

test('protected metadata change after repack cannot be reported as a successful normalization',linux,async t=>{
  const f=await fixture(t);
  await assert.rejects(normalize(f,{hooks:{afterRepack:()=>fs.appendFile(path.join(f.root,'.git','config'),'\n# concurrent change\n')}}),/metadata changed/);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);await absent(f.quarantine);
});

test('byte-identical metadata rewrite with restored mtime is still refused',linux,async t=>{
  const f=await fixture(t),config=path.join(f.root,'.git','config'),stamp=1_700_000_000;
  await fs.utimes(config,stamp,stamp);f.metadata=await snapshot(f.root);
  await assert.rejects(normalize(f,{hooks:{afterRepack:async()=>{
    const bytes=await fs.readFile(config),before=await fs.stat(config,{bigint:true});
    await fs.writeFile(config,bytes);await fs.utimes(config,stamp,stamp);
    const after=await fs.stat(config,{bigint:true});
    assert.equal(after.mtimeNs,before.mtimeNs);assert.notEqual(after.ctimeNs,before.ctimeNs);
  }}}),/metadata changed/);
  assert.deepEqual(await fs.readFile(f.alternate),f.originalPointer);
  await absent(f.quarantine);await unchanged(f);
});

test('fixture export refuses real project roots and increasing production limits',linux,async t=>{
  await assert.rejects(ensureSelfContainedGitFixtureV89({fixtureRoot:process.cwd(),sha:'a'.repeat(40)}),/only self-created private Git fixtures/);
  const f=await fixture(t);
  await assert.rejects(normalize(f,{limits:{maxObjects:Number.MAX_SAFE_INTEGER}}),/only lower production limits/);
});

test('local CLI stays inert even with a spoofed VERCEL flag',async()=>{
  const prior=process.env.VERCEL;process.env.VERCEL='1';
  try{assert.deepEqual(await runEnsureSelfContainedGitV89(),{status:'skipped',reason:'not-exact-linux-vercel-build-root'});}
  finally{if(prior===undefined)delete process.env.VERCEL;else process.env.VERCEL=prior;}
});
