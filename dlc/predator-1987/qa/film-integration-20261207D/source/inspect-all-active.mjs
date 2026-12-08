import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

const out=path.resolve(process.env.PREDATOR_AUDIT_OUT||path.dirname(fileURLToPath(import.meta.url)));
const repo=path.resolve(process.env.PREDATOR_REPO_ROOT||process.cwd());
const dlc=path.resolve(process.env.PREDATOR_NATIVE_ROOT||path.join(repo,'dlc/predator-1987/v0.4.0'));
const localSnapshot=path.join(out,'source-snapshot');
const root=path.resolve(process.env.PREDATOR_SOURCE_ROOT||(fs.existsSync(path.join(localSnapshot,'src/art-runtime.mjs'))?localSnapshot:path.join(repo,'dlc/predator-1987/v0.4.0')));
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const unique=a=>[...new Set(a)].sort();
const clone=a=>JSON.parse(JSON.stringify(a));
const manifest=json(path.join(root,'src/art-manifest.json'));
const sourceMetadata=json(path.join(out,'source-snapshot.json'));
for(const expected of sourceMetadata.files){
 const relative=expected.path.split('dlc/predator-1987/v0.4.0/')[1];
 if(!relative||hash(fs.readFileSync(path.join(root,relative)))!==expected.sha256)throw new Error('Source does not match audit descriptor: '+expected.path);
}
const data=json(path.join(root,'src/game-data.json'));
const baseline=json(path.join(root,'docs/SCENE_COVERAGE_CONTINUATION_20261207B.json'));
const coverageC=json(path.join(root,'docs/SCENE_COVERAGE_CONTINUATION_20261207C.json'));
const Art=await import(pathToFileURL(path.join(root,'src/art-runtime.mjs')));
const Film=await import(pathToFileURL(path.join(root,'src/film-completion.mjs')));
const Progress=await import(pathToFileURL(path.join(root,'src/progress.mjs')));
const allById=new Map(manifest.assets.map(a=>[a.id,a]));
const active=manifest.assets.filter(a=>a.enabled!==false&&a.runtimeUsage!=='gallery-only');
const omitted=new Set();
const bank={get(id){const a=allById.get(id);return a&&a.enabled!==false&&a.runtimeUsage!=='gallery-only'&&!omitted.has(id)?{asset:a,image:{naturalWidth:a.width,naturalHeight:a.height}}:null;},ready:Promise.resolve(),summary(){return {total:manifest.assets.length};}};
const gradient={addColorStop(){}};
const ctx=new Proxy({globalAlpha:1,createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,createPattern:()=>({}),measureText:s=>({width:String(s).length*6})},{get(o,k){return k in o?o[k]:(()=>{});},set(o,k,v){o[k]=v;return true;}});
const nodes=new Map();
function node(id){if(!nodes.has(id))nodes.set(id,{id,width:1280,height:720,clientWidth:1280,dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},getContext:()=>ctx,querySelectorAll:()=>[],append(){},replaceChildren(){},setAttribute(){}});return nodes.get(id);}
const window={__GAME_DATA__:data,__PREDATOR_ART_API__:{...Art,createSpriteBank:()=>bank},__PREDATOR_PROGRESS_API__:Progress,__PREDATOR_FILM_COMPLETION_API__:Film,__PREDATOR_ART_MANIFEST__:manifest,addEventListener(){}};
const env={window,document:{body:node('body'),getElementById:node,createElement:n=>node('new-'+n),querySelectorAll:()=>[]},localStorage:{getItem:()=>null,setItem(){}},location:{search:''},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},URLSearchParams,console};
let engine=fs.readFileSync(path.join(root,'src/browser-engine.js'),'utf8');
const injection=`
 const auditTrace=[];let auditChannel='other';
 const auditOriginalSprite=sprite;
 sprite=function(...args){const n=drawnSprites.length;const ok=auditOriginalSprite(...args);if(drawnSprites.length>n)auditTrace.push({...drawnSprites.at(-1),channel:auditChannel});return ok;};
 const auditWrap=(fn,channel)=>function(...args){const previous=auditChannel;auditChannel=channel;try{return fn(...args);}finally{auditChannel=previous;}};
 drawSceneProps=auditWrap(drawSceneProps,'scene-prop');drawSceneDetails=auditWrap(drawSceneDetails,'detail');drawActors=auditWrap(drawActors,'actor');drawEffects=auditWrap(drawEffects,'effect');
 window.__AUDIT__={get S(){return S;},startCampaign,startArrival,startSceneReview,draw,currentArtPlan,scenePropGeometry,sceneLinkPoint,onAction,update,updateEnemies,damageActor,emitBarrageShot,updateBarrage,clearCinematic,beginCinematicFor,trace:auditTrace};
`;
if(!engine.endsWith('})();\n'))throw new Error('Unexpected engine wrapper');
engine=engine.slice(0,-6)+injection+'})();\n';
vm.runInNewContext(engine,env,{filename:'browser-engine.pinned.in-memory.js'});
const api=window.__AUDIT__;
const chapterById=new Map([data.prologue,...data.campaigns].flatMap(c=>c.chapters.map((chapter,index)=>[chapter.id,{campaign:c,chapter,index}])));
function initialize(chapterId,stepIndex,state={}){
 const row=chapterById.get(chapterId);
 if(!row)throw new Error('Unknown chapter '+chapterId);
 if(row.campaign===data.prologue)api.startArrival(row.index,false);else api.startCampaign(row.campaign.id,row.index);
 const S=api.S;S.stepIndex=stepIndex;
 for(const prior of row.chapter.steps.slice(0,stepIndex)){
  if(prior.type==='eliminate'){S.kills=prior.count;S.enemies.forEach(e=>e.alive=false);}
  if(['plasmaTarget','meleeTarget'].includes(prior.type)){
   const target=S.targets.find(t=>t.id===prior.target);
   if(target){if(prior.nonLethal)target.wounded=true;else if(!(chapterId==='P12'&&prior.target==='dutch'))target.alive=false;}
  }
 }
 Object.assign(S,clone(state));
 return S;
}
const samples=[],routes=new Map(),proceduralRoutes=new Map(),errors=[];
function inspect(chapterId,stepIndex,key,state={},scope='playable',positions=null){
 let S=initialize(chapterId,stepIndex,state),plan=api.currentArtPlan();
 const location=S.location,step=S.chapter.steps[stepIndex];
 let xs=positions||[80,150,location.width-80,step?.x,...(S.chapter.steps.slice(0,stepIndex).map(s=>s.x)),...plan.props.filter(p=>!p.screenSpace).map(p=>p.x),...S.targets.map(t=>t.x),...S.enemies.map(t=>t.x)];
 if(!positions)for(let x=350;x<location.width;x+=350)xs.push(x);
 xs=unique(xs.filter(Number.isFinite).map(x=>Math.max(80,Math.min(location.width-80,x))));
 if(S.cinematic||chapterId==='H01'&&stepIndex>=2||chapterId==='H16'&&stepIndex>=2)xs=[state.x||150];
 if(chapterId==='P12'&&stepIndex>=5)xs=[2230];
 if(S.netCaptured)xs=[1510];
 const rows=[];
 for(const x of xs){
  S=initialize(chapterId,stepIndex,{...state,x});
  if(chapterId==='H03'&&state.vultureFlightElapsed===undefined)S.vultureFlightElapsed=x<1040?null:3;
  S.camera=Math.max(0,Math.min(location.width-1280,x-450));
  if(S.cinematic)S.camera=0;
  api.updateEnemies(0);
  if(state.inspectionEvent==='player-barrage-shot')api.emitBarrageShot('dutch',S.x,S.lane,1,S.facing);
  if(state.inspectionEvent==='npc-barrage-tick')api.updateBarrage(.4,.5);
  if(state.inspectionEvent==='grenade-airborne'){
   const enemy=S.enemies.find(e=>e.alive&&Math.abs(e.x-S.x)<360)||S.enemies.find(e=>e.alive);
   if(enemy)api.damageActor(enemy,2,'grenade');
  }
  api.trace.length=0;
  try{api.draw();}catch(e){errors.push({key,chapterId,stepIndex,x,error:String(e)});continue;}
  const snap=window.Predator1987ReadOnly.snapshot();
  const commands=clone(api.trace);
  for(const effect of snap.drawnProcedurals||[]){
   const routeKey=[scope,chapterId,stepIndex,key,effect.id].join('|');
   if(!proceduralRoutes.has(routeKey))proceduralRoutes.set(routeKey,{scope,sampleKey:key,chapterId,stepIndex,cinematic:S.cinematic?.id||null,id:effect.id,examples:[]});
   const row=proceduralRoutes.get(routeKey);if(row.examples.length<2)row.examples.push({playerX:x,camera:S.camera,effect:clone(effect)});
  }
  const drawn=new Set(snap.drawnAssets);
  for(const id of drawn){
   const instances=commands.filter(d=>d.id===id);
   const channels=instances.length?unique(instances.map(d=>d.channel)):['background-or-canopy-texture'];
   const routeKey=[scope,chapterId,stepIndex,key,id,channels.join(',')].join('|');
   if(!routes.has(routeKey))routes.set(routeKey,{scope,sampleKey:key,chapterId,stepIndex,cinematic:S.cinematic?.id||null,assetId:id,channels,positions:[],examples:[]});
   const route=routes.get(routeKey);route.positions.push(x);
   if(route.examples.length<2)route.examples.push({playerX:x,camera:S.camera,draws:instances});
  }
  rows.push({playerX:x,drawnAssetIds:[...drawn].sort(),drawnLinks:clone(snap.drawnLinks)});
 }
 const summary={scope,key,chapterId,stepIndex,state:clone(state),positions:xs,drawnAssetIds:unique(rows.flatMap(r=>r.drawnAssetIds)),drawnLinkIds:unique(rows.flatMap(r=>r.drawnLinks.map(l=>l.id)))};
 samples.push(summary);return summary;
}
for(const sample of baseline.chapterStepRouting){
 const state=clone(sample.stateParameters||{});delete state.stepIndex;
 inspect(sample.chapterId,sample.stepIndex,sample.sourceStateKey,state);
}
for(const sample of baseline.cinematicRouting){
 const definition=data.cinematics.find(c=>c.id===sample.cinematicId);
 inspect(sample.chapterId,sample.stepIndex,sample.sourceStateKey,{cinematic:{...definition,elapsed:sample.elapsed}},'cinematic');
}
if(allById.has('medical-kit-empty')){
 const definition=data.cinematics.find(c=>c.id==='hunter-treatment');
 inspect('P05',1,'hunter-treatment:P05:1@preparation-after-kit',{cinematic:{...definition,elapsed:1}},'cinematic');
}
if(allById.has('medical-kit-panel-closed'))inspect('P05',1,'P05:1@after-medical-treatment',
 {medicalTreated:true},'playable',[2700]);
for(let step=0;step<2;step++)for(const elapsed of [0,.8,2.3])inspect('H03',step,`H03:${step}@vulture-${elapsed}`,{x:1040,vultureFlightElapsed:elapsed},'playable',[1040]);
inspect('H05',0,'H05:0@actual-grenade-airborne',{inspectionEvent:'grenade-airborne'},'playable',[500,900]);
// Every native distance-cycle cell needs its own phase; the historical chapter
// sampler uses distance zero and cannot by itself prove all walk/swim frames.
for(const sequence of manifest.sequences||[]){
 if(sequence.clock==='action')continue;
 const chapterId=sequence.motion==='swim'?'H13':'H02',stepIndex=0;
 for(let index=0;index<sequence.frames.length;index++)inspect(chapterId,stepIndex,
  `${chapterId}:${stepIndex}@distance-${sequence.id}-${index}`,
  {moving:true,motionDistance:(index+.25)*sequence.stridePixels/sequence.frames.length},'playable',[400]);
}
// Cover the reachable upper plane separately without asserting progression completion.
for(const [id,row] of chapterById)if(row.chapter.allowCanopy)inspect(id,0,id+':0@canopy',{lane:2},'playable');
// Panoramas are deliberately segregated and never promoted to playable evidence.
for(const location of data.locations){
 api.startSceneReview(location.id);const S=api.S;S.x=650;S.camera=200;
 const plan=api.currentArtPlan(),ids=new Set();
 for(const x of unique([80,650,location.width-80,...plan.props.map(p=>p.x)].filter(Number.isFinite))){
  S.x=Math.max(80,Math.min(location.width-80,x));S.camera=Math.max(0,Math.min(location.width-1280,S.x-450));api.trace.length=0;api.draw();
  for(const assetId of window.Predator1987ReadOnly.snapshot().drawnAssets){ids.add(assetId);const rk=`review|${location.id}|${assetId}`;if(!routes.has(rk))routes.set(rk,{scope:'review',sampleKey:'REVIEW-'+location.id,chapterId:'REVIEW-'+location.id,stepIndex:0,cinematic:null,assetId,channels:unique(api.trace.filter(d=>d.id===assetId).map(d=>d.channel)),positions:[x],examples:[]});}
 }
 samples.push({scope:'review',key:'REVIEW-'+location.id,chapterId:'REVIEW-'+location.id,stepIndex:0,drawnAssetIds:unique([...ids])});
}
// Declared fallbacks are separate evidence and do not count as normal use.
const fallbackSamples=[['H13',0,['dutch-river-swim-sheet']],['H05',0,['guerrilla-pickup-on-blocks']]];
if(allById.has('command-desk-empty'))fallbackSamples.push(['H01',0,['command-desk-empty','briefing-modular-background']]);
if(allById.has('medical-kit-empty'))fallbackSamples.push(['P05',1,['medical-kit-empty'],{medicalTreated:true}]);
for(const [id,step,missing,state={}] of fallbackSamples){missing.forEach(x=>omitted.add(x));inspect(id,step,id+':'+step+'@missing-'+missing.join(','),state,'fallback');omitted.clear();}

const routeRows=[...routes.values()];
const perAsset=manifest.assets.map(asset=>{
 const rs=routeRows.filter(r=>r.assetId===asset.id),normal=rs.filter(r=>['playable','cinematic'].includes(r.scope));
 const channels=unique(normal.flatMap(r=>r.channels));
 const bytes=fs.readFileSync(path.join(dlc,asset.path)),actualHash=hash(bytes);
 return {id:asset.id,label:asset.label,kind:asset.kind,enabled:asset.enabled!==false&&asset.runtimeUsage!=='gallery-only',runtimeUsage:asset.runtimeUsage,path:asset.path,sha256:actualHash,hashMatches:actualHash===asset.sha256,width:asset.width,height:asset.height,bounds:asset.bounds,provenance:asset.provenance,normalSourceRouteCount:normal.length,normalChapterIds:unique(normal.map(r=>r.chapterId)),normalStepKeys:unique(normal.map(r=>r.chapterId+':'+r.stepIndex)),normalChannels:channels,cinematicIds:unique(normal.map(r=>r.cinematic).filter(Boolean)),reviewLocationIds:unique(rs.filter(r=>r.scope==='review').map(r=>r.chapterId)),fallbackSampleKeys:unique(rs.filter(r=>r.scope==='fallback').map(r=>r.sampleKey)),detailOnly:normal.length>0&&channels.every(c=>c==='detail'),routeKeys:rs.map(r=>[r.scope,r.sampleKey].join('|')),browserVerifiedByThisTool:false};
});
const shaGroups=Object.values(perAsset.reduce((o,a)=>(o[a.sha256]??=[]).push(a.id)&&o,{})).filter(a=>a.length>1);
const sequenceEvidence=(manifest.sequences||[]).map(sequence=>{
 const frames=unique(routeRows.filter(r=>['playable','cinematic'].includes(r.scope)).flatMap(r=>r.examples.flatMap(e=>e.draws.filter(d=>d.sequence===sequence.id).map(d=>d.frameIndex))));
 return {id:sequence.id,asset:sequence.asset,declaredFrames:sequence.frames.length,renderedFrameIndices:frames,allFramesSourceExecuted:frames.length===sequence.frames.length};
});
const summary={baseCommit:sourceMetadata.baseCommit,snapshotKind:sourceMetadata.snapshotKind||'git-commit',snapshotSha256:sourceMetadata.snapshotSha256||null,version:manifest.version,manifestCount:manifest.assets.length,activeCount:active.length,sourceSampleCount:samples.length,normalSourceSampleCount:samples.filter(s=>['playable','cinematic'].includes(s.scope)).length,normalSelectedActiveCount:perAsset.filter(a=>a.enabled&&a.normalSourceRouteCount).length,activeWithoutNormalRoute:perAsset.filter(a=>a.enabled&&!a.normalSourceRouteCount).map(a=>a.id),activeDetailOnly:perAsset.filter(a=>a.enabled&&a.detailOnly).map(a=>a.id),reviewOnlyActive:perAsset.filter(a=>a.enabled&&!a.normalSourceRouteCount&&a.reviewLocationIds.length).map(a=>a.id),fallbackOnlyActive:perAsset.filter(a=>a.enabled&&!a.normalSourceRouteCount&&a.fallbackSampleKeys.length).map(a=>a.id),hashMismatchIds:perAsset.filter(a=>!a.hashMatches).map(a=>a.id),identicalNativeHashGroups:shaGroups,sequenceEvidence,proceduralIds:unique([...proceduralRoutes.values()].map(r=>r.id)),errors,method:'Pinned production engine executed in a VM with a non-pixel Canvas adapter and ready asset metadata. Actual sprite selection, bounds, attachment and viewport culling are executed. This is source execution, not browser pixel validation, and sampled states are not a full playthrough.'};
const outputName=sourceMetadata.snapshotKind==='working-tree-pinned'?'current-source-audit.json':'active-183-source-audit.json';
fs.writeFileSync(path.join(out,outputName),JSON.stringify({summary,assets:perAsset,samples,routes:routeRows,proceduralRoutes:[...proceduralRoutes.values()]},null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
