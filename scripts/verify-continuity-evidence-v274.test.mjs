/** Aggregator integrity checks; these do not add gameplay acceptance results. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {coverageOutcome,executionProgress,safeEvidencePath,excludedFromInventory,inspectEvidenceV274} from './verify-continuity-evidence-v274.mjs';
// Published tree whose full recorded graph was independently matched, including
// archived recorder sources. This is a byte witness, not an execution identity.
const historicalSourceCommit='089f652b295b6d31a51a6a0d1b3d8297b5ba5ec7';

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
test('explicit historical check-only verifies frozen inputs without rewriting them or qualifying the changed current runtime',async()=>{
  const directory=fileURLToPath(new URL('../production/continuity-20261209-v274/',import.meta.url));
  const snapshot=async()=>{const files={};const visit=async(path,prefix='')=>{for(const entry of await readdir(path,{withFileTypes:true})){
    const name=prefix+entry.name;if(name==='publication'||/^publication(?:\/|[-_.])/i.test(name))continue;
    if(entry.isDirectory())await visit(resolve(path,entry.name),name+'/');else if(entry.isFile()){
      const file=resolve(path,entry.name),bytes=await readFile(file),metadata=await stat(file);files[name]={sha256:createHash('sha256').update(bytes).digest('hex'),mtimeMs:metadata.mtimeMs};}
  }};await visit(directory);return files;};
  const before=await snapshot(),report=await inspectEvidenceV274({checkOnly:true,historicalSourceCommit}),after=await snapshot();
  assert.deepEqual(after,before);assert.equal(report.mode,'CHECK_ONLY_NO_FILES_WRITTEN');assert.equal(report.integrity,'PASS');assert.equal(report.coverage,'PARTIAL');assert.equal(report.exitCode,2);
  assert.equal(report.passedGates,9);assert.equal(report.declaredGates,11);assert.equal(report.analyses.length,3);
  for(const name of ['receiver13','multiclient21'])assert.equal(report.gates.find(gate=>gate.name===name).resourceCleanup.status,'NOT_ESTABLISHED');
  assert.equal(report.sourceProvenance.verification,'HISTORICAL_GIT_SNAPSHOTS');
  assert.equal(report.sourceProvenance.historicalSourceCommit,historicalSourceCommit);
  assert.equal(report.sourceProvenance.verifiedHistoricalSourceFiles,733);
  assert.equal(report.currentSourceApplicability.status,'DRIFT');assert.equal(report.currentSourceApplicability.currentRuntimeQualified,false);
  const scene=report.currentSourceApplicability.drift.find(row=>row.path==='app/game/isles/islesSceneV1.ts');
  assert.equal(scene.status,'CHANGED');assert.notEqual(scene.actualSha256,scene.expectedSha256);
  assert.equal(scene.actualSha256,createHash('sha256').update(await readFile(new URL('../app/game/isles/islesSceneV1.ts',import.meta.url))).digest('hex'));
});
test('default verification still refuses the real integration drift against the frozen V274 sources',async()=>{
  const report=await inspectEvidenceV274({checkOnly:true});
  assert.equal(report.sourceProvenance.verification,'CURRENT_CHECKOUT_STRICT');assert.equal(report.sourceProvenance.historicalSourceCommit,null);
  assert.equal(report.integrity,'FAIL');assert.equal(report.status,'INTEGRITY_FAIL');assert.equal(report.exitCode,1);
  assert.equal(report.currentSourceApplicability.status,'DRIFT');assert.equal(report.currentSourceApplicability.currentRuntimeQualified,false);
  assert.ok(report.problems.some(problem=>problem.includes('Executed source unavailable or changed: app/game/save.ts')));
  assert.ok(report.currentSourceApplicability.drift.some(row=>row.path==='app/game/save.ts'&&row.status==='CHANGED'));
});
test('historical verification rejects a different real source tree instead of trusting the selected commit label',async()=>{
  const currentCommit=execFileSync('git',['rev-parse','HEAD'],{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8'}).trim();
  const report=await inspectEvidenceV274({checkOnly:true,historicalSourceCommit:currentCommit});
  assert.equal(report.integrity,'FAIL');assert.equal(report.status,'INTEGRITY_FAIL');assert.equal(report.exitCode,1);
  assert.ok(report.problems.some(problem=>problem.includes('Historical application witness differs from the measured V274 snapshot')));
  assert.equal(report.currentSourceApplicability.currentRuntimeQualified,false);
});
test('historical mode refuses incomplete or unavailable SHAs and every attempt to rewrite frozen evidence',async()=>{
  for(const value of ['HEAD','089f652b','not-a-commit'])await assert.rejects(inspectEvidenceV274({checkOnly:true,historicalSourceCommit:value}),/complete immutable Git commit SHA/);
  await assert.rejects(inspectEvidenceV274({checkOnly:true,historicalSourceCommit:'0'.repeat(40)}),/git rev-parse|unavailable/);
  await assert.rejects(inspectEvidenceV274({checkOnly:false,historicalSourceCommit}),/check-only/);
});
