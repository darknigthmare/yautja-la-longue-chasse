#!/usr/bin/env node
/** A valid proof manifest does not turn unfinished execution gates into PASS. */
import {createHash} from 'node:crypto';
import {readFile,mkdir,readdir,writeFile} from 'node:fs/promises';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),out=resolve(root,'production/continuity-20261208-v271');
const historicalBase='724eb64e0c5a7c599b137a4f3057201c80e282df';
const inputs={checks:'checks/verification.json',vision:'vision-paint/verification.json',native:'native/verification.json',hunt:'hunt/verification.json',isles:'isles/verification.json',islesMulticlient:'isles-multiclient/verification.json'};
const expectedChecks={vision:6,native:7,hunt:6,isles:13,islesMulticlient:21};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),problems=[],gates=[],openGates=[],files={};
const local=file=>relative(root,file);
let strictCoversHistorical=false,twoCompleteScenesPassed=false;
async function observe(file){const bytes=await readFile(file);files[local(file)]=sha(bytes);return bytes;}
async function changes(sources){
  const changed=[];
  for(const [source,expected]of Object.entries(sources))try{if(sha(await readFile(resolve(root,source)))!==expected)changed.push(source);}catch{changed.push(source);}
  return changed;
}
async function artifacts(file,report){
  for(const artifact of report.artifacts??report.captures??[]){const bytes=await observe(resolve(dirname(file),artifact.file));if(sha(bytes)!==artifact.sha256)problems.push(`${local(file)}: altered artifact ${artifact.file}`);}
  for(const item of await readdir(dirname(file)))if(/\.(png|wav|log)$/.test(item))await observe(resolve(dirname(file),item));
}
async function stepLogs(file,report){
  for(const step of report.steps??[]){const bytes=await observe(resolve(dirname(file),step.log));if(sha(bytes)!==step.logSha256)problems.push(`${local(file)}: altered ${step.log}`);}
}
for(const [name,path]of Object.entries(inputs)){
  const file=resolve(out,path);
  try{
    const problemsBefore=problems.length;
    const report=JSON.parse(await observe(file)),sources=report.sourceSha256??report.sourceHashes??{},changed=await changes(sources);
    if(!Object.keys(sources).length)problems.push(`${name}: missing source hashes`);
    if(changed.length)problems.push(`${name}: ${changed.length} executed source(s) changed`);
    if(report.changedDuringRun?.length||report.changedDuringCheck?.length)problems.push(`${name}: source changed during execution`);
    const passed=String(report.status).toLowerCase()==='pass';
    if(!passed&&name!=='checks')openGates.push({name,status:report.status,report:local(file),reason:report.failure??'See the exact report'});
    if(passed&&(report.errors?.length||report.browserErrors?.length||report.warnings?.length))problems.push(`${name}: PASS with browser errors/warnings`);
    if(passed&&(report.crashes?.length||report.contextEvents?.some(item=>item.events?.length)))problems.push(`${name}: PASS with renderer crash or WebGL context event`);
    if(passed&&expectedChecks[name]!==undefined&&report.checks?.length!==expectedChecks[name])problems.push(`${name}: PASS without the ${expectedChecks[name]} expected checks`);
    if(passed&&expectedChecks[name]!==undefined){const names=(report.checks??[]).map(check=>check.name);if(names.some(value=>typeof value!=='string'||!value.trim())||new Set(names).size!==names.length)problems.push(`${name}: PASS with missing or duplicate check names`);}
    for(const check of report.checks??[])if(String(check.status).toLowerCase()!=='pass'&&passed)problems.push(`${name}: PASS contains an unsuccessful check`);
    await artifacts(file,report);
    const gate={name,status:report.status,sourceCount:Object.keys(sources).length,changedSources:changed,checks:report.checks?.length,
      expectedChecks:expectedChecks[name],passedChecks:report.checks?.filter(check=>String(check.status).toLowerCase()==='pass').length};
    if(name==='checks'){
      await stepLogs(file,report);
      const node=report.steps?.find(step=>step.name==='node-tests'),typeStep=report.steps?.find(step=>step.name==='typescript');
      gate.node={status:node?.status,counts:node?.counts,reused:node?.reused??false};
      if(!node?.counts)problems.push('checks: missing Node test counts');
      if(node?.status!=='PASS'||node?.counts?.fail||node?.counts?.skipped||node?.counts?.cancelled)
        openGates.push({name:'Node regression',status:node?.status??'MISSING',report:local(file),counts:node?.counts});
      gate.strict={status:typeStep?.status??'MISSING',base:report.typeBase??historicalBase,heapMiB:report.typeHeapMb,signal:typeStep?.signal};
      if(typeStep?.status==='PASS'){
        const types=JSON.parse(await observe(resolve(dirname(file),report.typeDetails)));
        Object.assign(gate.strict,{files:types.targets.length,sourceFiles:types.sourceFiles,typescript:types.typescript,base:types.base});
        if(types.status!=='PASS'||types.strict!==true||types.diagnostics.length||types.changedDuringCheck.length)problems.push('checks: strict diagnostics failed');
        if(report.typeBase&&types.base!==report.typeBase)problems.push('checks: strict comparison base differs');
        for(const [source,expected]of Object.entries(types.sourceSha256))if(sources[source]!==expected)problems.push('checks: type/source snapshot differs for '+source);
        strictCoversHistorical=types.status==='PASS'&&types.strict===true&&types.base===historicalBase;
      }else openGates.push({name:'strict-current',...gate.strict,report:local(file),reason:'The compiler did not finish its semantic diagnostics; no strict PASS is claimed.'});
      if(passed&&(node?.status!=='PASS'||typeStep?.status!=='PASS'))problems.push('checks: PASS contains an unsuccessful step');
      strictCoversHistorical=strictCoversHistorical&&problems.length===problemsBefore;
    }
    if(name==='islesMulticlient')twoCompleteScenesPassed=passed&&problems.length===problemsBefore;
    gates.push(gate);
  }catch(error){problems.push(`${name}: ${String(error)}`);gates.push({name,status:'MISSING_OR_INVALID'});}
}
// Earlier snapshots describe exactly their attempted revision, even when newer
// source edits or a smaller passing scope supersede part of their observations.
const histories=[
  {name:'strict-historical-86',path:'checks-attempt02/verification.json',kind:'strict'},
  {name:'two-complete-Isles-scenes',path:'isles-multiclient/attempt01/verification.json',kind:'concurrency'},
];
const historical=[];
for(const item of histories){
  const file=resolve(out,item.path);
  try{
    const report=JSON.parse(await observe(file));await artifacts(file,report);await stepLogs(file,report);
    const sources=report.sourceSha256??report.sourceHashes??{},typeStep=report.steps?.find(step=>step.name==='typescript');
    const record={name:item.name,status:item.kind==='strict'?typeStep?.status??report.status:report.status,report:local(file),
      historical:true,changedSinceAttempt:await changes(sources),checks:report.checks?.length??0,
      ...(item.kind==='strict'?{base:historicalBase,intendedTargets:Object.keys(sources).filter(file=>/^(?:app\/|tests\/browser\/).*\.tsx?$/.test(file)).length,signal:typeStep?.signal,
        resolvedByCurrentStrict:strictCoversHistorical,reason:'The historical strict scope did not finish; a smaller delta cannot validate all of it.'}:{crashes:report.crashes??[],resolvedByCurrentGate:twoCompleteScenesPassed,reason:report.failure})};
    historical.push(record);
    // The current concurrency gate above already carries its own failure or
    // missing-proof status. Keep the old failure as history, never count twice.
    if(item.kind==='strict'&&String(record.status).toLowerCase()!=='pass'&&!strictCoversHistorical)openGates.push(record);
  }catch(error){problems.push(`Missing retained ${item.name} diagnostic: ${String(error)}`);}
}
// Freeze every retained attempt and its exact artifacts, including failed runs.
async function observeDirectory(directory){for(const entry of await readdir(directory,{withFileTypes:true})){
  const file=resolve(directory,entry.name);if(entry.isDirectory())await observeDirectory(file);
  else if(entry.isFile()&&file!==resolve(out,'evidence-consistency.json'))await observe(file);
}}
await observeDirectory(out);
for(const file of ['scripts/verify-continuity-evidence-v271.mjs','scripts/check-restoration-types-20261208.mjs','scripts/qa-restoration-checks-20261208.mjs'])await observe(resolve(root,file));
const result={schema:1,checkedAt:new Date().toISOString(),status:problems.length?'FAIL':openGates.length?'PARTIAL':'PASS',
  integrityStatus:problems.length?'FAIL':'PASS',coverageStatus:openGates.length?'PARTIAL':'PASS',
  scope:'Current V271 targeted Node/strict, Chromium Canvas paints, native facial/optical rendering, Hunt controls, one complete Isles receiver with a lightweight real protocol peer and a separate two-complete-scenes concurrency gate. Each gate keeps its own actual result; historical failures stay visible. Not a full repository tsc, production deployment, external multiplayer service or artistic 1:1 approval.',
  gates,openGates,problems,historical,files};
await mkdir(out,{recursive:true});await writeFile(resolve(out,'evidence-consistency.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,integrityStatus:result.integrityStatus,gates,openGates:openGates.map(({name,status,checks})=>({name,status,checks})),problems},null,2));
if(result.status!=='PASS')process.exitCode=result.status==='PARTIAL'?2:1;
