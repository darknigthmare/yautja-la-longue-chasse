#!/usr/bin/env node
/** V273 evidence integrity and bounded coverage. Missing/failed full-scene recipes
 * remain open; a profile or isolated optical fixture never replaces those gates. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {resolve,relative,dirname,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url)),out=resolve(root,'production/continuity-20261209-v273');
const output=resolve(out,'evidence-consistency.json'),base='93b4ef8655cf4b04435aeda80faeb02be7f4049f',scene='app/game/isles/islesSceneV1.ts';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hashPattern=/^[0-9a-f]{64}$/;
const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8'}),baseSceneHash=sha(execFileSync('git',['show',base+':'+scene],{cwd:root}));
const selectedTests=['scripts/qa-isles-v273-render-profile.test.mjs','tests/isles-optics-clock-v272.test.mjs','tests/isles-render-resources-v270.test.mjs',
  'tests/isles-vision-render-v272.test.mjs','tests/isles-native-pool-v269.test.ts','tests/yautja-mask-runtime-v270.test.mjs',
  'tests/yautja-cloak-runtime-v271.test.mjs','tests/vision-paint-v271.test.mjs','tests/yautja-face-lifecycle-v271.test.mjs'];
const pins={'render-profile-baseline-v272/verification.json':'9a66390f1ccdb2701703492107ba952cd44edbc101053f11051ba66b88138f55',
  'optics-upload/baseline-02/verification.json':'aa0593935e65dcb9cde301a4b1cbcbbd055b9c4bcd67969bd8220c8c741fe140',
  'optics-upload/baseline-01/verification.json':'9c54cb2d69e59e0174568d4427a2393bfbc7c13a1528715dbbdef54c0a7d20df',
  'optics-upload/baseline-01/qa-isolation-correction.json':'df554b852c7c1ef7151241206c87b0ee19e76a82c6fd5bd9c4a29b1d90350e13'};
const problems=[],files={},reports=[],historical=[],raw=new Map();
const local=file=>relative(root,file).replaceAll('\\','/'),empty=value=>Array.isArray(value)&&value.length===0;
const unique=values=>Array.isArray(values)&&values.every(v=>typeof v==='string'&&v.trim())&&new Set(values).size===values.length;
function safe(directory,name){assert.ok(typeof name==='string'&&name&&!isAbsolute(name),'Missing/absolute evidence path');const file=resolve(directory,name),rel=relative(directory,file).replaceAll('\\','/');assert.ok(rel!=='..'&&!rel.startsWith('../'),'Evidence path escapes its directory: '+name);return file;}
async function observe(file){const bytes=await readFile(file),key=local(file),hash=sha(bytes);assert.ok(!files[key]||files[key]===hash,'File changed during aggregation: '+key);files[key]=hash;return bytes;}
async function exact(directory,name,hash){assert.match(hash??'',hashPattern,'Missing SHA-256 for '+name);const bytes=await observe(safe(directory,name));assert.equal(sha(bytes),hash,'Artifact changed: '+name);return bytes;}
async function json(file){return JSON.parse(await observe(file));}
function rows(report,count){assert.ok(Array.isArray(report.checks)&&unique(report.checks.map(v=>v.name)),'Missing/duplicate check names');return report.checks.length===count&&report.checks.every(v=>v.status==='PASS');}
function signals(report){const found=[];for(const key of ['errors','warnings','crashes','contextLosses','changedDuringRun','changedDuringCheck'])if(key in report&&!empty(report[key]))found.push(key);
  if(report.contextEvents?.some(v=>typeof v==='string'?!!v:(v.events?.length??!!v.event)))found.push('contextEvents');
  for(const trace of Object.values(report.runtimeTraces??{}))if(trace.errors?.length||trace.events?.some(v=>/webglcontext(?:lost|restored)/i.test(v.event??'')))found.push('runtimeTraces');
  for(const key of ['traceFailure','admissionTraceError','captureFailure'])if(report[key])found.push(key);
  for(const key of ['nativeAssets','nativeAudio','assets'])for(const kind of ['serverErrors','httpErrors'])if(report[key]?.[kind]?.length)found.push(key+'.'+kind);return found;}
async function sources(report,baseline=false,archives={}){const map=report.sourceSha256;assert.ok(map&&typeof map==='object'&&!Array.isArray(map)&&Object.keys(map).length,'Missing source manifest');
  for(const [name,hash]of Object.entries(map)){assert.match(hash,hashPattern);safe(root,name);const actual=archives[name]??(baseline&&name===scene?baseSceneHash:sha(await readFile(safe(root,name))));assert.equal(hash,actual,'Executed source differs: '+name);}return map;}
async function artifacts(file,report){const names=new Set();for(const item of [...(report.captures??[]),...(report.artifacts??[])]){assert.ok(!names.has(item.file),'Duplicate artifact '+item.file);names.add(item.file);await exact(dirname(file),item.file,item.sha256);}
  if(report.observer)await exact(dirname(file),report.observer.file,report.observer.sha256);}
function clean(report){assert.deepEqual(signals(report),[],'Successful report contains adverse telemetry');for(const key of ['errors','warnings','changedDuringRun'])assert.ok(empty(report[key]),'Missing clean telemetry: '+key);}
function resourceCleanup(value){assert.equal(value?.closed,true);assert.equal(value.resources,0);assert.equal(value.scopes,0);}
function pairSources(before,after){assert.deepEqual(Object.keys(before.sourceSha256).sort(),Object.keys(after.sourceSha256).sort(),'Paired source graph changed');
  for(const [name,hash]of Object.entries(before.sourceSha256))if(name!==scene)assert.equal(after.sourceSha256[name],hash,'Paired source changed: '+name);
  assert.equal(before.sourceSha256[scene],baseSceneHash);assert.notEqual(after.sourceSha256[scene],baseSceneHash,'After has no production scene change');assert.equal(after.browser,before.browser);}

async function profile(file,report,baseline){assert.equal(Object.keys(report.sourceSha256).length,712);if(report.status!=='DIAGNOSTIC_COMPLETE')return false;
  clean(report);assert.ok(empty(report.crashes));const p=report.profile;assert.equal(p?.finished,true);assert.equal(p.completedFrames,135);assert.equal(p.unfinishedFrame,null);assert.ok(empty(p.errors));
  assert.deepEqual(p.windows.map(v=>v.name),['control-before','detailed','control-after']);const indices=[];
  for(const window of p.windows){assert.equal(window.warmup.length,15);assert.equal(window.frames.length,30);assert.equal(window.completed,45);
    for(const frame of [...window.warmup,...window.frames]){indices.push(frame.index);assert.equal(frame.completedRender,true);assert.ok(frame.renderTokenAfter>frame.renderTokenBefore);assert.equal(frame.paused,false);assert.equal(frame.hidden,false);assert.equal(frame.scene.zones,49);assert.equal(frame.scene.vision,'normal');}}
  assert.deepEqual(indices,Array.from({length:135},(_,i)=>i+1));
  for(const frame of p.windows[1].frames){assert.deepEqual(frame.nativePainters.map(v=>v.role).sort(),['local','remote']);assert.ok(frame.nativePainters.every(v=>v.opticsIntensity===0&&v.opticsEnabled===0));
    assert.equal(frame.passes.length,1);const pass=frame.passes[0];assert.equal(pass.name,'main');assert.equal(pass.autoReset,true);assert.equal(pass.calls,49);assert.equal(pass.triangles,180074);
    for(const painter of frame.nativePainters)for(const kind of ['body','optics']){const expected=kind==='body'||baseline?1:0,key=painter.id+':'+kind;assert.equal(frame.textureRequests[key]??0,expected);assert.equal(frame.textureCallbacks[key]??0,expected);}}
  const manifest=await json(resolve(dirname(file),'instrumentation.json'));for(const key of ['sourceCommit','sourceSha256','transforms','bundles','instrumentationSha256','runtimeInitSha256'])assert.deepEqual(report[key],manifest[key],'Instrumentation manifest differs: '+key);
  assert.equal(report.instrumentationSha256,sha(JSON.stringify(report.transforms)));assert.equal(Object.keys(report.transforms).length,2);
  for(const [name,audit]of Object.entries(report.transforms)){assert.equal(audit.originalSha256,report.sourceSha256[name]);assert.equal(audit.recoveredOriginalSha256,audit.originalSha256);assert.ok(unique(audit.operations.map(v=>v.name)));}
  resourceCleanup(report.cleanup?.observer?.resources);assert.equal(report.cleanup.observer.campaignUnchanged,true);assert.equal(report.cleanup.observer.audio.closed,true);
  for(const key of ['slots','channels','active'])assert.equal(report.cleanup.observer.audio[key],0);for(const key of ['peerDisposed','browserClosed','serverClosed'])assert.equal(report.cleanup[key],true);return true;}

function optical(report,baseline){assert.equal(Object.keys(report.sourceSha256).length,640);if(report.status!=='PASS')return false;clean(report);assert.ok(rows(report,8),'Optics PASS without eight successful checks');
  assert.equal(report.mode,baseline?'baseline':'after');assert.deepEqual(report.profiles.map(v=>v.mask+'-'+v.role),['jungle-local','city-local','feral-local','jungle-remote']);let active=0,states=0;
  for(const entry of report.profiles){assert.equal(entry.samples.length,34);assert.ok(unique(entry.samples.map(v=>v.name)));assert.ok(empty(entry.missingAssets));assert.equal(entry.unchangedProfile,true);resourceCleanup(entry.afterDispose.resources);
    for(const kind of ['body','optics'])assert.equal(entry.textureCleanup[kind].disposed,1);
    for(const sample of entry.samples){states++;active+=Number(sample.expectedEmission);for(const key of ['sceneRgbaSha256','bodyRgbaSha256','opticsRgbaSha256'])assert.match(sample[key],hashPattern);
      assert.equal(sample.intensity>0,sample.expectedEmission);assert.equal(sample.enabled,sample.expectedEmission?1:0);assert.equal(sample.body.versionDelta,1);assert.equal(sample.body.updateDelta,1);
      const expected=baseline||sample.expectedEmission?1:0;assert.equal(sample.optics.versionDelta,expected);assert.equal(sample.optics.updateDelta,expected);assert.equal(sample.renderCalls,sample.cloaked&&sample.vision==='normal'?2:1);}}
  assert.equal(states,136);assert.equal(active,45);assert.equal(report.captures.length,184);assert.equal(report.executedThree.length,5);assert.ok(report.executedThree.every(v=>report.sourceSha256[v]));return true;}

async function checks(file,report){const logs=new Map();assert.ok(unique(report.steps?.map(v=>v.name)),'Missing/duplicate check steps');
  for(const step of report.steps)logs.set(step.name,await exact(dirname(file),step.log,step.logSha256));
  if(report.status!=='PASS')return false;assert.ok(empty(report.changedDuringCheck));assert.equal(report.typeBase,base);
  const node=report.steps.find(v=>v.name==='node-tests'),strict=report.steps.find(v=>v.name==='typescript');assert.ok(node&&strict);
  for(const step of [node,strict]){assert.equal(step.status,'PASS');assert.equal(step.exitCode,0);assert.ok(!step.signal);}
  assert.ok(unique(report.testFiles));assert.deepEqual([...report.testFiles].sort(),[...selectedTests].sort(),'Node selection differs from the published nine files');
  assert.deepEqual(node.command.filter(v=>/^(?:tests|scripts)\/.+\.test\.(?:mjs|ts)$/.test(v)),report.testFiles);
  const counts=Object.fromEntries([...logs.get('node-tests').toString().matchAll(/^# (tests|suites|pass|fail|cancelled|skipped|todo) (\d+)$/gm)].map(([,k,v])=>[k,Number(v)]));assert.deepEqual(counts,node.counts);assert.ok(counts.tests>0);assert.equal(counts.pass,counts.tests);for(const key of ['fail','cancelled','skipped','todo'])assert.equal(counts[key],0);
  for(const test of selectedTests)assert.ok(report.sourceSha256[test],'Unfingerprinted test '+test);
  const detail=await json(safe(dirname(file),report.typeDetails));assert.equal(detail.status,'PASS');assert.equal(detail.base,base);assert.equal(detail.strict,true);assert.ok(empty(detail.diagnostics)&&empty(detail.changedDuringCheck));await sources(detail);
  const targets=[...new Set((git(['diff','--name-only',base])+'\n'+git(['ls-files','--others','--exclude-standard'])).split('\n').filter(v=>/^(?:app\/|tests\/browser\/).*\.tsx?$/.test(v)))].sort();
  assert.ok(targets.length);assert.deepEqual(detail.targets,targets);assert.deepEqual(Object.keys(detail.sourceSha256).sort(),targets);
  assert.deepEqual([...logs.get('typescript').toString().matchAll(/^Checked (.+)$/gm)].map(([,v])=>v),targets);assert.ok(detail.sourceFiles>=targets.length&&typeof detail.typescript==='string');
  for(const [name,hash]of Object.entries(detail.sourceSha256))assert.equal(report.sourceSha256[name],hash,'Strict and central source manifests differ');raw.set('strictDetails',detail);return true;}

const definitions=[
  {name:'profileBaseline',path:'render-profile-baseline-v272/verification.json',kind:'diagnostic-baseline',baseline:true,validate:profile},
  {name:'profileAfter',path:'render-profile-after-v273/verification.json',kind:'diagnostic',validate:profile},
  {name:'opticsBaseline',path:'optics-upload/baseline-02/verification.json',kind:'isolated-baseline',baseline:true,validate:(_f,r,b)=>optical(r,b)},
  {name:'opticsAfter',path:'optics-upload/after-01/verification.json',kind:'isolated-functional',validate:(_f,r,b)=>optical(r,b)},
  {name:'checks',path:'checks/verification.json',kind:'targeted-node-and-strict',validate:checks},
  {name:'receiver13',path:'isles-receiver13-after/verification.json',kind:'complete-scene',expectedChecks:13},
  {name:'multiclient21',path:'isles-multiclient21-after/verification.json',kind:'two-complete-scenes',expectedChecks:21},
];
for(const definition of definitions){const file=resolve(out,definition.path),record={name:definition.name,kind:definition.kind,report:local(file),completeEvidence:false};let report;
  try{report=await json(file);raw.set(definition.name,report);if(pins[definition.path])assert.equal(files[local(file)],pins[definition.path],'Established baseline changed');
    Object.assign(record,{recordedStatus:report.status,sourceCount:Object.keys(report.sourceSha256??{}).length,recordedChecks:report.checks?.length,passedChecks:report.checks?.filter(v=>v.status==='PASS').length,expectedChecks:definition.expectedChecks,adverseTelemetry:signals(report)});
    record.telemetry={reportedChannels:['errors','warnings','crashes','contextEvents','runtimeTraces'].filter(v=>v in report),contextPages:report.contextEvents?.length??null,cleanupEntries:report.cleanups?.length??null,
      sceneExitCheckPassed:report.checks?.some(v=>v.status==='PASS'&&/scene exits? releases?/.test(v.name))??false,qualification:'Empty or absent event/cleanup collections do not establish that the collection or exit stage was reached.'};
    await sources(report,definition.baseline);await artifacts(file,report);
    if(definition.validate)record.completeEvidence=await definition.validate(file,report,!!definition.baseline);
    else {const full=rows(report,definition.expectedChecks);if(report.status==='PASS'){clean(report);assert.ok(full,'PASS without all expected successful checks');record.completeEvidence=true;}}
    record.status=record.completeEvidence?'COMPLETE':report.status??'UNKNOWN';
    if(!record.completeEvidence)record.reason=report.failure??'The required complete execution is not established.';
    if(definition.expectedChecks){record.recordedFailedChecks=report.checks.filter(v=>v.status==='FAIL').length;record.failedChecks=record.recordedFailedChecks;record.enteredChecks=record.recordedChecks;
      // This runner appends only successful checks. Classify its interrupted
      // fourth stage from the exact failed source line, without adding a report row.
      if(definition.name==='multiclient21'&&report.status==='FAIL'&&record.recordedChecks===3&&record.passedChecks===3){const source='scripts/qa-isles-multiclient-v272.mjs',match=/qa-isles-multiclient-v272\.mjs:(\d+):\d+/.exec(report.failure??''),lines=(await readFile(safe(root,source),'utf8')).split('\n');
        if(match&&lines[Number(match[1])-1]?.includes("observedOptics().includes('second-cloaked-flash')")){const name=/check\('([^']+)'/.exec(lines.slice(Number(match[1])).join('\n'))?.[1];assert.ok(name);record.interruptedCheck={name,status:'FAIL',recordedAsCheck:false,source,line:Number(match[1]),basis:'Inference from the failure stack and the unchanged executed runner: the optical wait threw before this check could be appended.'};record.failedChecks++;record.enteredChecks++;}}
      record.checksWithoutResult=definition.expectedChecks-record.recordedChecks;record.notReachedChecks=record.failedChecks||record.completeEvidence?Math.max(0,definition.expectedChecks-record.enteredChecks):null;
      record.executionProgress=record.recordedChecks===0?'NO_CHECK_RECORDED':`${record.passedChecks} passed, ${record.failedChecks} failed or interrupted, ${record.notReachedChecks??'unknown'} not reached`;}
    if(definition.validate&&definition.name!=='checks')record.telemetry.resourceCleanupVerified=record.completeEvidence;
    if(definition.name==='checks'){record.node=report.steps?.find(v=>v.name==='node-tests')?.counts;const detail=raw.get('strictDetails');record.strict={status:detail?.status??report.steps?.find(v=>v.name==='typescript')?.status??'MISSING',base:detail?.base??report.typeBase,targets:detail?.targets,resolvedSources:detail?.sourceFiles};}
  }catch(error){const missing=error.code==='ENOENT'&&error.path===file&&!report;record.status=missing?'MISSING':'INVALID';record.reason=String(error);if(!missing)problems.push(definition.name+': '+String(error));}reports.push(record);}

const comparisons=[];
for(const [name,beforeName,afterName]of [['renderProfile','profileBaseline','profileAfter'],['opticalPixels','opticsBaseline','opticsAfter']]){const result={name,complete:false};
  try{const before=raw.get(beforeName),after=raw.get(afterName);if(!reports.find(v=>v.name===beforeName)?.completeEvidence||!reports.find(v=>v.name===afterName)?.completeEvidence){result.status='INCOMPLETE';result.reason='Both valid, complete paired reports are required.';}
    else{pairSources(before,after);
      if(name==='renderProfile'){assert.deepEqual(before.configuration,after.configuration);assert.deepEqual(before.graphics,after.graphics);assert.equal(before.runtimeInitSha256,after.runtimeInitSha256);
        for(const key of Object.keys(before.transforms))assert.deepEqual(before.transforms[key].operations,after.transforms[key].operations,'Instrumentation operations changed');
        const timing=r=>({renderMs:r.summary.detailed.productionRenderMs,controlBeforeMedianMs:r.summary['control-before'].productionRenderMs.median,controlAfterMedianMs:r.summary['control-after'].productionRenderMs.median,controlDriftMs:r.summary.overheadObservation.controlDriftMs});
        result.summary={opticalUploadsBefore:60,opticalUploadsAfter:0,bodyUploadsBefore:60,bodyUploadsAfter:60,before:timing(before),after:timing(after),performanceConclusion:'NO_FLUIDITY_GAIN_DEMONSTRATED'};
        result.observed={before:before.summary,after:after.summary,qualification:'Synchronous occupancy and Three upload callbacks; variable controls do not establish isolated GPU time, target FPS or voice-gate acceptance.'};}
      else{const beforeFile=resolve(out,definitions.find(v=>v.name===beforeName).path),reference=after.baseline.path.replaceAll('\\','/'),expected=local(beforeFile);assert.ok(reference===expected||reference.endsWith('/'+expected),'Wrong baseline path provenance');assert.equal(after.baseline.sha256,files[local(beforeFile)]);assert.equal(after.observer.sha256,before.observer.sha256);
        let equalHashes=0;for(let p=0;p<before.profiles.length;p++)for(let i=0;i<34;i++){const a=before.profiles[p].samples[i],b=after.profiles[p].samples[i];assert.equal(a.name,b.name);
          for(const key of ['sceneRgbaSha256','bodyRgbaSha256','opticsRgbaSha256']){assert.equal(a[key],b[key],'Before/after pixels differ');equalHashes++;}for(const key of ['intensity','renderCalls','expectedEmission'])assert.equal(a[key],b[key]);}
        assert.equal(equalHashes,408);assert.equal(after.checks[7].evidence.status,'EXACT_PIXELS');assert.equal(after.checks[7].evidence.frames,136);result.observed={states:136,equalRgbaHashes:408,opticalUploadsBefore:136,opticalUploadsAfter:45,inactiveUploadsRemoved:91,bodyUploadsBefore:136,bodyUploadsAfter:136};}
      result.status='COMPLETE';result.complete=true;}
  }catch(error){result.status='INVALID';result.reason=String(error);problems.push(name+': '+String(error));}comparisons.push(result);}

// The first optical attempt is immutable history, including its six warnings.
try{const directory=resolve(out,'optics-upload/baseline-01'),file=resolve(directory,'verification.json'),report=await json(file),correction=await json(resolve(directory,'qa-isolation-correction.json')),archives={};
  for(const name of ['verification.json','qa-isolation-correction.json'])assert.equal(files[local(resolve(directory,name))],pins['optics-upload/baseline-01/'+name]);
  assert.equal(report.status,'FAIL');assert.equal(correction.baselineStatus,'FAIL');assert.equal(report.warnings.length,6);assert.deepEqual(correction.warningOrder.map(v=>v.text),report.warnings);
  for(const item of correction.sourceArchives){const bytes=await exact(directory,item.file,item.sha256);assert.equal(report.sourceSha256[item.source],sha(bytes));archives[item.source]=sha(bytes);}
  await sources(report,true,archives);await artifacts(file,report);historical.push({name:'optics-baseline-01',report:local(file),status:'FAIL',eligibleForCurrentPass:false,checks:report.checks.length,warnings:report.warnings,archivedSources:Object.keys(archives),reason:report.failure});
}catch(error){problems.push('Preserved optical failure: '+String(error));historical.push({name:'optics-baseline-01',status:'INVALID_OR_MISSING',eligibleForCurrentPass:false,reason:String(error)});}

async function inventory(directory){for(const entry of await readdir(directory,{withFileTypes:true})){const file=resolve(directory,entry.name);if(file===output)continue;if(entry.isDirectory())await inventory(file);else {assert.ok(entry.isFile(),'Non-file evidence entry');await observe(file);}}}
try{await inventory(out);await observe(resolve(root,'scripts/verify-continuity-evidence-v273.mjs'));}catch(error){problems.push('Evidence inventory: '+String(error));}
const gates=[...reports.filter(v=>['checks','receiver13','multiclient21'].includes(v.name)).map(v=>({...v,complete:v.completeEvidence})),comparisons.find(v=>v.name==='opticalPixels')];
const openGates=gates.filter(v=>!v.complete),diagnostic=comparisons.find(v=>v.name==='renderProfile'),integrityStatus=problems.length?'FAIL':'PASS',coverageStatus=openGates.length?'PARTIAL':'PASS';
const result={schema:1,checkedAt:new Date().toISOString(),status:problems.length?'FAIL':openGates.length||!diagnostic.complete?'PARTIAL':'PASS',integrityStatus,coverageStatus,
  diagnosticStatus:diagnostic.complete?'COMPLETE':'INCOMPLETE',base,scope:'V273 delta: published nine-file Node selection, strict changed app/browser targets since prepared V272; isolated optical pixel/upload comparison; receiver13 and two-full-scene21 separately. The 135-render paired profile is diagnostic. No full repository tsc, deployment, external multiplayer, target-device FPS or artistic 1:1 approval.',
  reports,comparisons,gates,historical,openGates,problems,files};
if(!process.argv.includes('--check-only')){await mkdir(out,{recursive:true});await writeFile(output,JSON.stringify(result,null,2)+'\n');}
console.log(JSON.stringify({status:result.status,integrityStatus,coverageStatus,diagnosticStatus:result.diagnosticStatus,reports,comparisons:comparisons.map(({observed,...v})=>v),openGates,problems,fileCount:Object.keys(files).length},null,2));
process.exitCode=result.status==='PASS'?0:result.status==='PARTIAL'?2:1;
