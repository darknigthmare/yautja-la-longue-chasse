/** Aggregator integrity checks; these do not add gameplay acceptance results. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,stat,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {coverageOutcome,executionProgress,safeEvidencePath,excludedFromInventory,inspectEvidenceV274,verifyArchivedBaselineV274} from './verify-continuity-evidence-v274.mjs';

test('a successful pixel gate cannot turn a failed full-scene gate into global PASS',()=>{
  const result=coverageOutcome([{name:'pixels',passed:true},{name:'receiver',passed:false},{name:'dual',passed:false}],[]);
  assert.equal(result.integrity,'PASS');assert.equal(result.coverage,'PARTIAL');assert.equal(result.status,'PARTIAL');assert.equal(result.exitCode,2);assert.equal(result.openGates,2);
  assert.equal(coverageOutcome([{passed:true}],[]).exitCode,0);
  assert.equal(coverageOutcome([],[]).exitCode,2,'No evidence is never complete coverage');
});
test('integrity failure takes precedence over coverage and yields exit1',()=>{
  const result=coverageOutcome([{passed:true}],['An artifact hash changed']);assert.equal(result.integrity,'FAIL');assert.equal(result.status,'INTEGRITY_FAIL');assert.equal(result.exitCode,1);
});
test('an interrupted dual-client stage is counted separately without inventing a report row',()=>{
  const report={checks:[{name:'a',status:'PASS'},{name:'b',status:'PASS'},{name:'c',status:'PASS'}]},before=JSON.stringify(report);
  const result=executionProgress(report,21,{name:'fourth',status:'FAIL',recordedAsCheck:false});
  assert.equal(result.recorded,3);assert.equal(result.recordedFailed,0);assert.equal(result.interrupted,1);assert.equal(result.notReached,17);assert.equal(JSON.stringify(report),before);
  const receiver=executionProgress({checks:[{name:'a',status:'PASS'},{name:'b',status:'FAIL'}]},13);assert.equal(receiver.passed,1);assert.equal(receiver.recordedFailed,1);assert.equal(receiver.notReached,11);
  assert.throws(()=>executionProgress({checks:[{name:'a',status:'PASS'},{name:'a',status:'PASS'}]},13),/duplicate/);
});
test('artifact paths cannot escape their evidence directory',()=>{
  assert.equal(safeEvidencePath('/tmp/evidence','capture.png'),'/tmp/evidence/capture.png');
  assert.throws(()=>safeEvidencePath('/tmp/evidence','../outside.png'),/escapes/);assert.throws(()=>safeEvidencePath('/tmp/evidence','/outside.png'),/absolute/);
});
test('the inventory excludes only its own aggregate and publication scope',()=>{
  for(const value of ['evidence-consistency.json','evidence-inventory.json','publication','publication/ref-update-control.json','publication-final.json'])assert.equal(excludedFromInventory(value),true);
  for(const value of ['shadow-reuse/after-01/verification.json','isles-multiclient21-after-01/verification.json','three-cost-findings-v274.md','continuity-gates-review-01/summary.json'])assert.equal(excludedFromInventory(value),false);
});
test('an altered historical source archive is rejected before optional Git corroboration',async t=>{
  const root=await mkdtemp(resolve(tmpdir(),'v274-baseline-corrupt-'));t.after(()=>rm(root,{recursive:true,force:true}));
  const path='production/continuity-20261209-v274/source-baseline/islesSceneV1.v273.ts.txt';
  const bytes=Buffer.from(await readFile(new URL('../'+path,import.meta.url)));bytes[0]^=1;
  await mkdir(resolve(root,'production/continuity-20261209-v274/source-baseline'),{recursive:true});await writeFile(resolve(root,path),bytes);
  await assert.rejects(verifyArchivedBaselineV274({root}),/Archived V273 scene differs from the baseline SHA-256/);
});
test('a valid archived baseline is accepted in a real Git repository without the historical commit and causes no mutation',async t=>{
  const root=await mkdtemp(resolve(tmpdir(),'v274-baseline-missing-git-'));t.after(()=>rm(root,{recursive:true,force:true}));
  execFileSync('git',['init','--quiet'],{cwd:root});
  const path='production/continuity-20261209-v274/source-baseline/islesSceneV1.v273.ts.txt';
  await mkdir(resolve(root,'production/continuity-20261209-v274/source-baseline'),{recursive:true});await writeFile(resolve(root,path),await readFile(new URL('../'+path,import.meta.url)));
  const snapshot=async()=>{const entries={};const visit=async(directory,prefix='')=>{for(const entry of await readdir(directory,{withFileTypes:true})){
    const name=prefix+entry.name,file=resolve(directory,entry.name);if(entry.isDirectory())await visit(file,name+'/');else if(entry.isFile()){
      entries[name]={sha256:createHash('sha256').update(await readFile(file)).digest('hex'),mtimeMs:(await stat(file)).mtimeMs};}
  }};await visit(root);return entries;};
  const before=await snapshot(),verified=await verifyArchivedBaselineV274({root}),after=await snapshot();
  assert.deepEqual(after,before);assert.equal(verified.archiveVerified,true);assert.equal(verified.sha256,'a61bf36b9f0d24bdcb8b7a18b770e67e1f6b2eac0383fdf983d103dcc5853113');
  assert.equal(verified.localGit.available,false);assert.equal(verified.localGit.verified,false);assert.equal(verified.localGit.fetchAllowed,false);
  assert.equal(verified.localGit.status,'BASE_COMMIT_UNAVAILABLE_ARCHIVE_VERIFIED');
});
test('check-only verifies the actual frozen inputs without creating or changing any core evidence file',async()=>{
  const directory=fileURLToPath(new URL('../production/continuity-20261209-v274/',import.meta.url));
  const snapshot=async()=>{const files={};const visit=async(path,prefix='')=>{for(const entry of await readdir(path,{withFileTypes:true})){
    const name=prefix+entry.name;if(name==='publication'||/^publication(?:\/|[-_.])/i.test(name))continue;
    if(entry.isDirectory())await visit(resolve(path,entry.name),name+'/');else if(entry.isFile()){
      const file=resolve(path,entry.name),bytes=await readFile(file),metadata=await stat(file);files[name]={sha256:createHash('sha256').update(bytes).digest('hex'),mtimeMs:metadata.mtimeMs};}
  }};await visit(directory);return files;};
  const before=await snapshot(),report=await inspectEvidenceV274({checkOnly:true}),after=await snapshot();
  assert.deepEqual(after,before);assert.equal(report.mode,'CHECK_ONLY_NO_FILES_WRITTEN');assert.equal(report.integrity,'PASS');assert.equal(report.coverage,'PARTIAL');assert.equal(report.exitCode,2);
  assert.equal(report.passedGates,9);assert.equal(report.declaredGates,11);assert.equal(report.analyses.length,3);
  for(const name of ['receiver13','multiclient21'])assert.equal(report.gates.find(gate=>gate.name===name).resourceCleanup.status,'NOT_ESTABLISHED');
});
