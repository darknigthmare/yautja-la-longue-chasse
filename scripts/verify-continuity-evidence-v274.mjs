#!/usr/bin/env node
/** V274 evidence integrity is distinct from full-scene functional coverage.
 * --check-only reads everything without creating or changing any file.
 * --add-baseline-archive permits exactly the historical source archive to be
 * added to an existing inventory; every previously sealed file must be intact.
 * Exit 0: every declared gate passed; 2: valid available evidence, partial
 * coverage; 1: corrupt, inconsistent or unverifiable provided evidence. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve,relative,dirname,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';

const defaultRoot=fileURLToPath(new URL('../',import.meta.url));
const baseCommit='140c0a8873b95b6241c02d0fb33c09c3d48b7599',scene='app/game/isles/islesSceneV1.ts';
const beforeScene='a61bf36b9f0d24bdcb8b7a18b770e67e1f6b2eac0383fdf983d103dcc5853113';
const afterScene='97086f9af7e445b9a1f083239b2e0fc5eacf6bc50dd542cba10b070d0f909a77';
const hashPattern=/^[0-9a-f]{64}$/,sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const evidenceRelative='production/continuity-20261209-v274';
const aggregateName='evidence-consistency.json',inventoryName='evidence-inventory.json';
const baselineArchiveName='source-baseline/islesSceneV1.v273.ts.txt';
const baselineArchiveRelative=evidenceRelative+'/'+baselineArchiveName;
const tests=['scripts/qa-isles-three-cost-v274.test.mjs','scripts/qa-isles-v273-render-profile.test.mjs',
  'tests/isles-optics-clock-v272.test.mjs','tests/isles-render-resources-v270.test.mjs','tests/isles-vision-render-v272.test.mjs',
  'tests/isles-native-pool-v269.test.ts','tests/yautja-mask-runtime-v270.test.mjs','tests/yautja-cloak-runtime-v271.test.mjs',
  'tests/vision-paint-v271.test.mjs','tests/yautja-face-lifecycle-v271.test.mjs'];
const typeTargets=[scene,'tests/browser/isles-shadow-reuse-v274.fixture.ts'];
const profileCases={visible:{before:'three-cost-baseline-v273-visible-r2',after:'three-cost-after-v274-visible'},
  cloaked:{before:'three-cost-baseline-v273-cloaked',after:'three-cost-after-v274-cloaked'}};
const empty=value=>Array.isArray(value)&&value.length===0;
const unique=values=>Array.isArray(values)&&new Set(values).size===values.length;

export function safeEvidencePath(directory,name){
  assert.ok(typeof name==='string'&&name&&!isAbsolute(name),'Missing or absolute evidence path');
  const file=resolve(directory,name),rel=relative(directory,file).replaceAll('\\','/');
  assert.ok(rel!=='..'&&!rel.startsWith('../'),'Evidence path escapes its directory: '+name);return file;
}
export function excludedFromInventory(name){
  return name===aggregateName||name===inventoryName||name==='publication'||/^publication(?:\/|[-_.])/i.test(name);
}
export function coverageOutcome(gates,problems){
  const passed=gates.filter(gate=>gate.passed===true).length;
  const integrity=problems.length?'FAIL':'PASS',coverage=gates.length&&passed===gates.length?'COMPLETE':'PARTIAL';
  return{integrity,coverage,status:integrity==='FAIL'?'INTEGRITY_FAIL':coverage==='COMPLETE'?'PASS':'PARTIAL',
    declaredGates:gates.length,passedGates:passed,openGates:gates.length-passed,exitCode:integrity==='FAIL'?1:coverage==='COMPLETE'?0:2};
}
export function executionProgress(report,expected,interrupted=null){
  assert.ok(Array.isArray(report.checks)&&unique(report.checks.map(value=>value.name)),'Missing or duplicate check rows');
  assert.ok(report.checks.every(value=>['PASS','FAIL'].includes(value.status)),'Unknown recorded check status');
  const passed=report.checks.filter(value=>value.status==='PASS').length,recordedFailed=report.checks.filter(value=>value.status==='FAIL').length;
  const entered=report.checks.length+Number(!!interrupted);assert.ok(entered<=expected,'More checks than declared');
  return{expected,recorded:report.checks.length,passed,recordedFailed,interrupted:interrupted?1:0,
    failedOrInterrupted:recordedFailed+Number(!!interrupted),notReached:expected-entered,
    interruptedCheck:interrupted,qualification:'An inferred interrupted check is separate from original report rows; later checks are not treated as passed.'};
}

export async function verifyArchivedBaselineV274({root=defaultRoot}={}){
  const archived=await readFile(safeEvidencePath(root,baselineArchiveRelative));
  assert.equal(sha(archived),beforeScene,'Archived V273 scene differs from the baseline SHA-256');
  // Corroboration uses local Git objects only. In particular a partial clone
  // must not fetch a missing historical object while running --check-only.
  const gitOptions={cwd:root,env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},stdio:['ignore','pipe','pipe']};
  const gitArgs=['-c','protocol.allow=never'];let available=false;
  try{execFileSync('git',[...gitArgs,'cat-file','-e',baseCommit+'^{commit}'],gitOptions);available=true;}
  catch(error){if(![1,128].includes(error.status)&&error.code!=='ENOENT')throw error;}
  if(available){
    const historical=execFileSync('git',[...gitArgs,'show',baseCommit+':'+scene],gitOptions);
    assert.equal(sha(historical),beforeScene,'Locally available base Git object differs from the historical SHA-256');
    assert.ok(archived.equals(historical),'Archived source is not byte-identical to the locally available base Git object');
  }
  return{path:baselineArchiveRelative,bytes:archived.length,sha256:beforeScene,archiveVerified:true,
    localGit:{baseCommit,available,verified:available,status:available?'MATCHED_ARCHIVE':'BASE_COMMIT_UNAVAILABLE_ARCHIVE_VERIFIED',fetchAllowed:false},
    policy:'The exact archived source and pinned SHA-256 suffice without historical Git ancestry. A locally available historical Git object must also match; verification never fetches it.'};
}

export async function inspectEvidenceV274({root=defaultRoot,checkOnly=true,historicalSourceCommit=null,addBaselineArchive=false}={}){
  assert.ok(historicalSourceCommit===null||typeof historicalSourceCommit==='string'&&/^[0-9a-f]{40}$/.test(historicalSourceCommit),
    'Historical source requires a complete immutable Git commit SHA');
  assert.ok(!historicalSourceCommit||checkOnly,'Historical verification requires check-only; frozen evidence cannot be rewritten');
  assert.ok(!(checkOnly&&addBaselineArchive),'--check-only cannot migrate or write an inventory');
  const out=resolve(root,evidenceRelative),problems=[],gates=[],historical=[],bytesCache=new Map(),reports=new Map(),observedFiles=new Map();
  const git=(...args)=>execFileSync('git',['-c','protocol.allow=never',...args],{cwd:root,maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe'],
    env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}});
  let historicalTree=null,historicalTreeSha=null;
  if(historicalSourceCommit){
    assert.equal(git('rev-parse','--verify',historicalSourceCommit+'^{commit}').toString().trim(),historicalSourceCommit,
      'Historical source commit is unavailable');
    historicalTreeSha=git('rev-parse',historicalSourceCommit+'^{tree}').toString().trim();
    historicalTree=new Map(git('ls-tree','-r','-z',historicalSourceCommit).toString().split('\0').filter(Boolean).map(row=>{
      const at=row.indexOf('\t'),[mode,type,blob]=row.slice(0,at).split(' ');return[row.slice(at+1),{mode,type,blob}];
    }));
  }
  const historicalBlobs=new Map(),verifiedHistoricalSources=new Set(),currentSources=new Map();
  let baselineArchive=null;
  const local=file=>relative(root,file).replaceAll('\\','/');
  const read=async file=>{if(!bytesCache.has(file)){const bytes=await readFile(file);bytesCache.set(file,bytes);observedFiles.set(file,sha(bytes));}return bytesCache.get(file);};
  const json=async file=>JSON.parse(await read(file));
  const hash=async file=>sha(await read(file));
  const historicalSource=name=>{
    safeEvidencePath(root,name);const entry=historicalTree?.get(name);
    assert.ok(entry?.type==='blob'&&['100644','100755'].includes(entry.mode),'Historical source is not an available regular Git file: '+name);
    if(!historicalBlobs.has(entry.blob))historicalBlobs.set(entry.blob,git('cat-file','blob',entry.blob));
    return historicalBlobs.get(entry.blob);
  };
  const observeCurrentSource=async(name,expected)=>{
    const previous=currentSources.get(name);
    if(previous){assert.equal(previous.expectedSha256,expected,'Conflicting current source reference: '+name);return previous.actualSha256;}
    let actual=null;
    try{actual=await hash(safeEvidencePath(root,name));}catch(error){if(error.code!=='ENOENT')throw error;}
    currentSources.set(name,{path:name,expectedSha256:expected,actualSha256:actual,
      status:actual===null?'MISSING':actual===expected?'MATCH':'CHANGED'});return actual;
  };
  const exact=async(directory,name,expected)=>{assert.match(expected??'',hashPattern,'Missing SHA-256 for '+name);const file=safeEvidencePath(directory,name);assert.equal(await hash(file),expected,'Artifact changed: '+local(file));return read(file);};
  const reference=async(value,expectedRelative)=>{assert.ok(value&&typeof value.path==='string','Missing evidence reference');
    const recorded=value.path.replaceAll('\\','/');assert.ok(recorded===expectedRelative||recorded.endsWith('/'+expectedRelative),'Unexpected provenance path '+recorded);
    await exact(root,expectedRelative,value.sha256);};
  const sourceManifest=async(report,mode='after',archives={})=>{
    assert.ok(report.sourceSha256&&typeof report.sourceSha256==='object'&&Object.keys(report.sourceSha256).length,'Missing source manifest');
    for(const [name,expected]of Object.entries(report.sourceSha256)){
      assert.match(expected,hashPattern);safeEvidencePath(root,name);
      if(name===scene){assert.equal(expected,mode==='before'?beforeScene:afterScene,'Wrong application provenance');continue;}
      if(archives[name]){
        assert.equal(await hash(archives[name]),expected,'Archived executed source unavailable or changed: '+name);
        if(historicalSourceCommit){assert.equal(sha(historicalSource(local(archives[name]))),expected,'Historical archived source differs: '+name);
          verifiedHistoricalSources.add(local(archives[name]));}
        continue;
      }
      const current=await observeCurrentSource(name,expected);
      // Dependencies are never invented Git inputs: their actual installed bytes
      // still have to match the recorded hashes in either verification mode.
      const actual=historicalSourceCommit&&!name.startsWith('node_modules/')?sha(historicalSource(name)):current;
      assert.equal(actual,expected,'Executed source unavailable or changed: '+name);
      if(historicalSourceCommit&&!name.startsWith('node_modules/'))verifiedHistoricalSources.add(name);
    }
  };
  const captures=async(file,report)=>{const entries=[...(report.captures??[]),...(report.artifacts??[])];
    assert.ok(unique(entries.map(value=>value.file)),'Duplicate capture or artifact');
    for(const item of entries)await exact(dirname(file),item.file,item.sha256);
    if(report.observer)await exact(dirname(file),report.observer.file,report.observer.sha256);
  };
  const telemetry=report=>{
    const result={};for(const key of ['errors','warnings','crashes','contextEvents','changedDuringRun','changedDuringCheck','cleanups'])
      result[key]=key in report?{reported:true,count:Array.isArray(report[key])?report[key].length:null}:{reported:false,count:null};
    return result;
  };
  const clean=report=>{
    for(const key of ['errors','warnings','crashes','changedDuringRun','changedDuringCheck'])if(key in report)assert.ok(empty(report[key]),'Successful report has adverse '+key);
    for(const source of [report.assets,report.nativeAssets,report.nativeAudio].filter(Boolean))for(const key of ['serverErrors','httpErrors'])if(key in source)assert.ok(empty(source[key]),'Asset error '+key);
  };
  const resources=value=>{assert.equal(value?.closed,true);assert.equal(value.resources,0);assert.equal(value.scopes,0);};
  const profileCleanup=report=>{const c=report.cleanup;resources(c?.observer?.resources);assert.equal(c.observer.campaignUnchanged,true);
    assert.equal(c.observer.audio.closed,true);for(const key of ['slots','channels','active'])assert.equal(c.observer.audio[key],0);
    for(const key of ['peerDisposed','browserClosed','serverClosed'])assert.equal(c[key],true);};
  const pairedSources=(before,after)=>{
    assert.deepEqual(Object.keys(before.sourceSha256).sort(),Object.keys(after.sourceSha256).sort(),'Paired source graph changed');
    const changes=Object.keys(before.sourceSha256).filter(name=>before.sourceSha256[name]!==after.sourceSha256[name]);assert.deepEqual(changes,[scene]);
    assert.equal(before.sourceSha256[scene],beforeScene);assert.equal(after.sourceSha256[scene],afterScene);
  };
  const gate=async(name,path,kind,validate)=>{
    const file=resolve(out,path),record={name,kind,path:local(file),passed:false};let report;
    try{report=await json(file);reports.set(name,report);record.recordedStatus=report.status;record.sha256=await hash(file);record.telemetry=telemetry(report);
      const result=await validate(report,file);Object.assign(record,result??{});record.integrity='PASS';record.status=record.passed?'PASS':report.status??'INCOMPLETE';
    }catch(error){const missing=error.code==='ENOENT'&&error.path===file&&!report;
      record.integrity=missing?'NOT_PROVIDED':'FAIL';record.status=missing?'MISSING':'INVALID';record.reason=String(error);
      if(!missing)problems.push(name+': '+String(error));}
    gates.push(record);return record;
  };

  try{
    await exact(root,baselineArchiveRelative,beforeScene);
    baselineArchive=await verifyArchivedBaselineV274({root});
    const current=await observeCurrentSource(scene,afterScene);
    assert.equal(historicalSourceCommit?sha(historicalSource(scene)):current,afterScene,
      historicalSourceCommit?'Historical application witness differs from the measured V274 snapshot':'Current application differs from the measured V274 snapshot');
    if(historicalSourceCommit)verifiedHistoricalSources.add(scene);
  }catch(error){problems.push('application provenance: '+String(error));}

  await gate('node69AndStrict2','checks/verification.json','targeted code checks',async(report,file)=>{
    await sourceManifest(report);assert.equal(report.typeBase,baseCommit);assert.deepEqual(report.testFiles,tests);
    assert.ok(unique(report.steps.map(step=>step.name)));const logs=new Map();
    for(const step of report.steps)logs.set(step.name,(await exact(dirname(file),step.log,step.logSha256)).toString());
    const node=report.steps.find(step=>step.name==='node-tests'),strict=report.steps.find(step=>step.name==='typescript');assert.ok(node&&strict);
    const counts=Object.fromEntries([...logs.get('node-tests').matchAll(/^# (tests|suites|pass|fail|cancelled|skipped|todo) (\d+)$/gm)].map(([,key,value])=>[key,Number(value)]));
    assert.deepEqual(counts,node.counts);assert.equal(counts.tests,69);assert.deepEqual(node.command.filter(arg=>/^(?:tests|scripts)\/.+\.test\.(?:mjs|ts)$/.test(arg)),tests);
    const detail=await json(safeEvidencePath(dirname(file),report.typeDetails));assert.equal(detail.base,baseCommit);assert.equal(detail.strict,true);assert.deepEqual(detail.targets,typeTargets);
    assert.deepEqual(Object.keys(detail.sourceSha256).sort(),[...typeTargets].sort());await sourceManifest(detail);
    assert.deepEqual([...logs.get('typescript').matchAll(/^Checked (.+)$/gm)].map(([,path])=>path),typeTargets);
    for(const [name,value]of Object.entries(detail.sourceSha256))assert.equal(value,report.sourceSha256[name]);
    if(report.status==='PASS'){
      clean(report);assert.equal(detail.status,'PASS');assert.ok(empty(detail.diagnostics)&&empty(detail.changedDuringCheck));assert.equal(counts.pass,69);
      for(const key of ['fail','cancelled','skipped','todo'])assert.equal(counts[key],0);
      for(const step of [node,strict]){assert.equal(step.status,'PASS');assert.equal(step.exitCode,0);assert.equal(step.signal,null);}
    }
    return{passed:report.status==='PASS',node:counts,strict:{status:detail.status,targets:detail.targets,resolvedSources:detail.sourceFiles},resourceCleanup:'NOT_APPLICABLE'};
  });

  for(const [mode,path]of [['before','baseline-01'],['after','after-01']])await gate('shadow'+mode,'shadow-reuse/'+path+'/verification.json','targeted pixel and shadow fixture',async(report,file)=>{
    await sourceManifest(report,mode);await captures(file,report);assert.equal(report.mode,mode==='before'?'baseline':'after');assert.equal(report.baselineCommit,baseCommit);
    assert.equal(report.checks.length,7);assert.ok(unique(report.checks.map(check=>check.name)));assert.equal(report.captures.length,36);
    assert.equal(report.scenarios.length,2);assert.equal(report.executedThree.length,5);assert.ok(report.executedThree.every(path=>report.sourceSha256[path]));
    let states=0;for(const scenario of report.scenarios){states+=scenario.samples.length;assert.equal(scenario.unchangedKits,true);assert.ok(empty(scenario.missingAssets));
      resources(scenario.afterDispose.resources);assert.equal(scenario.afterDispose.nativePool.slots,0);assert.equal(scenario.afterDispose.nativePool.running,0);
      for(const painter of scenario.painterCleanup)for(const kind of ['body','optics'])assert.deepEqual(painter[kind],[1,1]);
      assert.equal(scenario.actualRenderer.antialias,true);assert.deepEqual(scenario.actualRenderer.shadowSize,[2048,2048]);assert.equal(scenario.actualRenderer.shadowType,1);
    }
    assert.equal(states,24);
    if(report.status==='PASS'){clean(report);assert.ok(report.checks.every(check=>check.status==='PASS'));}
    return{passed:report.status==='PASS',checks:report.checks.length,states,captures:report.captures.length,resourceCleanup:'VERIFIED_FOR_BOTH_SCENARIOS'};
  });
  await gate('shadowPixelComparison','shadow-reuse/review-01/comparison.json','paired exact pixels',async(review)=>{
    const before=reports.get('shadowbefore'),after=reports.get('shadowafter');assert.ok(before&&after);pairedSources(before,after);
    await reference(review.baseline,evidenceRelative+'/shadow-reuse/baseline-01/verification.json');await reference(review.after,evidenceRelative+'/shadow-reuse/after-01/verification.json');
    await reference(after.baseline,evidenceRelative+'/shadow-reuse/baseline-01/verification.json');
    assert.deepEqual(before.arrangements,after.arrangements);assert.equal(before.browser,after.browser);assert.equal(before.observer.sha256,after.observer.sha256);
    const totals={sceneHashes:0,bodyHashes:0,opticsHashes:0,shadowUpdatesBefore:0,shadowUpdatesAfter:0,shadowDrawsBefore:0,shadowDrawsAfter:0,rgbaHashPairs:0};let states=0;
    for(let s=0;s<before.scenarios.length;s++){
      const b=before.scenarios[s],a=after.scenarios[s];assert.equal(a.scenario,b.scenario);assert.equal(a.samples.length,b.samples.length);
      for(let i=0;i<b.samples.length;i++){
        const x=b.samples[i],y=a.samples[i];assert.equal(x.name,y.name);assert.deepEqual(x.options,y.options);assert.deepEqual(x.sceneDimensions,y.sceneDimensions);
        assert.match(x.sceneRgbaSha256,hashPattern);assert.equal(x.sceneRgbaSha256,y.sceneRgbaSha256);totals.sceneHashes++;states++;
        assert.equal(x.natives.length,y.natives.length);
        for(let n=0;n<x.natives.length;n++){const bn=x.natives[n],an=y.natives[n];assert.equal(bn.id,an.id);assert.equal(bn.attached,an.attached);assert.deepEqual(bn.dimensions,an.dimensions);
          for(const [field,count]of [['bodyRgbaSha256','bodyHashes'],['opticsRgbaSha256','opticsHashes']]){assert.match(bn[field],hashPattern);assert.equal(bn[field],an[field]);totals[count]++;}}
        totals.shadowUpdatesBefore+=x.shadowUpdates;totals.shadowUpdatesAfter+=y.shadowUpdates;totals.shadowDrawsBefore+=x.shadowDraws;totals.shadowDrawsAfter+=y.shadowDraws;
      }
      for(const fault of a.faults){assert.equal(fault.caught,fault.sentinel);assert.equal(fault.shadowAutoAfter,true);assert.equal(fault.targetRestored,true);assert.equal(fault.nativeGroupsVisible,true);assert.equal(fault.backgroundSamplersRestored,true);}
    }
    totals.rgbaHashPairs=totals.sceneHashes+totals.bodyHashes+totals.opticsHashes;assert.equal(states,24);assert.equal(totals.rgbaHashPairs,106);assert.deepEqual(review.totals,totals);
    assert.equal(review.states.length,24);assert.ok(review.states.every(state=>state.pixelComparison==='EXACT'));assert.equal(review.status,'PASS_TARGETED_PIXEL_AND_SHADOW_CHECKS');
    return{passed:true,states,rgbaHashPairs:totals.rgbaHashPairs,shadowUpdates:[totals.shadowUpdatesBefore,totals.shadowUpdatesAfter],shadowDraws:[totals.shadowDrawsBefore,totals.shadowDrawsAfter],globalGameplayAcceptance:false};
  });

  const validateProfile=async(report,file,mode,condition,{historicalAttempt=false}={})=>{
    const archives={};if(historicalAttempt)for(const name of ['qa-isles-three-cost-v274.mjs','qa-isles-three-cost-v274-runtime.mjs','qa-isles-three-cost-v274-instrument.mjs','qa-isles-three-cost-v274.test.mjs'])archives['scripts/'+name]=resolve(dirname(file),'diagnostic-source',name);
    await sourceManifest(report,mode,archives);
    const manifest=await json(resolve(dirname(file),'instrumentation.json'));
    for(const key of ['caseName','condition','sourceCommit','sourceSha256','transforms','bundles','instrumentationSha256','runtimeInitSha256','deepRuntimeInitSha256'])assert.deepEqual(report[key],manifest[key],'Profile manifest differs: '+key);
    assert.equal(report.instrumentationSha256,sha(JSON.stringify(report.transforms)));assert.equal(Object.keys(report.transforms).length,3);
    for(const [name,audit]of Object.entries(report.transforms)){assert.equal(audit.originalSha256,report.sourceSha256[name]);assert.equal(audit.recoveredOriginalSha256,audit.originalSha256);}
    assert.equal(report.sourceCommit,baseCommit);assert.equal(report.condition,condition);assert.equal(report.profile.finished,true);assert.equal(report.profile.completedFrames,24);assert.equal(report.three.completedFrames,24);
    assert.ok(empty(report.profile.errors)&&empty(report.three.errors));assert.equal(report.profile.unfinishedFrame,null);assert.equal(report.three.unfinishedFrame,null);
    assert.deepEqual(report.profile.windows.map(window=>window.name),['control-before','detailed','control-after']);const indices=[];
    for(const window of report.profile.windows){assert.equal(window.warmup.length,2);assert.equal(window.frames.length,6);assert.equal(window.completed,8);
      for(const frame of [...window.warmup,...window.frames]){indices.push(frame.index);assert.equal(frame.completedRender,true);assert.ok(frame.renderTokenAfter>frame.renderTokenBefore);assert.equal(frame.paused,false);assert.equal(frame.hidden,false);assert.equal(frame.scene.zones,49);assert.equal(frame.scene.vision,'normal');}}
    assert.deepEqual(indices,Array.from({length:24},(_,i)=>i+1));
    if(!historicalAttempt)for(const frame of report.three.frames){assert.equal(frame.local.cloaked,condition==='cloaked');assert.equal(frame.local.cloakAmount,condition==='cloaked'?1:0);}
    const png=await read(resolve(dirname(file),'condition-before.png'));assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    profileCleanup(report);clean(report);
    if(historicalAttempt){assert.equal(report.status,'DIAGNOSTIC_INCOMPLETE');assert.match(report.failure,/Condition must remain unchanged in every completed frame/);assert.ok(report.three.frames.every(frame=>frame.local.cloakAmount===null));}
    else assert.equal(report.status,'DIAGNOSTIC_COMPLETE');
    return{passed:!historicalAttempt,completedRenders:24,detailedSamples:6,sourceCount:Object.keys(report.sourceSha256).length,resourceCleanup:'VERIFIED'};
  };
  for(const [condition,pair]of Object.entries(profileCases))for(const [mode,path]of Object.entries(pair))await gate('profile-'+condition+'-'+mode,path+'/verification.json','full scene profile',
    (report,file)=>validateProfile(report,file,mode,condition));
  await gate('workComparison','three-cost-comparison-v274.json','paired submitted work',async(comparison)=>{
    assert.equal(comparison.status,'WORK_REDUCTION_VERIFIED');const reduction={};
    for(const [condition,pair]of Object.entries(profileCases)){
      const before=reports.get('profile-'+condition+'-before'),after=reports.get('profile-'+condition+'-after');assert.ok(before&&after);pairedSources(before,after);
      assert.deepEqual(before.configuration,after.configuration);assert.deepEqual(before.graphics,after.graphics);assert.equal(before.browser,after.browser);
      assert.equal(before.runtimeInitSha256,after.runtimeInitSha256);assert.equal(before.deepRuntimeInitSha256,after.deepRuntimeInitSha256);
      assert.deepEqual(before.summary.detailed.textureRequests,after.summary.detailed.textureRequests);assert.deepEqual(before.summary.detailed.textureUpdateCallbacks,after.summary.detailed.textureUpdateCallbacks);
      const recorded=comparison.conditions[condition];assert.ok(recorded);
      for(const [mode,path]of Object.entries(pair)){
        const evidence=recorded.evidence[mode];assert.equal(evidence.path,path+'/verification.json');await exact(out,evidence.path,evidence.sha256);
        assert.equal(evidence.screenshot,path+'/condition-before.png');await exact(out,evidence.screenshot,evidence.screenshotSha256);
        const report=mode==='before'?before:after,frames=report.three.frames.filter(frame=>frame.detailed&&!frame.warmup);assert.equal(frames.length,6);
        const rows=frames.map(frame=>({frame:frame.index,draws:frame.passes.reduce((sum,p)=>sum+p.totalWork.calls,0),triangles:frame.passes.reduce((sum,p)=>sum+p.totalWork.triangles,0),
          shadowDraws:frame.passes.reduce((sum,p)=>sum+p.shadowWork.calls,0),shadowTriangles:frame.passes.reduce((sum,p)=>sum+p.shadowWork.triangles,0),
          observedGLDraws:frame.passes.reduce((sum,p)=>sum+Object.values(p.gl).filter(v=>/^(drawArrays|drawElements|drawRangeElements)/.test(v.method)).reduce((count,v)=>count+v.count,0),0)}));
        assert.deepEqual(rows,recorded[mode==='before'?'workBefore':'workAfter']);
        const expected=condition==='visible'?[49,180074,21,87616]:mode==='before'?[96,360144,42,175232]:[75,272528,21,87616];
        for(const row of rows){assert.deepEqual([row.draws,row.triangles,row.shadowDraws,row.shadowTriangles],expected);assert.equal(row.draws,row.observedGLDraws);}
        if(condition==='cloaked')for(const frame of frames){const b=frame.passes[0],a=frame.passes[1];assert.equal(b.name,'refraction');assert.equal(a.name,'main');
          assert.equal(b.shadowBefore.state.autoUpdate,true);assert.equal(b.shadowWork.calls,21);assert.equal(a.shadowBefore.state.autoUpdate,mode==='before');assert.equal(a.shadowWork.calls,mode==='before'?21:0);
          assert.deepEqual(b.shadowAfter.state.lights.map(light=>light.matrix),a.shadowAfter.state.lights.map(light=>light.matrix));}
      }
      reduction[condition]=recorded.exactWorkReductionPerImage;
      assert.equal(reduction[condition].draws,condition==='cloaked'?21:0);assert.equal(reduction[condition].triangles,condition==='cloaked'?87616:0);
    }
    return{passed:true,reduction,hardwareFPSImprovement:false,isolatedGPUAttribution:false};
  });

  {
    const path='three-cost-baseline-v273-visible/verification.json',file=resolve(out,path),record={name:'initialProfileAttempt',path:local(file),declaredGate:false};
    try{const report=await json(file);await validateProfile(report,file,'before','visible',{historicalAttempt:true});
      Object.assign(record,{integrity:'PASS',recordedStatus:report.status,sha256:await hash(file),completedRenders:24,disposition:'HISTORICAL_INCOMPLETE_PRESERVED',
        reason:'Initial QA probe read an absent local hunterFrame property. The archived recorder and raw failed report are preserved. Corrected visible-r2 is a separate declared gate.'});
    }catch(error){record.integrity='FAIL';record.reason=String(error);problems.push('historical initial attempt: '+String(error));}historical.push(record);
  }
  for(const [name,path,expected,runner]of [
    ['receiver13','isles-receiver13-after-01/verification.json',13,'scripts/qa-isles-vocal-v272.mjs'],
    ['multiclient21','isles-multiclient21-after-01/verification.json',21,'scripts/qa-isles-multiclient-v272.mjs']])await gate(name,path,'full scene acceptance gate',async(report,file)=>{
      await sourceManifest(report);await captures(file,report);assert.ok(typeof report.finishedAt==='string');assert.ok(['PASS','FAIL'].includes(report.status));
      assert.ok(report.sourceSha256[runner],'Executed gate runner is not fingerprinted');let interrupted=null;
      if(name==='multiclient21'&&report.status==='FAIL'&&report.checks.length===3&&report.checks.every(row=>row.status==='PASS')){
        const match=/qa-isles-multiclient-v272\.mjs:(\d+):\d+/.exec(report.failure??''),lines=(await read(safeEvidencePath(root,runner))).toString().split('\n');
        assert.ok(match&&lines[Number(match[1])-1]?.includes("observedOptics().includes('second-cloaked-flash')"),'Unrecognized interrupted dual-client stage');
        const stage=/check\('([^']+)'/.exec(lines.slice(Number(match[1])).join('\n'))?.[1];assert.ok(stage);
        interrupted={name:stage,status:'FAIL',recordedAsCheck:false,runner,line:Number(match[1]),basis:'Inference from the failure stack and the exact fingerprinted runner; the wait throws before the fourth check row can be appended.'};
      }
      const progress=executionProgress(report,expected,interrupted),resourceProof={status:'NOT_ESTABLISHED',recordedCleanups:report.cleanups?.length??null,
        qualification:'Absence of errors or cleanup rows does not establish that the scene-exit/resource-ownership stage was reached.'};
      if(report.status==='PASS'){
        clean(report);assert.equal(progress.passed,expected);assert.equal(progress.failedOrInterrupted,0);assert.equal(progress.notReached,0);
        const exit=report.checks.find(row=>/scene exits? releases?|scene exit releases/i.test(row.name));assert.ok(exit&&exit.status==='PASS','Successful gate must reach its exit-resource assertion');
        if(name==='multiclient21'){assert.ok(report.cleanups.length>=2);for(const cleanup of report.cleanups){resources(cleanup.resources);assert.equal(cleanup.audio.closed,true);assert.equal(cleanup.audio.channels,0);assert.equal(cleanup.audio.slots,0);assert.equal(cleanup.campaignUnchanged,true);}}
        resourceProof.status=name==='multiclient21'?'VERIFIED_RECORDED_CLEANUPS':'ASSERTED_BY_RECORDED_EXIT_CHECK';
      }else assert.ok(typeof report.failure==='string'&&report.failure.length,'FAIL gate lacks a recorded failure');
      return{passed:report.status==='PASS',progress,resourceCleanup:resourceProof,failure:report.failure??null,
        captures:report.captures.length,recordedRowsPreserved:true};
    });

  const analyses=[];
  for(const [gateName,path]of [['receiver13','isles-receiver13-after-01/timing-analysis.json'],['multiclient21','isles-multiclient21-after-01/flash-timing-analysis.json']]){
    try{
      const file=resolve(out,path),analysis=await json(file),gateRecord=gates.find(value=>value.name===gateName),report=reports.get(gateName);
      assert.ok(gateRecord&&report);await reference({path:analysis.sourceReport,sha256:analysis.sourceReportSha256},gateRecord.path);
      assert.equal(analysis.sourceSceneSha256,afterScene);assert.equal(analysis.status,report.status);
      assert.deepEqual(analysis.thresholdsUnchanged,{voiceStartAgeMs:250,poseFreshMs:750,maskFlashDurationMs:560});
      const matrix=analysis.gateMatrix;assert.equal(matrix.length,gateRecord.progress.expected);assert.ok(unique(matrix.map(row=>row.name)));
      assert.deepEqual(matrix.map(row=>row.index),Array.from({length:matrix.length},(_,index)=>index+1));
      for(let index=0;index<report.checks.length;index++){assert.equal(matrix[index].name,report.checks[index].name);assert.equal(matrix[index].status,report.checks[index].status);}
      if(gateRecord.progress.interrupted){const row=matrix[report.checks.length];assert.equal(row.name,gateRecord.progress.interruptedCheck.name);assert.equal(row.status,'INTERRUPTED_BEFORE_CHECK');}
      for(const row of matrix.slice(report.checks.length+gateRecord.progress.interrupted))assert.equal(row.status,'NOT_REACHED');
      assert.equal(analysis.pass,gateRecord.progress.passed);
      analyses.push({path:local(file),sha256:await hash(file),integrity:'PASS',sourceReport:analysis.sourceReport,sourceReportSha256:analysis.sourceReportSha256,
        status:analysis.status,declaredGate:false,gateMatrixMatchesOriginalReportAndExplicitInterruption:true,metrics:analysis.metrics,
        qualification:'Read-only timing analysis of the original failed run; it does not turn the gate or its unexecuted stages into PASS.'});
    }catch(error){problems.push('timing analysis '+path+': '+String(error));}
  }
  try{
    const file=resolve(out,'continuity-gates-review-01/summary.json'),review=await json(file);assert.equal(review.status,'BOTH_CONTINUITY_GATES_REMAIN_FAIL');assert.equal(review.attemptsEach,1);assert.equal(review.sourceStable,true);assert.equal(review.gates.length,2);
    for(let index=0;index<review.gates.length;index++){
      const original=reports.get(index===0?'receiver13':'multiclient21'),entry=review.gates[index],gateRecord=gates.find(value=>value.name===(index===0?'receiver13':'multiclient21'));
      await reference({path:entry.directory+'/verification.json',sha256:entry.reportSha256},gateRecord.path);
      assert.equal(entry.sceneSha256,afterScene);assert.equal(entry.status,original.status);assert.equal(entry.expectedChecks,gateRecord.progress.expected);
      assert.equal(entry.originalPass,gateRecord.progress.passed);assert.equal(entry.originalFail,gateRecord.progress.recordedFailed);assert.equal(entry.originalRows,original.checks.length);
      assert.equal(entry.sourcesComparedWithCapturedGraph,Object.keys(original.sourceSha256).length);assert.ok(empty(entry.changedSourcesAtReview)&&empty(entry.missingSourcesAtReview));assert.equal(entry.capturedImages,original.captures.length);
    }
    analyses.push({path:local(file),sha256:await hash(file),integrity:'PASS',declaredGate:false,status:review.status,attemptsEach:1});
  }catch(error){problems.push('continuity review: '+String(error));}

  const inventoryFiles=[];
  const walk=async(directory,prefix='')=>{for(const entry of (await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
    const name=prefix+entry.name;if(excludedFromInventory(name))continue;
    assert.ok(!entry.isSymbolicLink(),'Evidence inventory must not follow symlinks: '+name);
    if(entry.isDirectory())await walk(resolve(directory,entry.name),name+'/');else if(entry.isFile()){
      const file=resolve(directory,entry.name),bytes=await readFile(file),digest=sha(bytes);
      if(observedFiles.has(file))assert.equal(digest,observedFiles.get(file),'Evidence changed during inspection: '+name);
      inventoryFiles.push({path:name,bytes:bytes.length,sha256:digest});
    }
  }};
  let inventory,inventoryMigration=null;
  try{await walk(out);inventoryFiles.sort((a,b)=>a.path.localeCompare(b.path));
    inventory={schema:1,scope:evidenceRelative,exclusions:[aggregateName,inventoryName,'publication/ and root publication-prefixed files; independently verified after publication freeze'],
      files:inventoryFiles,contentSha256:sha(JSON.stringify(inventoryFiles))};
    const frozenPath=resolve(out,inventoryName);let frozenInventory=null;
    try{
      const frozenBytes=await readFile(frozenPath),frozen=JSON.parse(frozenBytes);frozenInventory=frozen;
      assert.equal(frozen.contentSha256,sha(JSON.stringify(frozen.files)),'Frozen inventory digest is inconsistent');
      if(addBaselineArchive&&!frozen.files.some(file=>file.path===baselineArchiveName)){
        const added=inventory.files.filter(file=>file.path===baselineArchiveName);
        assert.equal(added.length,1);assert.equal(added[0].sha256,beforeScene);
        assert.deepEqual(inventory.files.filter(file=>file.path!==baselineArchiveName),frozen.files,'Archive migration must preserve every previously sealed file');
        inventoryMigration={kind:'ADD_EXACT_BASELINE_ARCHIVE_ONLY',addedFile:added[0],previousFiles:frozen.files.length,
          previousContentSha256:frozen.contentSha256,previousInventorySha256:sha(frozenBytes)};
      }else{
        assert.deepEqual(frozen.files,inventory.files,'Frozen evidence inventory differs');assert.equal(frozen.contentSha256,inventory.contentSha256);
      }
    }
    catch(error){if(error.code!=='ENOENT')throw error;}
    try{const frozenAggregate=JSON.parse(await readFile(resolve(out,aggregateName)));
      assert.equal(frozenAggregate.inventory.contentSha256,frozenInventory?.contentSha256??inventory.contentSha256,'Frozen aggregate inventory identity differs');
      assert.equal(frozenAggregate.inventory.sha256,sha(await readFile(frozenPath)),'Frozen inventory file differs from aggregate');}
    catch(error){if(error.code!=='ENOENT')throw error;}
  }catch(error){problems.push('inventory: '+String(error));}
  for(const [file,expected]of observedFiles)try{assert.equal(sha(await readFile(file)),expected,'File changed during verification: '+local(file));}catch(error){problems.push(String(error));}
  const outcome=coverageOutcome(gates,problems);
  const sourceDrift=[...currentSources.values()].filter(row=>row.status!=='MATCH').sort((a,b)=>a.path.localeCompare(b.path));
  const result={schema:1,version:'V274',createdAt:new Date().toISOString(),...outcome,
    integrityScope:'Hashes, declared source snapshots, captured artifacts, paired comparisons, logs and recorded cleanup. Functional failures are not relabeled as evidence corruption.',
    sourceProvenance:{baseCommit,applicationPath:scene,beforeSha256:beforeScene,afterSha256:afterScene,baselineArchive,
      verification:historicalSourceCommit?'HISTORICAL_GIT_SNAPSHOTS':'CURRENT_CHECKOUT_STRICT',
      historicalSourceCommit,historicalTreeSha,verifiedHistoricalSourceFiles:verifiedHistoricalSources.size,
      beforeSourceWitness:baselineArchiveRelative,
      policy:historicalSourceCommit?'The explicit published Git tree witnesses the recorded source bytes; it is not claimed as the execution commit. Original execution identity and frozen reports are preserved. The exact archived baseline and its pinned hash are verified; the original Git object is corroborated locally when available. Installed dependencies and archived recorder bytes remain checked.':'Historical baseline is verified against exact archived bytes and its pinned hash, with local Git corroboration when available; measured after-sources must match the current checkout exactly. No historical Git object is fetched.'},
    currentSourceApplicability:{status:sourceDrift.length?'DRIFT':'MATCH',checkedFiles:currentSources.size,drift:sourceDrift,
      currentRuntimeQualified:false,scope:'Recorded source inputs reached by this verification; an early integrity failure may leave later inputs unchecked. Matching bytes alone do not qualify gameplay. Historical integrity never qualifies changed current sources.'},
    gates,historical,analyses,problems,inventory:inventory?{path:evidenceRelative+'/'+inventoryName,files:inventory.files.length,contentSha256:inventory.contentSha256}:null,inventoryMigration,
    publication:{status:'EXCLUDED_PENDING_SEPARATE_ROOT_VERIFICATION',scope:'No conclusion about remote publication is derived from these rendering or gameplay proofs.'},
    limitations:['A targeted pixel comparison and rendering profile do not satisfy the 13-check receiver or 21-check dual-client gates.',
      'No global gameplay acceptance, hardware FPS gain or artistic 1:1 claim follows from integrity PASS.',
      'Missing cleanup records on interrupted gates remain NOT_ESTABLISHED.'],
    verifier:{path:'scripts/verify-continuity-evidence-v274.mjs',sha256:sha(await readFile(fileURLToPath(import.meta.url)))},
    mode:checkOnly?'CHECK_ONLY_NO_FILES_WRITTEN':'WRITE_AGGREGATE_AND_INVENTORY'};
  if(!checkOnly&&outcome.integrity==='PASS'){
    const inventoryBytes=Buffer.from(JSON.stringify(inventory,null,2)+'\n');result.inventory.sha256=sha(inventoryBytes);
    await writeFile(resolve(out,inventoryName),inventoryBytes);await writeFile(resolve(out,aggregateName),JSON.stringify(result,null,2)+'\n');
  }
  return result;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2),historicalArgs=args.filter(arg=>arg.startsWith('--historical-source='));
  const unknown=args.filter(arg=>!['--check-only','--add-baseline-archive'].includes(arg)&&!arg.startsWith('--historical-source='));
  if(unknown.length){console.error('Unknown arguments: '+unknown.join(' '));process.exitCode=1;}
  else try{assert.ok(historicalArgs.length<=1,'Only one historical source may be selected');
    const report=await inspectEvidenceV274({checkOnly:args.includes('--check-only'),addBaselineArchive:args.includes('--add-baseline-archive'),historicalSourceCommit:historicalArgs.length?historicalArgs[0].slice('--historical-source='.length):null});
    console.log(JSON.stringify({status:report.status,integrity:report.integrity,coverage:report.coverage,passedGates:report.passedGates,declaredGates:report.declaredGates,
      exitCode:report.exitCode,mode:report.mode,gates:report.gates.map(gate=>({name:gate.name,status:gate.status,integrity:gate.integrity,progress:gate.progress,reason:gate.reason})),
      sourceProvenance:report.sourceProvenance,currentSourceApplicability:report.currentSourceApplicability,
      historical:report.historical,inventory:report.inventory,problems:report.problems},null,2));process.exitCode=report.exitCode;
  }catch(error){console.error(String(error?.stack??error));process.exitCode=1;}
}
