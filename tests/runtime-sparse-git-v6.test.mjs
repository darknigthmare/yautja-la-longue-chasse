import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fingerprintV112} from '../scripts/snapshot-runtime-v112.mjs';
import {collectRecipeInputsV113} from '../scripts/snapshot-runtime-v113.mjs';
import {withSparseGitRuntimeV6, readRuntimeInputV6, runtimeInputIsFileV6} from '../scripts/lib/runtime-sparse-git-v6.mjs';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'runtime-sparse-v6-'));
  t.after(() => fs.rm(root, {recursive:true,force:true}));
  const git = (...args) => execFileSync('git', ['-C',root,...args], {encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  git('init','-q');
  await fs.mkdir(path.join(root,'public/game'),{recursive:true});
  await fs.mkdir(path.join(root,'scripts'),{recursive:true});
  await fs.writeFile(path.join(root,'public/game/original.bin'),Buffer.alloc(1024*1024+31,173));
  await fs.writeFile(path.join(root,'scripts/recipe.mjs'),"export { value } from './values.json';\n");
  await fs.writeFile(path.join(root,'scripts/values.json'),'{"value":7}\n');
  git('add','.');git('-c','user.name=Runtime QA','-c','user.email=runtime-qa@example.invalid','commit','-qm','Exact fixture');
  const sourceCommit=git('rev-parse','HEAD');
  const omit = async file => {git('update-index','--skip-worktree',file);await fs.rm(path.join(root,file));};
  return {root,git,sourceCommit,omit};
}

test('optional sparse fingerprint streams the exact blob and equals the ordinary filesystem reader',async t=>{
  const f=await fixture(t),file='public/game/original.bin';
  const ordinary=await fingerprintV112(f.root,file);
  await f.omit(file);
  await assert.rejects(fingerprintV112(f.root,file),{code:'ENOENT'});
  const result=await withSparseGitRuntimeV6(f,()=>fingerprintV112(f.root,file));
  assert.deepEqual(result.value,ordinary);
  assert.equal(result.gitRead.files,1);assert.equal(result.gitRead.bytes,ordinary.bytes);
  assert.equal(result.gitRead.entries[0].gitBlob,f.git('rev-parse',f.sourceCommit+':'+file));
  assert.equal(result.gitRead.materializedFiles,0);assert.equal(result.gitRead.fetchedObjects,0);
  await assert.rejects(fs.stat(path.join(f.root,file)),{code:'ENOENT'});
});

test('mounted bytes always win over the Git fallback and deleted non-sparse files still fail',async t=>{
  const f=await fixture(t),file='public/game/original.bin';
  await f.omit(file);await fs.writeFile(path.join(f.root,file),'changed in working tree');
  const ordinary=await fingerprintV112(f.root,file);
  const result=await withSparseGitRuntimeV6(f,()=>fingerprintV112(f.root,file));
  assert.deepEqual(result.value,ordinary);assert.equal(result.gitRead.files,0);
  f.git('update-index','--no-skip-worktree',file);await fs.rm(path.join(f.root,file));
  await assert.rejects(withSparseGitRuntimeV6(f,()=>fingerprintV112(f.root,file)),{code:'ENOENT'});
});

test('the existing V113 recipe walker retains real transitive imports in a sparse checkout',async t=>{
  const f=await fixture(t),before=await collectRecipeInputsV113(f.root,['scripts/recipe.mjs']);
  await f.omit('scripts/recipe.mjs');await f.omit('scripts/values.json');
  const result=await withSparseGitRuntimeV6(f,()=>collectRecipeInputsV113(f.root,['scripts/recipe.mjs']));
  assert.deepEqual(result.value,before);assert.equal(result.gitRead.files,2);
  assert.equal((await withSparseGitRuntimeV6(f,()=>readRuntimeInputV6(f.root,'scripts/values.json'))).value,'{"value":7}\n');
  assert.equal((await withSparseGitRuntimeV6(f,()=>runtimeInputIsFileV6(f.root,'scripts/absent.json'))).value,false);
});

test('a wrong HEAD, missing non-blob path and symlinked parent cannot borrow the sparse identity',async t=>{
  const f=await fixture(t);
  await assert.rejects(withSparseGitRuntimeV6({...f,sourceCommit:'a'.repeat(40)},()=>{}),/exact current HEAD/);
  await assert.rejects(withSparseGitRuntimeV6(f,()=>fingerprintV112(f.root,'../outside')),{code:'ERR_ASSERTION'});
  await f.omit('public/game/original.bin');
  await fs.rename(path.join(f.root,'public/game'),path.join(f.root,'public/elsewhere'));
  await fs.symlink(path.join(f.root,'public/elsewhere'),path.join(f.root,'public/game'),'dir');
  await assert.rejects(withSparseGitRuntimeV6(f,()=>fingerprintV112(f.root,'public/game/original.bin')),/symlinked directory/);
});

test('fallback scope cannot silently change its index halfway through an inventory',async t=>{
  const f=await fixture(t);await f.omit('public/game/original.bin');
  await assert.rejects(withSparseGitRuntimeV6(f,async()=>{
    const row=await fingerprintV112(f.root,'public/game/original.bin');
    f.git('update-index','--no-skip-worktree','public/game/original.bin');return row;
  }),/Sparse index changed/);
});

test('a staged sparse replacement cannot be substituted with an older HEAD blob',async t=>{
  const f=await fixture(t),file='public/game/original.bin';
  await fs.writeFile(path.join(f.root,file),'staged replacement');
  f.git('add',file);await f.omit(file);
  await assert.rejects(withSparseGitRuntimeV6(f,()=>fingerprintV112(f.root,file)),/differs between the index and declared HEAD/);
});

test('index content changes are detected even when skip-worktree flags stay identical',async t=>{
  const f=await fixture(t);await f.omit('public/game/original.bin');
  await assert.rejects(withSparseGitRuntimeV6(f,async()=>{
    const row=await fingerprintV112(f.root,'public/game/original.bin');
    await fs.writeFile(path.join(f.root,'scripts/values.json'),'{"value":8}\n');
    f.git('add','scripts/values.json');return row;
  }),/Sparse index content changed/);
});
