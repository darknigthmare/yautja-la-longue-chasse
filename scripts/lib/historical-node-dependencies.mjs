/** Install historical dependencies only in the verified, isolated capsule.
 * The current installation can be reused only when its lockfile is identical.
 * Never install into or rewrite the current worktree. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {assertNoExternalGitPathOverrides} from './historical-git.mjs';

export async function prepareHistoricalNodeModules({root, repository, reuseCurrent, deadline}) {
  assertNoExternalGitPathOverrides();
  const privateRoot=await fs.realpath(root), currentRoot=await fs.realpath(repository);
  assert.notEqual(privateRoot,currentRoot,'Historical dependency install must be private');
  const target=path.join(privateRoot,'node_modules');
  assert.equal(await fs.lstat(target).catch(error=>error.code==='ENOENT'?null:Promise.reject(error)),null,
    'Historical dependency path must be empty before preparation');
  const readInputs=async()=>Promise.all(['package.json','package-lock.json'].map(async file=>{
    const location=path.join(privateRoot,file), stat=await fs.lstat(location);
    assert.ok(stat.isFile()&&!stat.isSymbolicLink(),'Historical npm input must be a private regular file: '+file);
    assert.equal(stat.mode&0o222,0,'Historical npm input must be read-only: '+file);
    return fs.readFile(location);
  }));
  const before=await readInputs();
  let mode;
  if(reuseCurrent) {
    // Preserve the original exact-lock reuse contract. Do not rely on the
    // caller's boolean alone when deciding to share the current installation.
    assert.deepEqual(await fs.readFile(path.join(currentRoot,'package-lock.json')),before[1],
      'Historical dependency reuse requires byte-identical package lockfiles');
    const installed=await fs.realpath(path.join(currentRoot,'node_modules'));
    assert.ok((await fs.stat(installed)).isDirectory(),'Current dependency installation missing');
    await fs.symlink(installed,target,process.platform==='win32'?'junction':'dir');
    mode='shared-exact-lock';
  } else {
    const timeout=Math.min(180000,deadline-Date.now());
    assert.ok(timeout>0,'Historical dependency install time bound exceeded');
    // npm ci checks package.json/lock consistency and uses the frozen resolved
    // packages. Ignore lifecycle scripts, as the application audit already
    // does; no package upgrades, force flags or lockfile regeneration.
    const windows=process.platform==='win32';
    const args=['ci','--ignore-scripts','--no-audit','--no-fund','--include=dev','--global=false','--package-lock=true'];
    execFileSync(windows?'npm.cmd':'npm',args,{
      cwd:privateRoot,env:{...process.env,npm_config_prefix:privateRoot,ELECTRON_SKIP_BINARY_DOWNLOAD:'1',NEXT_TELEMETRY_DISABLED:'1'},
      timeout,stdio:['ignore','inherit','inherit'],shell:windows,
    });
    mode='private-frozen-lock';
    const stat=await fs.lstat(target);
    assert.ok(stat.isDirectory()&&!stat.isSymbolicLink(),'Historical installation must remain a private directory');
    assert.equal(await fs.realpath(target),target,'Historical dependencies escaped the capsule');
  }
  assert.deepEqual(await readInputs(),before,'npm preparation changed historical package inputs');
  const state={nodeModules:await fs.realpath(target),mode};
  await verifyHistoricalNodeModules(privateRoot,state);
  return state;
}
export async function verifyHistoricalNodeModules(root,{nodeModules,mode}) {
  const target=path.join(await fs.realpath(root),'node_modules');
  assert.equal(await fs.realpath(target),nodeModules,'Historical dependencies changed');
  const stat=await fs.lstat(target);
  if(mode==='private-frozen-lock') {
    assert.ok(stat.isDirectory()&&!stat.isSymbolicLink(),'Historical dependencies must be private');
    assert.equal(nodeModules,target,'Historical dependency directory changed');
  } else {
    assert.equal(mode,'shared-exact-lock','Unknown historical dependency mode');
    assert.ok(stat.isSymbolicLink(),'Exact-lock shared dependency link changed');
  }
}
