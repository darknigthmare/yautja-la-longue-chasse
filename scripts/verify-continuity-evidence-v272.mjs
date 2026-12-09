#!/usr/bin/env node
/** Integrity and functional coverage are independent. Diagnostics and old FAILs
 * remain historical; only a complete current gate can close the same old scope. */
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,mkdir,readdir,writeFile} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(root,'production/continuity-20261208-v272'),aggregate=resolve(out,'evidence-consistency.json');
const historicalBase='724eb64e0c5a7c599b137a4f3057201c80e282df';
const definitions=[
  {name:'checks',path:'checks/verification.json'},
  {name:'opticsClock',path:'optics-clock/verification.json',expectedChecks:3},
  {name:'visionRender',path:'vision-render/verification.json',expectedChecks:5},
  {name:'native',path:'native/verification.json',expectedChecks:7},
  {name:'hunt',path:'hunt/verification.json',expectedChecks:6},
  {name:'isles',path:'isles/verification.json',expectedChecks:13},
  {name:'islesMulticlient',path:'isles-multiclient/verification.json',expectedChecks:21},
];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hashPattern=/^[0-9a-f]{64}$/;
const problems=[],openGates=[],gates=[],historical=[],carriedForward=[],files={},complete=new Map();
const local=file=>relative(root,file).replaceAll('\\','/'),pass=value=>String(value).toUpperCase()==='PASS';
const unique=values=>values.every(value=>typeof value==='string'&&value.trim())&&new Set(values).size===values.length;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function safePath(base,name){if(typeof name!=='string'||!name||isAbsolute(name))throw Error('Missing or absolute evidence path');const file=resolve(base,name),rel=relative(root,file);if(rel==='..'||rel.startsWith('../'))throw Error('Evidence path escapes project: '+name);return file;}
async function observe(file){const bytes=await readFile(file),key=local(file),hash=sha(bytes);if(files[key]&&files[key]!==hash)problems.push(key+': changed during aggregation');files[key]=hash;return bytes;}
function sourceMap(report,name){const sources=report.sourceSha256??report.sourceHashes;
  if(!sources||typeof sources!=='object'||Array.isArray(sources)||!Object.keys(sources).length){problems.push(name+': missing source fingerprints');return{};}
  for(const[source,hash]of Object.entries(sources)){try{safePath(root,source);}catch(error){problems.push(name+': '+String(error));}if(!hashPattern.test(hash))problems.push(name+': invalid source fingerprint '+source);}
  return sources;
}
async function changes(sources){const changed=[];for(const[source,hash]of Object.entries(sources))try{if(sha(await readFile(safePath(root,source)))!==hash)changed.push(source);}catch{changed.push(source);}return changed;}
async function exactFile(base,name,expected,owner){if(!hashPattern.test(expected))throw Error(owner+': missing/invalid fingerprint for '+name);const bytes=await observe(safePath(base,name));if(sha(bytes)!==expected)problems.push(owner+': altered artifact/log '+name);return bytes;}
async function artifacts(file,report){const seen=new Map();for(const key of ['artifacts','captures']){
  if(report[key]!==undefined&&!Array.isArray(report[key]))throw Error(local(file)+': invalid '+key);
  for(const artifact of report[key]??[]){const path=safePath(dirname(file),artifact.file);if(seen.has(path)&&seen.get(path)!==artifact.sha256)problems.push(local(file)+': conflicting artifact fingerprints '+artifact.file);seen.set(path,artifact.sha256);await exactFile(dirname(file),artifact.file,artifact.sha256,local(file));}
}for(const entry of await readdir(dirname(file),{withFileTypes:true}))if(entry.isFile()&&/\.(?:png|wav|log|txt)$/.test(entry.name))await observe(resolve(dirname(file),entry.name));}
async function stepLogs(file,report){const logs=new Map();if(report.steps!==undefined&&!Array.isArray(report.steps))throw Error('Invalid steps');const steps=report.steps??[];
  if(!unique(steps.map(step=>step.name)))problems.push(local(file)+': missing/duplicate step names');
  for(const step of steps)logs.set(step.name,await exactFile(dirname(file),step.log,step.logSha256,local(file)));return logs;
}
function browserSignals(report){const found=[],reported=new Set();
  for(const key of ['errors','browserErrors','warnings','browserWarnings','crashes','contextLosses'])if(key in report){reported.add(key);if(!Array.isArray(report[key])||report[key].length)found.push(key);}
  if('contextEvents'in report){reported.add('contextEvents');if(!Array.isArray(report.contextEvents)||report.contextEvents.some(value=>Array.isArray(value)?value.length:typeof value==='string'?!!value:value?.events?value.events.length:!!value?.event))found.push('contextEvents');}
  const traces=report.runtimeTraces?(Array.isArray(report.runtimeTraces)?report.runtimeTraces:Object.values(report.runtimeTraces)):report.traces??[];
  for(const trace of traces){reported.add('runtimeEvents');if(trace.errors?.length)found.push('runtime trace errors');if(trace.events?.some(event=>/webglcontext(?:lost|restored)/i.test(event.event??'')))found.push('runtime WebGL context event');}
  for(const key of ['traceFailure','admissionTraceError','captureFailure'])if(report[key])found.push(key);
  for(const key of ['nativeAssets','nativeAudio','native','audio','assets'])if(report[key]&&typeof report[key]==='object')for(const channel of ['serverErrors','httpErrors'])if(report[key][channel]?.length)found.push(key+'.'+channel);
  return{adverse:[...new Set(found)],reportedChannels:[...reported],limitation:'Absent telemetry fields are not evidence that an unmonitored channel was silent.'};
}
function checkRows(report,expected,name){const rows=report.checks??[];if(!Array.isArray(rows)){problems.push(name+': invalid checks');return{rows:[],full:false};}
  if(!unique(rows.map(row=>row.name)))problems.push(name+': missing/duplicate check names');
  const full=rows.length===expected&&rows.every(row=>pass(row.status));
  if(pass(report.status)&&!full)problems.push(name+': PASS without all '+expected+' successful checks');
  return{rows,full};
}
function tapCounts(bytes){return Object.fromEntries([...bytes.toString('utf8').matchAll(/^# (tests|suites|pass|fail|cancelled|skipped|todo) (\d+)$/gm)].map(([,key,value])=>[key,Number(value)]));}
async function expectedNodeFiles(){const source=await readFile(resolve(root,'scripts/qa-restoration-checks-20261208.mjs'),'utf8');const list=/const named = \[([\s\S]*?)\]\.map\(name => name \+ "\.test\.mjs"\);/.exec(source);if(!list)throw Error('Cannot recover central named test selection');
  const named=[...list[1].matchAll(/"([^"\n]+)"/g)].map(([,name])=>name+'.test.mjs');return[...new Set([...(await readdir(resolve(root,'tests'))).filter(name=>/^isles-.*\.test\.(?:mjs|ts)$/.test(name)),...named])].sort().map(name=>'tests/'+name);
}
function expectedTypeTargets(){const run=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'});return[...new Set((run(['diff','--name-only',historicalBase])+'\n'+run(['ls-files','--others','--exclude-standard'])).split('\n').filter(file=>/^(?:app\/|tests\/browser\/).*\.tsx?$/.test(file)))].sort();}
async function central(file,report,sources,{historicalOnly=false}={}){
  const logs=await stepLogs(file,report),node=report.steps?.find(step=>step.name==='node-tests'),strict=report.steps?.find(step=>step.name==='typescript');
  const result={node:{status:node?.status??'MISSING',counts:node?.counts,reused:node?.reused??false},strict:{status:strict?.status??'MISSING',base:report.typeBase,heapMiB:report.typeHeapMb,signal:strict?.signal},full:false};
  let nodeFull=false,strictFull=false;
  if(node&&logs.has('node-tests')){
    const counts=tapCounts(logs.get('node-tests'));if(!same(Object.keys(counts).sort(),Object.keys(node.counts??{}).sort())||Object.keys(counts).some(key=>counts[key]!==node.counts[key]))problems.push(local(file)+': Node counts differ from exact TAP log');
    nodeFull=pass(node.status)&&node.exitCode===0&&!node.signal&&Number.isInteger(counts.tests)&&counts.tests>0&&counts.pass===counts.tests&&['fail','cancelled','skipped','todo'].every(key=>counts[key]===0);
    if(pass(node.status)&&!nodeFull)problems.push(local(file)+': incomplete Node run claimed PASS');
    if(!Array.isArray(report.testFiles)||!unique(report.testFiles))problems.push(local(file)+': missing/duplicate Node test files');
    const commandFiles=Array.isArray(node.command)?node.command.filter(arg=>/^tests\/.+\.test\.(?:mjs|ts)$/.test(arg)):[];
    if(!same(commandFiles,report.testFiles))problems.push(local(file)+': Node command differs from declared test selection');
    if(!historicalOnly&&!same(report.testFiles,await expectedNodeFiles())){problems.push(local(file)+': current Node selection is not complete');nodeFull=false;}
    for(const test of report.testFiles??[])if(!sources[test])problems.push(local(file)+': untracked test source '+test);
  }
  if(strict&&pass(strict.status)){
    const details=JSON.parse(await observe(safePath(dirname(file),report.typeDetails)));
    Object.assign(result.strict,{base:details.base,targets:details.targets?.length,sourceFiles:details.sourceFiles,typescript:details.typescript});
    const targets=details.targets??[],typeSources=sourceMap(details,local(file)+' strict');
    if(!Array.isArray(targets)||!targets.length||!unique(targets)||!same([...targets].sort(),Object.keys(typeSources).sort()))problems.push(local(file)+': invalid strict target manifest');
    if(!pass(details.status)||details.strict!==true||!Array.isArray(details.diagnostics)||details.diagnostics.length||!Array.isArray(details.changedDuringCheck)||details.changedDuringCheck.length||strict.exitCode!==0||strict.signal)problems.push(local(file)+': strict PASS has incomplete/failed diagnostics');
    if(report.typeBase!==details.base)problems.push(local(file)+': strict comparison bases differ');
    for(const[source,hash]of Object.entries(typeSources))if(sources[source]!==hash)problems.push(local(file)+': strict/source snapshots differ for '+source);
    const checked=[...logs.get('typescript').toString('utf8').matchAll(/^Checked (.+)$/gm)].map(([,target])=>target);
    if(!same(checked,targets))problems.push(local(file)+': strict log does not complete exactly the declared targets');
    strictFull=pass(details.status)&&details.strict===true&&details.base===historicalBase&&!details.diagnostics?.length&&!details.changedDuringCheck?.length;
    if(!historicalOnly&&details.base===historicalBase&&!same(targets,expectedTypeTargets())){problems.push(local(file)+': strict historical target scope is incomplete');strictFull=false;}
    if(!Number.isInteger(details.sourceFiles)||details.sourceFiles<targets.length||typeof details.typescript!=='string')problems.push(local(file)+': missing resolved TypeScript evidence');
  }
  result.full=nodeFull&&strictFull;
  if(pass(report.status)&&(!nodeFull||!pass(strict?.status)))problems.push(local(file)+': overall PASS contains an incomplete Node/strict step');
  return result;
}

await mkdir(out,{recursive:true});
for(const definition of definitions){const file=resolve(out,definition.path),before=problems.length;let gate;
  try{
    const report=JSON.parse(await observe(file)),sources=sourceMap(report,definition.name),changed=await changes(sources),signals=browserSignals(report);
    if(changed.length)problems.push(definition.name+': '+changed.length+' executed sources changed');
    if(report.changedDuringRun?.length||report.changedDuringCheck?.length)problems.push(definition.name+': sources changed during execution');
    await artifacts(file,report);
    gate={name:definition.name,report:local(file),status:report.status,sourceCount:Object.keys(sources).length,changedSources:changed,browserSignals:signals,expectedChecks:definition.expectedChecks};
    let full;
    if(definition.name==='checks'){const detail=await central(file,report,sources);Object.assign(gate,detail);full=detail.full;}
    else{const checks=checkRows(report,definition.expectedChecks,definition.name);gate.recordedChecks=checks.rows.length;gate.passedChecks=checks.rows.filter(row=>pass(row.status)).length;full=checks.full;if(pass(report.status)&&signals.adverse.length)problems.push(definition.name+': PASS with '+signals.adverse.join(', '));}
    gate.completeCurrentGate=pass(report.status)&&full&&problems.length===before;
    if(!gate.completeCurrentGate)openGates.push({name:gate.name,status:gate.status??'UNKNOWN',report:gate.report,expectedChecks:gate.expectedChecks,recordedChecks:gate.recordedChecks,passedChecks:gate.passedChecks,reason:report.failure??'The complete current scope and its evidence are not established.'});
  }catch(error){const missing=error.code==='ENOENT'&&error.path===file;if(!missing)problems.push(definition.name+': '+String(error));gate={name:definition.name,report:local(file),status:missing?'MISSING':'INVALID',expectedChecks:definition.expectedChecks,completeCurrentGate:false};openGates.push(gate);}
  complete.set(definition.name,!!gate.completeCurrentGate);gates.push(gate);
}

// Optional, explicitly carried-forward paint proof. It is not replaced by a
// similarly named fixture, and a mismatch is never counted as a current PASS.
{
  const file=resolve(root,'production/continuity-20261208-v271/vision-paint/verification.json');
  try{const before=problems.length,report=JSON.parse(await observe(file)),sources=sourceMap(report,'retained vision-paint V271'),changed=await changes(sources);await artifacts(file,report);
    const checks=checkRows(report,6,'retained vision-paint V271'),signals=browserSignals(report);
    const eligible=Object.keys(sources).length===4&&changed.length===0&&pass(report.status)&&checks.full&&signals.adverse.length===0&&problems.length===before;
    carriedForward.push({name:'visionPaintV271',report:local(file),status:eligible?'RETAINED_CURRENT':'NOT_RETAINED',originalStatus:report.status,sourceCount:Object.keys(sources).length,requiredSourceCount:4,changedSources:changed,expectedChecks:6,recordedChecks:checks.rows.length,eligibleForCurrentCoverage:eligible,browserSignals:signals});
  }catch(error){if(error.code!=='ENOENT')problems.push('retained vision-paint V271: '+String(error));carriedForward.push({name:'visionPaintV271',status:'NOT_RETAINED',reason:String(error),eligibleForCurrentCoverage:false});}
}

// Every retained attempt is inventoried, including later failures not known when
// this aggregator was authored. Its enclosing current gate determines resolution.
const discoveredAttempts=[];
async function observeDirectory(directory){for(const entry of await readdir(directory,{withFileTypes:true})){const file=resolve(directory,entry.name);if(file===aggregate)continue;if(entry.isDirectory())await observeDirectory(file);else if(entry.isFile()){
  await observe(file);
  if(entry.name==='verification.json'&&relative(out,file).split('/').some(part=>/(?:^|-)attempt[^/]*$/.test(part)))discoveredAttempts.push(file);
}else problems.push(local(file)+': unsupported non-file evidence entry');}}
try{await observeDirectory(out);}catch(error){problems.push('V272 tree inventory: '+String(error));}
const histories=[
  {name:'initial-optics-trace',file:resolve(out,'optics-diagnostic/verification.json'),status:'DIAGNOSTIC_COMPLETE',sourceCount:702},
  {name:'cue-timing-reproductions',file:resolve(out,'cue-timing-diagnostic/verification.json'),rows:'cases',expectedRows:4},
  {name:'vocal-onset-reproductions',file:resolve(out,'vocal-onset-diagnostic/verification.json'),status:'OBSERVED',rows:'observations',expectedRows:4},
  {name:'vocal-delivery-diagnostic',file:resolve(out,'vocal-delivery-diagnostic/verification.json')},
  {name:'checks-attempt01',file:resolve(out,'checks-attempt01/verification.json'),status:'FAIL',currentGate:'checks'},
  {name:'V271-complete-receiver',file:resolve(root,'production/continuity-20261208-v271/isles/verification.json'),status:'FAIL',currentGate:'isles',expectedChecks:13},
  {name:'V271-two-complete-scenes',file:resolve(root,'production/continuity-20261208-v271/isles-multiclient/verification.json'),status:'FAIL',currentGate:'islesMulticlient',expectedChecks:21},
];
const retainedPaths=new Set(histories.map(item=>item.file));
for(const file of discoveredAttempts){if(retainedPaths.has(file))continue;const enclosing=relative(out,file).split('/')[0].replace(/-attempt.*$/,''),definition=definitions.find(item=>item.path.split('/')[0]===enclosing);
  histories.push({name:'retained-'+relative(out,dirname(file)).replaceAll('/','-'),file,currentGate:definition?.name,expectedChecks:definition?.expectedChecks});retainedPaths.add(file);
}
for(const item of histories)try{
  const report=JSON.parse(await observe(item.file)),sources=sourceMap(report,item.name);await artifacts(item.file,report);
  if(item.status&&report.status!==item.status)problems.push(item.name+': retained status changed');
  if(item.sourceCount&&Object.keys(sources).length!==item.sourceCount)problems.push(item.name+': retained source count changed');
  const record={name:item.name,report:local(item.file),historical:true,eligibleForCurrentPass:false,reportedStatus:report.status??null,sourceCount:Object.keys(sources).length,changedSinceAttempt:await changes(sources),browserSignals:browserSignals(report),reason:report.failure??report.scope};
  if(item.rows){const rows=report[item.rows];if(!Array.isArray(rows)||rows.length!==item.expectedRows||!unique(rows.map(row=>row.name??row.id)))problems.push(item.name+': missing/duplicate historical observations');record.observations=rows?.length;record.expectedObservations=item.expectedRows;}
  if(item.currentGate){record.currentGate=item.currentGate;record.resolvedByCompleteCurrentGate=complete.get(item.currentGate)===true;}
  if(item.expectedChecks){record.expectedChecks=item.expectedChecks;record.recordedChecks=report.checks?.length??0;record.passedChecks=report.checks?.filter(check=>pass(check.status)).length??0;}
  if(item.currentGate==='checks')Object.assign(record,await central(item.file,report,sources,{historicalOnly:true}));
  else await stepLogs(item.file,report);
  historical.push(record);
}catch(error){problems.push('Missing/invalid retained '+item.name+': '+String(error));}

for(const file of ['scripts/verify-continuity-evidence-v272.mjs','scripts/check-restoration-types-20261208.mjs','scripts/qa-restoration-checks-20261208.mjs'])try{await observe(resolve(root,file));}catch(error){problems.push(String(error));}
const result={schema:2,checkedAt:new Date().toISOString(),status:problems.length?'FAIL':openGates.length?'PARTIAL':'PASS',integrityStatus:problems.length?'FAIL':'PASS',coverageStatus:openGates.length?'PARTIAL':'PASS',historicalTypeBase:historicalBase,
  scope:'Current V272 complete targeted Node selection and historical strict scope; optics-clock3, real scene materials5, native7, Hunt6, one complete Isles receiver13 and two complete Isles scenes21. Optional V271 Canvas-paint6 is retained only with exactly four matching sources. Historical diagnostics and failures never substitute for current complete gates. Not full-repository tsc, external multiplayer, deployment or artistic 1:1 approval.',
  gates,carriedForward,historical,openGates,problems,files};
await writeFile(aggregate,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,integrityStatus:result.integrityStatus,coverageStatus:result.coverageStatus,gates,carriedForward,openGates,problems,fileCount:Object.keys(files).length},null,2));
process.exitCode=result.status==='PASS'?0:result.status==='PARTIAL'?2:1;
