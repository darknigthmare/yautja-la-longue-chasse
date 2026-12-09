import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const exec=promisify(execFile),project=process.cwd(),linux={skip:process.platform!=='linux'};
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GIT_')));
const upstreams=[
  {name:'recastnavigation',url:'https://github.com/recastnavigation/recastnavigation.git',sha:'9f4ce64458dfae86e1239c525ddc219c4e9e06f1'},
  {name:'joltphysics',url:'https://github.com/jrouwe/JoltPhysics.git',sha:'33df8bcb0d86d9d502d972ff232372a3060e9639'},
  {name:'awesome-llm-apps',url:'https://github.com/Shubhamsaboo/awesome-llm-apps.git',sha:'416f8569c805fcde6125a2531760637be690f678'},
  {name:'Terrain3D',url:'https://github.com/TokisanGames/Terrain3D.git',sha:'69699ff0e3b629230dd1a0d7e6e7dda84cca2d26'},
].map(entry=>({...entry,path:'.external-sources/'+entry.name}));
async function git(root,args){
  return (await exec('git',['--no-replace-objects','-c','protocol.file.allow=always','-c','gc.auto=0','-c','maintenance.auto=false',...args],{
    cwd:root,env,timeout:20_000,maxBuffer:4*1024**2,
  })).stdout;
}
async function sourceSetting(entry,key){
  return (await git(project,['config','--file','.gitmodules','--get','submodule.'+entry.path+'.'+key])).trim();
}
async function identity(root){
  await git(root,['config','user.name','Optional upstream fixture']);
  await git(root,['config','user.email','fixture@example.invalid']);
}
async function fixture(t){
  const base=path.join(project,'work-local','v89');await fs.mkdir(base,{recursive:true});
  const holder=await fs.mkdtemp(path.join(base,'optional-upstream-fixture-'));
  t.after(async()=>{
    assert.equal(path.dirname(holder),base);
    assert(path.basename(holder).startsWith('optional-upstream-fixture-'));
    assert.equal(await fs.realpath(holder),holder);
    await fs.rm(holder,{recursive:true,force:true});
  });
  const donor=path.join(holder,'upstream'),source=path.join(holder,'superproject'),clone=path.join(holder,'clone');
  await fs.mkdir(donor);await fs.mkdir(source);
  await git(donor,['init','-q']);await identity(donor);
  await fs.writeFile(path.join(donor,'REFERENCE.txt'),'optional upstream fixture, no runtime scripts\n');
  await git(donor,['add','.']);await git(donor,['-c','commit.gpgsign=false','commit','-qm','real upstream fixture']);
  const upstreamSha=(await git(donor,['rev-parse','HEAD'])).trim();
  await git(source,['init','-q']);await identity(source);
  for(const entry of upstreams){
    await git(source,['submodule','add','--quiet','--name',entry.path,donor,entry.path]);
    await git(source,['config','--file','.gitmodules','submodule.'+entry.path+'.update',await sourceSetting(entry,'update')]);
  }
  await fs.writeFile(path.join(source,'GAME.txt'),'superproject runtime fixture\n');
  await git(source,['add','.']);await git(source,['-c','commit.gpgsign=false','commit','-qm','four real optional gitlinks']);
  const sha=(await git(source,['rev-parse','HEAD'])).trim();
  // Exercise standard Git's recursive clone using the source defaults. This
  // does not model or assert the flags used by Vercel's private clone service.
  await git(holder,['clone','--quiet','--recurse-submodules',source,clone]);
  return {holder,donor,source,clone,sha,upstreamSha};
}

test('four optional defaults preserve their exact public URLs and pinned gitlink commits',async()=>{
  const names=(await git(project,['config','--file','.gitmodules','--name-only','--get-regexp','^submodule\\..*\\.path$'])).trim().split('\n');
  assert.equal(names.length,upstreams.length);
  for(const entry of upstreams){
    assert.equal(await sourceSetting(entry,'path'),entry.path);
    assert.equal(await sourceSetting(entry,'url'),entry.url);
    assert.equal(await sourceSetting(entry,'update'),'none');
    const record=(await git(project,['ls-tree','-z','HEAD','--',entry.path])).replace(/\0$/,'');
    assert.equal(record,'160000 commit '+entry.sha+'\t'+entry.path);
  }
});

test('a genuine standard recursive clone honors all four inactive defaults without creating a module store',linux,async t=>{
  const f=await fixture(t);
  assert.equal((await git(f.clone,['rev-parse','HEAD'])).trim(),f.sha);
  const status=(await git(f.clone,['submodule','status'])).trimEnd().split('\n');
  assert.equal(status.length,upstreams.length);
  for(const entry of upstreams){
    assert(status.some(line=>line.startsWith('-'+f.upstreamSha+' '+entry.path)));
    assert.equal((await git(f.clone,['config','--get','submodule.'+entry.path+'.update'])).trim(),'none');
    await assert.rejects(fs.lstat(path.join(f.clone,entry.path,'REFERENCE.txt')),error=>error.code==='ENOENT');
  }
  await assert.rejects(fs.lstat(path.join(f.clone,'.git','modules')),error=>error.code==='ENOENT');
  await git(f.clone,['diff','--exit-code','HEAD']);
  assert.equal(await fs.readFile(path.join(f.clone,'GAME.txt'),'utf8'),'superproject runtime fixture\n');
});

test('explicit recursive checkout activates every pinned fixture module and preserves genuine superproject HEAD',linux,async t=>{
  const f=await fixture(t),beforeConfig=await fs.readFile(path.join(f.clone,'.gitmodules'));
  await git(f.clone,['submodule','update','--init','--recursive','--checkout','--',...upstreams.map(entry=>entry.path)]);
  for(const entry of upstreams){
    assert.equal((await git(path.join(f.clone,entry.path),['rev-parse','HEAD'])).trim(),f.upstreamSha);
    assert.equal(await fs.readFile(path.join(f.clone,entry.path,'REFERENCE.txt'),'utf8'),'optional upstream fixture, no runtime scripts\n');
  }
  assert.equal((await git(f.clone,['rev-parse','HEAD'])).trim(),f.sha);
  assert.deepEqual(await fs.readFile(path.join(f.clone,'.gitmodules')),beforeConfig);
  await git(f.clone,['diff','--exit-code','--ignore-submodules=none','HEAD']);
});
