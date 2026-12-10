#!/usr/bin/env node
/** Current V270 evidence only. Historical V269 and diagnostic attempts remain
 * explicitly outside the gates; a later source edit invalidates its browser proof. */
import {createHash} from 'node:crypto';
import {readFile,mkdir,readdir,writeFile} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),out=resolve(root,'production/continuity-20261208-v270');
const inputs={checks:'production/continuity-20261208-v270/checks/verification.json',audio:'production/continuity-20261208-v270/audio/verification.json',
  effects:'production/yautja-effects-lifecycle-20261208-v270/review/verification.json',isles:'production/continuity-20261208-v270/isles/verification.json'};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),problems=[],gates=[],files={};
async function observe(file){const bytes=await readFile(resolve(root,file));files[file]=sha(bytes);return bytes;}
for(const [name,file]of Object.entries(inputs)){
  try{
    const report=JSON.parse(await observe(file)),sources=report.sourceSha256??{},changed=[];
    if(String(report.status).toLowerCase()!=='pass')problems.push(`${name}: status ${report.status}`);
    if(!Object.keys(sources).length)problems.push(`${name}: missing source hashes`);
    for(const [source,expected]of Object.entries(sources))try{if(sha(await readFile(resolve(root,source)))!==expected)changed.push(source);}catch{changed.push(source);}
    if(changed.length)problems.push(`${name}: ${changed.length} executed source(s) changed`);
    if(report.changedDuringRun?.length||report.changedDuringCheck?.length)problems.push(`${name}: sources changed during run`);
    if(report.errors?.length||report.browserErrors?.length||report.warnings?.length)problems.push(`${name}: browser errors/warnings`);
    for(const artifact of report.artifacts??report.captures??[]){const bytes=await observe(relative(root,resolve(dirname(resolve(root,file)),artifact.file)));if(sha(bytes)!==artifact.sha256)problems.push(`${name}: altered artifact ${artifact.file}`);}
    // Include all actual screenshots/audio with their exact bytes in the aggregate.
    for(const item of await readdir(dirname(resolve(root,file))))if(/\.(png|wav)$/.test(item))await observe(relative(root,resolve(dirname(resolve(root,file)),item)));
    const gate={name,status:report.status,sourceCount:Object.keys(sources).length,changedSources:changed,checks:report.checks?.length};
    if(name==='checks'){
      for(const step of report.steps??[]){if(step.status!=='PASS')problems.push(`checks: ${step.name} ${step.status}`);const bytes=await observe(relative(root,resolve(dirname(resolve(root,file)),step.log)));if(sha(bytes)!==step.logSha256)problems.push(`checks: changed ${step.log}`);}
      const node=report.steps?.find(step=>step.name==='node-tests');gate.nodeCounts=node?.counts;
      if(!node?.counts||node.counts.fail||node.counts.skipped||node.counts.cancelled)problems.push('checks: failed, skipped or missing test counts');
      const typesPath=relative(root,resolve(dirname(resolve(root,file)),report.typeDetails)),types=JSON.parse(await observe(typesPath));
      gate.strictFiles=types.targets.length;gate.typescript=types.typescript;
      if(types.status!=='PASS'||types.strict!==true||types.diagnostics.length||types.changedDuringCheck.length)problems.push('checks: strict diagnostics failed');
      for(const [source,expected]of Object.entries(types.sourceSha256))if(sources[source]!==expected)problems.push('checks: type/source snapshot differs for '+source);
    }
    gates.push(gate);
  }catch(error){problems.push(`${name}: ${String(error)}`);gates.push({name,status:'MISSING_OR_INVALID'});}
}
const result={schema:1,checkedAt:new Date().toISOString(),status:problems.length?'FAIL':'PASS',scope:'Current V270 targeted Node/strict, real offline audio, native effects lab and one full Isles observer plus a lightweight real protocol peer. Not a full repository tsc, production build, two full scene concurrency or artistic certification.',
  gates,problems,files,historical:'V269 two-full-scene current gate remains historical FAIL. Isles V270 attempt01 is a retained diagnostic, not a passing gate.'};
await mkdir(out,{recursive:true});await writeFile(resolve(out,'evidence-consistency.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,gates,problems},null,2));if(problems.length)process.exitCode=1;
