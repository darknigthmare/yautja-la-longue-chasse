/** Compare the four fixed completed V274 captures without reopening a browser. */
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const directory=new URL('../production/continuity-20261209-v274/',import.meta.url);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const changed=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].sort().filter(key=>a[key]!==b[key]);
const paths={visible:{before:'three-cost-baseline-v273-visible-r2',after:'three-cost-after-v274-visible'},
  cloaked:{before:'three-cost-baseline-v273-cloaked',after:'three-cost-after-v274-cloaked'}};
const work=frame=>({frame:frame.index,
  draws:frame.passes.reduce((sum,pass)=>sum+pass.totalWork.calls,0),
  triangles:frame.passes.reduce((sum,pass)=>sum+pass.totalWork.triangles,0),
  shadowDraws:frame.passes.reduce((sum,pass)=>sum+pass.shadowWork.calls,0),
  shadowTriangles:frame.passes.reduce((sum,pass)=>sum+pass.shadowWork.triangles,0),
  observedGLDraws:frame.passes.reduce((sum,pass)=>sum+Object.values(pass.gl)
    .filter(value=>/^(drawArrays|drawElements|drawRangeElements)/.test(value.method)).reduce((count,value)=>count+value.count,0),0)});
const document={schema:1,status:'WORK_REDUCTION_VERIFIED',conditions:{},
  scope:'One isolated application change, identical fixed observers and full-scene settings; synchronous CPU occupancy and submitted work only.',
  initialIncompleteAttempt:{path:'three-cost-baseline-v273-visible/verification.json',preserved:true,
    cause:'The initial QA condition probe read cloakAmount from local hunterFrame, where it is absent. A unique additive probe now reads the actual cloak uniform. The original reports and diagnostic sources are preserved.'},
  claims:{workReduction:true,isolatedGPUAttribution:false,hardwareFPSImprovement:false,artisticFidelityOneToOne:false},
  limitations:[
    'Only six predetermined detailed images per condition; controls also have six images each after two warmup renders.',
    'texSubImage2D occupancy can include waiting for prior GPU work. It does not isolate canvas transfer cost.',
    'The visible condition has unchanged submitted work yet different observed time; this demonstrates why these timings must not become a causal FPS claim.',
    'Screenshot review establishes the condition. Exact pixel equivalence belongs to the separate V274 pixel comparison, not this profiler.'
  ]};
for(const [condition,pair]of Object.entries(paths)){
  const captures={};
  for(const [phase,path]of Object.entries(pair)){
    const bytes=await readFile(new URL(path+'/verification.json',directory)),report=JSON.parse(bytes);
    assert.equal(report.status,'DIAGNOSTIC_COMPLETE');assert.equal(report.profile.finished,true);
    assert.equal(report.three.completedFrames,24);assert.equal(report.profile.completedFrames,24);
    for(const key of ['errors','crashes','changedDuringRun'])assert.equal(report[key].length,0);
    assert.equal(report.three.errors.length,0);assert.equal(report.profile.errors.length,0);
    for(const window of report.profile.windows){assert.equal(window.warmup.length,2);assert.equal(window.frames.length,6);}
    for(const frame of report.three.frames){assert.equal(frame.local.cloaked,condition==='cloaked');assert.equal(frame.local.cloakAmount,condition==='cloaked'?1:0);}
    const detailed=report.three.frames.filter(frame=>frame.detailed&&!frame.warmup);assert.equal(detailed.length,6);
    const perFrameWork=detailed.map(work);
    const expected=condition==='visible'?{draws:49,triangles:180074,shadowDraws:21,shadowTriangles:87616}:
      phase==='before'?{draws:96,triangles:360144,shadowDraws:42,shadowTriangles:175232}:{draws:75,triangles:272528,shadowDraws:21,shadowTriangles:87616};
    for(const frame of perFrameWork){for(const [key,value]of Object.entries(expected))assert.equal(frame[key],value);
      assert.equal(frame.observedGLDraws,frame.draws,'Every Three draw has a corresponding actual GL entry point');}
    if(condition==='cloaked')for(const frame of detailed){
      const first=frame.passes.find(pass=>pass.name==='refraction'),last=frame.passes.find(pass=>pass.name==='main');
      assert.equal(first.shadowBefore.state.autoUpdate,true);assert.equal(first.shadowWork.calls,21);
      assert.equal(last.shadowBefore.state.autoUpdate,phase==='before');assert.equal(last.shadowWork.calls,phase==='before'?21:0);
      assert.deepEqual(first.shadowAfter.state.lights.map(light=>light.matrix),last.shadowAfter.state.lights.map(light=>light.matrix));
    }
    const cleanup=report.cleanup;
    assert.equal(cleanup.observer.resources.closed,true);assert.equal(cleanup.observer.resources.resources,0);assert.equal(cleanup.observer.resources.scopes,0);
    assert.equal(cleanup.observer.audio.closed,true);assert.equal(cleanup.observer.audio.slots,0);assert.equal(cleanup.observer.audio.channels,0);
    assert.equal(cleanup.observer.campaignUnchanged,true);
    for(const key of ['peerDisposed','browserClosed','serverClosed'])assert.equal(cleanup[key],true);
    captures[phase]={report,evidence:{path:path+'/verification.json',sha256:digest(bytes),screenshot:path+'/condition-before.png',
      screenshotSha256:digest(await readFile(new URL(path+'/condition-before.png',directory)))},perFrameWork};
  }
  const b=captures.before.report,a=captures.after.report;
  assert.deepEqual(changed(b.sourceSha256,a.sourceSha256),['app/game/isles/islesSceneV1.ts']);
  assert.equal(Object.keys(b.sourceSha256).length,Object.keys(a.sourceSha256).length);
  assert.deepEqual(a.configuration,b.configuration);assert.deepEqual(a.graphics,b.graphics);assert.equal(a.browser,b.browser);
  assert.equal(a.runtimeInitSha256,b.runtimeInitSha256);assert.equal(a.deepRuntimeInitSha256,b.deepRuntimeInitSha256);
  assert.deepEqual(a.summary.detailed.textureRequests,b.summary.detailed.textureRequests);
  assert.deepEqual(a.summary.detailed.textureUpdateCallbacks,b.summary.detailed.textureUpdateCallbacks);
  const before=captures.before.perFrameWork[0],after=captures.after.perFrameWork[0];
  document.conditions[condition]={
    sourceIdentity:{baseCommit:b.sourceCommit,afterBaseCommit:a.sourceCommit,
      applicationPath:'app/game/isles/islesSceneV1.ts',beforeSha256:b.sourceSha256['app/game/isles/islesSceneV1.ts'],afterSha256:a.sourceSha256['app/game/isles/islesSceneV1.ts'],
      unchangedPinnedSources:Object.keys(a.sourceSha256).length-1,sameConfiguration:true,sameGraphics:true,sameBrowser:true,sameRecorderRuntimes:true},
    evidence:Object.fromEntries(Object.entries(captures).map(([phase,value])=>[phase,value.evidence])),
    workBefore:captures.before.perFrameWork,workAfter:captures.after.perFrameWork,
    exactWorkReductionPerImage:{draws:before.draws-after.draws,triangles:before.triangles-after.triangles,
      drawPercent:(before.draws-after.draws)/before.draws*100,trianglePercent:(before.triangles-after.triangles)/before.triangles*100},
    measurements:Object.fromEntries(Object.entries(captures).map(([phase,{report:r}])=>[phase,{
      productionRenderMs:Object.fromEntries(['control-before','detailed','control-after'].map(window=>[window,r.summary[window].productionRenderMs])),
      threePassMs:Object.fromEntries(['refraction','main'].map(pass=>[pass,r.summary.detailed.stagesMs['three.'+pass]])),
      stagesAndGL:r.threeSummary,textureRequests:r.summary.detailed.textureRequests,textureCallbacks:r.summary.detailed.textureUpdateCallbacks,
      cloakAmounts:[...new Set(r.three.frames.map(frame=>frame.local.cloakAmount))],energyBefore:r.before.actor.cloakEnergy,energyAfter:r.after.actor.cloakEnergy,
      screenshotReview:'Opened and inspected: local visible in visible condition; local cloak with active HUD and visible remote in cloaked condition.'}]))};
}
await writeFile(new URL('three-cost-comparison-v274.json',directory),JSON.stringify(document,null,2)+'\n');
console.log(JSON.stringify({status:document.status,conditions:Object.fromEntries(Object.entries(document.conditions).map(([condition,value])=>[condition,{
  unchangedPinnedSources:value.sourceIdentity.unchangedPinnedSources,reduction:value.exactWorkReductionPerImage,
  before:value.workBefore[0],after:value.workAfter[0]}])),output:new URL('three-cost-comparison-v274.json',directory).pathname}));
