"""Inspect candidate.8; write only the 2026-12-07B coverage pair.

Adapted from build-continuation-coverage-20261207.py; never execute that
historical builder, which would rewrite the comparison reports.
Execute after the asset manifest, native frame measurements and source are final.
This is source/asset inspection, not browser or human artistic validation.
"""
from __future__ import annotations

import copy
import hashlib
import json
import os
import subprocess
from collections import Counter
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image

DLC = Path(__file__).resolve().parents[1] / 'v0.4.0'
DOCS = DLC / 'docs'
NODE = os.environ.get('PREDATOR_NODE_BINARY', 'node')
BASELINE = 'SCENE_COVERAGE_CONTINUATION_20261207.json'
HISTORY = ['FILM_SCENE_AUDIT_20261205.md', 'FILM_SCENE_AUDIT_20261205.json',
           'SCENE_COVERAGE_20261205.md', 'SCENE_COVERAGE_20261205.json',
           'SCENE_COVERAGE_CONTINUATION_20261205.md', 'SCENE_COVERAGE_CONTINUATION_20261205.json',
           'SCENE_COVERAGE_CONTINUATION_20261206.md', 'SCENE_COVERAGE_CONTINUATION_20261206.json',
           'DELIVERY_CONTINUATION_20261206.md', 'SCENE_COVERAGE_CONTINUATION_20261206B.md', BASELINE,
           'DELIVERY_CONTINUATION_20261206B.md', 'SCENE_COVERAGE_CONTINUATION_20261206B.json',
           'SCENE_COVERAGE_CONTINUATION_20261207.md']
SOURCES = ['src/art-runtime.mjs', 'src/art-manifest.json', 'src/art-sequences.json', 'src/game-data.json',
           'src/browser-engine.js', 'scripts/build.mjs']
EXPECTED_NEW_IDS = {'dutch-duel-strike-sheet', 'jungle-hunter-duel-strike-sheet',
                    'jungle-hunter-fallen', 'forest-hit-splinters'}

NODE_INSPECTOR = r"""
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';
const root=process.argv[1];
const Art=await import(pathToFileURL(root+'/src/art-runtime.mjs'));
const data=JSON.parse(fs.readFileSync(root+'/src/game-data.json','utf8'));
const manifest=JSON.parse(fs.readFileSync(root+'/src/art-manifest.json','utf8'));
const engine=fs.readFileSync(root+'/src/browser-engine.js','utf8');
const normalized=Art.normalizeArtManifest(manifest),byId=new Map(normalized.map(a=>[a.id,a]));
const capMatch=engine.match(/comps\.slice\(0,\s*(\d+)\)/),cap=capMatch?Number(capMatch[1]):null;
function source(start,end){
 const a=engine.indexOf(start),b=engine.indexOf(end,a+start.length);
 if(a<0||b<0)throw new Error('Renderer source boundaries changed: '+start+' -> '+end);
 return engine.slice(a,b);
}
const cabinSource=source('function isExtractionCabin()','function canUseMedicalKit()');
const actorSource=source('function carriedGroupPlacement()','function drawHuman(');
const characterSource=source('function drawCharacterSprite(','\nconst canvas=');
const cinematicSource=source('function drawCinematic(w,h){','function drawMenuBackdrop(');
const effectsSource=source('function drawFinalArrow(','function drawThermalOverlay(');
const barrageSource=source('function emitBarrageShot(','function beginPlayerAction(');
const projectionSource=source('function actorProjection(','function carriedGroupPlacement()');
const canopySource=source('function canopySurfaceY(','function drawCanopySupport(');
function bank(missing=[]){
 const omitted=new Set(missing);
 return {get(id){const a=byId.get(id);return a&&a.enabled!==false&&a.runtimeUsage!=='gallery-only'&&!omitted.has(id)&&fs.existsSync(root+'/'+a.path)?{asset:a,image:{naturalWidth:a.width,naturalHeight:a.height}}:null;}};
}
function context2d(calls=[]){
 const gradient={addColorStop(){}};
 return new Proxy({}, {get(target,key){if(key==='createLinearGradient')return ()=>gradient;if(key in target)return target[key];return (...args)=>calls.push({operation:key,arguments:args});},set(target,key,value){target[key]=value;return true;}});
}
function actors(ch,campaignId,stepIndex,state={},missing=[]){
 const records=[],failed=[],previous=(ch.steps||[]).slice(0,stepIndex);
 const dead=new Set(previous.filter(s=>['plasmaTarget','meleeTarget'].includes(s.type)&&!s.nonLethal&&!(ch.id==='P12'&&s.target==='dutch')).map(s=>s.target));
 const targetIds=[...(ch.targets||[])];if(ch.boss&&!targetIds.includes(ch.boss))targetIds.push(ch.boss);
 if(campaignId==='predator'&&ch.id==='P12'&&!targetIds.includes('dutch'))targetIds.push('dutch');
 const targets=targetIds.map((id,i)=>({id,kind:id,x:900+i*520,lane:id==='mac'?1:0,alive:!dead.has(id)}));
 const enemies=Array.from({length:ch.enemies||0},(_,i)=>({id:'g'+i,x:620+i*150,lane:0,alive:!previous.some(s=>s.type==='eliminate'&&s.count>=ch.enemies)}));
 const S={review:false,chapter:ch,stepIndex,campaignId,targets,enemies,x:150,lane:0,facing:1,camera:0,thermal:false,cloak:false,cinematic:null,stepElapsed:0,moving:false,motionDistance:0,effects:[],playerAction:null,...state};
 const SPRITES=bank(missing),ctx=context2d();
 const context={S,Art,SPRITES,artManifest:manifest,ctx,canvas:{width:1280,height:720},chapter:()=>ch,worldX:x=>x-S.camera,
  sprite(id,x,y,height,options={}){
   if(!SPRITES.get(id)){failed.push(id);return false;}
   const groupKind={'poncho-carried-trio':'poncho-support-trio','dutch-supporting-poncho-duo':'poncho-support-duo'}[id];
   const kind=groupKind||context.currentKind||id;
   records.push({kind,role:context.inspectEffects?'event-effect':groupKind?'linked-group':kind===ch.playable?'player':kind==='rifle'?'enemy':ch.observers?.some(o=>o.id===kind)?'observer':targetIds.includes(kind)?'target':'companion-or-fixed-actor',
    assetIds:[id],position:{x,y,height},sequence:options.sequence||null,frameIndex:options.frameIndex??null,sourceRect:options.sourceRect||null,anchor:options.anchor||null,referenceHeight:options.referenceHeight||null,action:options.action||null,actionElapsed:options.actionElapsed??null,
    condition:'Actual actor/character renderer executed with ready source images; no viewport culling or browser pixel draw.'});return true;
  }
 };
 const drawAdapters=`var currentKind=null;function drawHuman(x,y,s,color,kind,facing=1,motion=null){currentKind=kind;drawCharacterSprite(kind,x,y,s,{flip:facing<0,motion});}function drawPredator(x,y,s,cloak,thermal,facing=1,motion=null){currentKind='jungle-hunter';drawCharacterSprite('jungle-hunter',x,y,s,{alpha:cloak?.28:1,flip:facing<0,motion});}`;
 runInNewContext(canopySource+'\n'+projectionSource+'\n'+cabinSource+'\n'+characterSource+'\n'+actorSource+'\n'+drawAdapters+'\ndrawActors();',context,{timeout:1000});
 const eventSourceExecuted=[];
 if(state.inspectionEvent==='player-barrage-shot'){
  runInNewContext(barrageSource+"\nemitBarrageShot('dutch',S.x,S.lane,1,S.facing);",context,{timeout:1000});
  eventSourceExecuted.push('emitBarrageShot');
 }
 if(state.inspectionEvent==='npc-barrage-tick'){
  runInNewContext(barrageSource+'\nupdateBarrage(.4,.5);',context,{timeout:1000});
  eventSourceExecuted.push('updateBarrage','emitBarrageShot');
 }
 context.inspectEffects=true;context.currentKind=null;
 runInNewContext(effectsSource+'\ndrawEffects();',context,{timeout:1000});
 return {records,eventSourceExecuted,effectState:S.effects,failedAttempts:[...new Set(failed)],omitted:cap===null?[]:(ch.companions||[]).slice(cap)};
}
const campaigns=[{id:'arrival',actorCampaignId:'human',chapters:data.prologue?.chapters||[]},...data.campaigns];
const chapters=campaigns.flatMap(c=>c.chapters.map(ch=>({id:ch.id,campaignId:c.id,title:ch.title,location:ch.location,steps:ch.steps})));
function propAllowed(plan,placement,seen=new Set()){
 if(!placement||seen.has(placement)||!Art.mayRenderSceneProp(byId.get(placement.asset),placement))return false;
 seen.add(placement);const attachment=placement.attachment;if(!attachment)return true;
 if(attachment.background&&attachment.asset===plan.background)return !!bank().get(plan.background);
 return propAllowed(plan,plan.props.find(parent=>parent.asset===attachment.asset),seen);
}
const inspectedProps=plan=>plan.props.map(p=>({...p,allowedByManifest:propAllowed(plan,p)}));
function inspect(ch,camp,i,id,state){
 const location=data.locations.find(l=>l.id===ch.location),plan=Art.sceneArtPlan(location,ch,{stepIndex:i,playerX:state.x??150,...state,hasAsset:id=>!!bank().get(id)});
 const a=actors(ch,camp.actorCampaignId||camp.id,i,state);
 return {sourceStateKey:ch.id+':'+i+(id==='default'?'':'@'+id),stateVariant:id,stateParameters:{stepIndex:i,...state},campaignId:camp.id,chapterId:ch.id,chapterTitle:ch.title,locationId:location.id,theme:location.theme,stepIndex:i,step:ch.steps[i],background:plan.background,props:inspectedProps(plan),links:plan.links||[],insertionShot:plan.insertionShot??null,insertionView:plan.insertionView??null,actors:a.records,eventSourceExecuted:a.eventSourceExecuted,effectState:a.effectState,failedActorSpriteAttempts:a.failedAttempts,omittedCompanions:a.omitted};
}
const steps=[];
for(const camp of campaigns)for(const ch of camp.chapters)for(let i=0;i<ch.steps.length;i++){
 const variants=[{id:'default',state:{}}];
 if((camp.actorCampaignId||camp.id)==='human')variants.push({id:'moving',state:{moving:true,motionDistance:0}});
 if(ch.id==='H01'&&i>=2)for(const stepElapsed of [0.3,1.8,3.3,4.8,6.3,7.8])variants.push({id:'insertion-'+stepElapsed,state:{stepElapsed}});
 if(ch.id==='P06'&&i===1)variants.push({id:'net-captured',state:{netCaptured:true}});
 if(ch.id==='H09'&&i===3)variants.push({id:'net-occupied-late',state:{stepElapsed:9}});
 if(ch.id==='P10')variants.push({id:'thermal-on',state:{thermal:true}});
 if(ch.id==='H08'&&i===1){
  variants.push({id:'barrage-shot',state:{inspectionEvent:'player-barrage-shot'}});
  variants.push({id:'barrage-shot-left',state:{inspectionEvent:'player-barrage-shot',facing:-1}});
  variants.push({id:'barrage-shot-canopy',state:{inspectionEvent:'player-barrage-shot',lane:2}});
 }
 if(ch.id==='P05'&&i===0)variants.push({id:'barrage-observer-shot',state:{inspectionEvent:'npc-barrage-tick',stepElapsed:.5}});
 if(ch.id==='H15'&&i===3){
  variants.push({id:'crawl-inside-shelter',state:{x:1550}});
  variants.push({id:'wet-outside-shelter',state:{x:2050}});
 }
 if(ch.id==='H15'&&i===4)variants.push({id:'final-running',state:{x:2200,moving:true,motionDistance:80}});
 if(ch.id==='H15'&&i===0){
  variants.push({id:'existing-arrow-flight',state:{x:1500,playerAction:{kind:'arrow',actor:'dutch',chapterId:ch.id,stepIndex:i,x:1500,y:485,facing:1,elapsed:.3,duration:.75,impactAt:.5,targetX:1900,targetY:485}}});
  variants.push({id:'arrow-impact',state:{effects:[{x:1900,y:485,type:'arrowHit',t:.3}]}});
 }
 if(ch.id==='P12'&&i===1)variants.push({id:'event-plasma-hit',state:{effects:[{x:900,y:485,type:'plasmaHit',t:.25}]}});
 // Action-clock samples must enter drawActors through playerAction, not distance.
 for(const sequence of manifest.sequences||[]){
  if(sequence.clock!=='action'||!sequence.chapterIds?.includes(ch.id)||!sequence.stepIndices?.includes(i))continue;
  const duration=sequence.durationSeconds,actor=ch.playable;
  sequence.frames.forEach((frame,index)=>{
   const start=sequence.frameStarts[index],end=sequence.frameStarts[index+1]??1,elapsed=(start+end)/2*duration;
   variants.push({id:'action-'+sequence.id+'-'+index,state:{x:1780,playerAction:{kind:sequence.motion,actor,chapterId:ch.id,stepIndex:i,facing:1,elapsed,duration}}});
  });
 }
 for(const variant of variants)steps.push(inspect(ch,camp,i,variant.id,variant.state));
}
function cinematicDrawing(definition,elapsed){
 const calls=[],context={ctx:context2d(calls),canvas:{clientWidth:1280},S:{cinematic:{...definition,elapsed}},drawSceneProps(){}};
 runInNewContext(cinematicSource+'\ndrawCinematic(1280,720);',context,{timeout:1000});return calls;
}
const cinematics=[];
for(const definition of data.cinematics||[])for(const chapterId of definition.trigger.chapters){
 const camp=campaigns.find(c=>c.chapters.some(ch=>ch.id===chapterId)),ch=camp?.chapters.find(ch=>ch.id===chapterId);
 if(!ch)throw new Error('Unknown cinematic trigger chapter '+chapterId);
 const location=data.locations.find(l=>l.id===ch.location),event=definition.trigger.event;
 const stepIndex=event==='chapter-complete'?ch.steps.length:event==='step-complete'?definition.trigger.stepIndex+1:event==='medical-treatment'?1:0;
 for(const elapsed of [...new Set([0,definition.seconds/2,Math.max(0,definition.seconds-.05)])]){
  const state={stepIndex,cinematic:definition.id,cinematicElapsed:elapsed},plan=Art.sceneArtPlan(location,ch,{...state,hasAsset:id=>!!bank().get(id)});
  cinematics.push({sourceStateKey:definition.id+':'+chapterId+':'+elapsed,cinematicId:definition.id,definition,campaignId:camp.id,chapterId:ch.id,stepIndex,stateParameters:state,elapsed,background:plan.background,props:inspectedProps(plan),links:plan.links||[],actors:[],actorNote:'draw() exits through drawCinematic before ground actors.',rendererSourceExecuted:true,proceduralDrawCalls:cinematicDrawing(definition,elapsed)});
 }
}
if(cinematics.length&&!engine.includes('if(S.cinematic){drawCinematic(w,h);'))throw new Error('Cinematic actor suppression changed.');
const motionRoutes=[];
for(const sequence of manifest.sequences||[]){
 const first=steps.find(s=>s.actors.some(a=>a.sequence===sequence.id)),samples=[];
 const clock=sequence.clock==='action'?'action':'distance';
 let expiredSelection=null;
 if(first){
  const camp=campaigns.find(c=>c.id===first.campaignId),ch=camp.chapters.find(c=>c.id===first.chapterId);
  for(let i=0;i<sequence.frames.length;i++){
   let state,parameters;
   if(clock==='action'){
    const duration=sequence.durationSeconds,start=sequence.frameStarts[i],end=sequence.frameStarts[i+1]??1;
    const elapsed=(start+end)/2*duration;
    state={x:1780,playerAction:{kind:sequence.motion,actor:ch.playable,chapterId:ch.id,stepIndex:first.stepIndex,facing:1,elapsed,duration}};
    parameters={elapsed,duration,phase:elapsed/duration};
   }else{
    const distance=(i+.25)*sequence.stridePixels/sequence.frames.length;
    state={moving:true,motionDistance:distance};parameters={distance};
   }
   const a=actors(ch,camp.actorCampaignId||camp.id,first.stepIndex,state);
   samples.push({...parameters,expectedFrameIndex:i,draws:a.records.filter(r=>r.sequence===sequence.id)});
  }
  if(clock==='action')expiredSelection=Art.selectActionFrame(manifest,bank(),sequence.baseAsset,{action:sequence.motion,elapsed:sequence.durationSeconds,duration:sequence.durationSeconds,chapterId:ch.id,stepIndex:first.stepIndex});
 }
 motionRoutes.push({sequence:sequence.id,asset:sequence.asset,motion:sequence.motion,clock,baseAsset:sequence.baseAsset,declared:sequence,
  chapterIds:[...new Set(steps.filter(s=>s.actors.some(a=>a.sequence===sequence.id)).map(s=>s.chapterId))],
  stepKeys:[...new Set(steps.filter(s=>s.actors.some(a=>a.sequence===sequence.id)).map(s=>s.chapterId+':'+s.stepIndex))],
  sampleChapterId:first?.chapterId||null,sampleStepIndex:first?.stepIndex??null,samples,
  expiredActionReturnsNull:clock==='action'?expiredSelection===null:null,
  allFramesReachable:!!first&&samples.every(s=>s.draws.some(d=>d.frameIndex===s.expectedFrameIndex))});
}
const fallbacks=[];
for(const [chapterId,stepIndex,missing,state={}] of [['H10',0,['poncho-carried-trio']],['H11',0,['dutch-supporting-poncho-duo']],['H12',0,['dutch-supporting-poncho-duo']],['P09',0,['dutch-supporting-poncho-duo']],['H13',0,(manifest.sequences||[]).filter(s=>s.motion==='swim').map(s=>s.asset)],['H13',1,['dutch-bank-crawl']],['H09',1,['anna-gathered-vines']],['H15',2,['dutch-duel-wet']],['H15',3,['dutch-root-crawl'],{x:1550}],['H15',4,['dutch-final-run'],{moving:true,motionDistance:80}],['H15',4,['jungle-hunter-fallen']],['P12',5,['jungle-hunter-fallen']],['H15',2,['dutch-duel-strike-sheet'],{x:1780,playerAction:{kind:'punch',actor:'dutch',facing:1,elapsed:.3,duration:.6}}],['P12',3,['jungle-hunter-duel-strike-sheet'],{x:1780,playerAction:{kind:'punch',actor:'jungle-hunter',facing:1,elapsed:.3,duration:.6}}]]){
 const camp=campaigns.find(c=>c.chapters.some(ch=>ch.id===chapterId)),ch=camp.chapters.find(ch=>ch.id===chapterId);
 const a=actors(ch,camp.actorCampaignId||camp.id,stepIndex,{moving:true,...state},missing);
 fallbacks.push({chapterId,stepIndex,stateParameters:state,deliberatelyUnavailable:missing,actorDraws:a.records,failedAttempts:a.failedAttempts,note:'Isolated source-only fallback scenario, excluded from normal selection totals.'});
}
const scenePlanFallbacks=[];
for(const [chapterId,stepIndex,elapsed,missing] of [
 ['H01',2,.3,['insertion-pilot-back']],['H01',2,.3,['insertion-cockpit-background']],
 ['H01',2,7.8,['insertion-door-gunner']],['H01',2,7.8,['insertion-door-background']],['H04',0,0,['camp-watchpost']],
 ['H04',0,0,['camp-footbridge']],['H05',1,0,['camp-fire-smoke','camp-wood-debris']],
 ['H08',2,0,['barrage-aftermath-background']],['P05',1,0,['barrage-smoke-haze','barrage-cut-palm']],
 ['H01',0,0,['recon-photographs']],['H01',0,0,['briefing-hanging-cable']]]){
 const ch=campaigns.flatMap(c=>c.chapters).find(ch=>ch.id===chapterId),location=data.locations.find(l=>l.id===ch.location);
 const available=bank(missing),plan=Art.sceneArtPlan(location,ch,{stepIndex,stepElapsed:elapsed,hasAsset:id=>!!available.get(id)});
 scenePlanFallbacks.push({chapterId,stepIndex,elapsed,deliberatelyUnavailable:missing,plan,
   note:'Isolated availability fallback; excluded from normal selection totals.'});
}
const reviews=data.locations.map(l=>({locationId:l.id,name:l.name,theme:l.theme,...Art.sceneArtPlan(l,{id:'REVIEW-'+l.id,location:l.id},{stepIndex:0,hasAsset:id=>!!bank().get(id)})}));
console.log(JSON.stringify({steps,cinematics,motionRoutes,fallbacks,scenePlanFallbacks,reviews,normalizedIds:normalized.map(a=>a.id),companionCap:cap,chapters}));
"""


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def codes(values):
    return ', '.join(f'`{x}`' for x in values) or '—'


def cell(value):
    return str(value).replace('|', '\\|').replace('\n', ' ')


history_before = {p: sha(DOCS / p) for p in HISTORY}
before = {p: sha(DLC / p) for p in SOURCES}
baseline = json.loads((DOCS / BASELINE).read_text())
assert baseline['summary']['pngFilesPresent'] == 150
assert baseline['summary']['sourceReadyPngCount'] == 148
assert baseline['summary']['candidateRelationCounts']['no_specific_asset'] == 29
runtime = json.loads(subprocess.check_output([NODE, '--input-type=module', '-e', NODE_INSPECTOR, str(DLC)], text=True))
manifest = json.loads((DLC / 'src/art-manifest.json').read_text())
data = json.loads((DLC / 'src/game-data.json').read_text())
entries = {a['id']: a for a in manifest['assets']}
inventory = []
for aid in sorted(set(entries) | {p.stem for p in (DLC / 'assets').glob('*.png')}):
    entry = entries.get(aid, {})
    path = DLC / entry.get('path', f'assets/{aid}.png')
    provenance_path = DLC / 'art-source' / f'{aid}.json'
    provenance = json.loads(provenance_path.read_text()) if provenance_path.exists() else {}
    row = {'id':aid, 'path':str(path.relative_to(DLC)), 'filePresent':path.is_file(),
           'manifestPresent':bool(entry), 'manifestAccepted':aid in runtime['normalizedIds'],
           'provenancePresent':bool(provenance), 'provenance':f'art-source/{aid}.json'}
    if path.is_file():
        with Image.open(path) as im:
            alpha = im.getchannel('A') if 'A' in im.getbands() else None
            row.update({'sha256':sha(path), 'bytes':path.stat().st_size, 'width':im.width, 'height':im.height,
                        'mode':im.mode, 'alphaExtrema':list(alpha.getextrema()) if alpha else [255,255]})
    row.update({'enabled':entry.get('enabled',True), 'kind':entry.get('kind'), 'runtimeUsage':entry.get('runtimeUsage'),
                'status':entry.get('status'), 'pixelSource':entry.get('pixelSource'), 'framesDeclared':entry.get('frames'),
                'animationStatus':entry.get('animationStatus'), 'bounds':entry.get('bounds'),
                'humanValidated':entry.get('humanValidated',False), 'canonical1to1Validated':entry.get('canonical1to1Validated',False),
                'manifestSha256':entry.get('sha256'), 'hashMatches':bool(entry) and row.get('sha256')==entry.get('sha256'),
                'dimensionsMatch':bool(entry) and (row.get('width'),row.get('height'))==(entry.get('width'),entry.get('height')),
                'fidelityNotes':entry.get('fidelityNotes',provenance.get('limitations',[])),
                'provenanceSha256':sha(provenance_path) if provenance else None,
                'provenanceGenerator':provenance.get('generator'), 'reusedExistingSource':bool(provenance.get('originalSourcePath')),
                'references':provenance.get('references',[]), 'browserLoadVerifiedByThisReport':False})
    row['sourceReady']=bool(row['filePresent'] and row['manifestAccepted'] and row['enabled'] and row['runtimeUsage']!='gallery-only' and row['hashMatches'] and row['dimensionsMatch'])
    inventory.append(row)
assets={a['id']:a for a in inventory}


def ready(aid):
    return assets.get(aid,{}).get('sourceReady',False)


def inspect_selection(state):
    requested=set([state['background']] if state['background'] else [])
    requested.update(p['asset'] for p in state['props'])
    requested.update(a for actor in state['actors'] for a in actor['assetIds'])
    allowed=requested-{p['asset'] for p in state['props'] if not p['allowedByManifest']}
    state['requestedAssetIds']=sorted(requested)
    state['sourceReadyAssetIds']=sorted(a for a in allowed if ready(a))
    state['unavailableOrBlockedAssetIds']=sorted(requested-set(state['sourceReadyAssetIds']))
    return state


steps=[inspect_selection(s) for s in runtime['steps']]
cinematics=[inspect_selection(s) for s in runtime['cinematics']]
reviews=runtime['reviews']
for review in reviews:
    requested=set([review['background']] if review['background'] else []) | {p['asset'] for p in review['props']}
    review['requestedAssetIds']=sorted(requested)
    review['sourceReadyAssetIds']=sorted(a for a in requested if ready(a))
for a in inventory:
    a['selectedChapterIds']=sorted({s['chapterId'] for s in steps if a['id'] in s['sourceReadyAssetIds']})
    a['selectedStepKeys']=[s['sourceStateKey'] for s in steps if a['id'] in s['sourceReadyAssetIds']]
    a['selectedCinematicIds']=sorted({s['cinematicId'] for s in cinematics if a['id'] in s['sourceReadyAssetIds']})
    a['selectedCinematicSampleKeys']=[s['sourceStateKey'] for s in cinematics if a['id'] in s['sourceReadyAssetIds']]
    a['selectedReviewLocationIds']=sorted({s['locationId'] for s in reviews if a['id'] in s['sourceReadyAssetIds']})
    a['selectedFallbackCaseKeys']=[f"{s['chapterId']}:{s['stepIndex']}" for s in runtime['fallbacks'] if any(a['id'] in r['assetIds'] for r in s['actorDraws'])]

# Validate the declared native rectangles without editing any pixel or source image.
for route in runtime['motionRoutes']:
    path=DLC/assets[route['asset']]['path'] if route['asset'] in assets else None
    route['nativeFrameChecks']=[]
    if path and path.is_file():
        with Image.open(path) as im:
            alpha=im.getchannel('A') if 'A' in im.getbands() else None
            for index,frame in enumerate(route['declared'].get('frames',[])):
                r=frame['rect']; values=[r[k] for k in ['x','y','width','height']]
                inside=r['x']>=0 and r['y']>=0 and r['width']>0 and r['height']>0 and r['x']+r['width']<=im.width and r['y']+r['height']<=im.height
                crop=alpha.crop((r['x'],r['y'],r['x']+r['width'],r['y']+r['height'])) if alpha and inside else None
                route['nativeFrameChecks'].append({'frameIndex':index,'rect':r,'anchor':frame['anchor'],
                    'integerCoordinates':all(isinstance(x,int) for x in values),'insideNativeImage':inside,
                    'alphaExtrema':list(crop.getextrema()) if crop else None,
                    'visiblePixels':bool(crop and crop.getbbox()), 'sourceImageSha256':sha(path)})
    route['sourceAndNativeFramesChecked']=bool(route['allFramesReachable'] and len(route['nativeFrameChecks'])>=2 and all(x['insideNativeImage'] and x['visiblePixels'] for x in route['nativeFrameChecks']))
    route['humanArtisticValidation']=False
    route['canonical1to1Validated']=False
    route['browserMotionVerifiedByThisReport']=False

scenes=copy.deepcopy(baseline['filmScenes'])
chapters={c['id']:c for c in runtime['chapters']}
scene_notes={
 14:'Un dessin fixe d’éclats de bois/végétation est désormais émis par emitBarrageShot puis rendu par drawEffects en H08:1 et P05:0. Le moteur le déplace et le fond pendant 0,42 s. Les fragments sont reconstruits depuis 297/309 ; ni trajectoire filmée exacte, ni collision terrain, ni animation dessinée des éclats ou douilles ne sont validées.',
 23:'La chasse finale réemploie le PNG de flèche déjà présent dans une action temporelle de jeu et un impact dédié. Trois touches ouvrent la progression : ce nombre est une règle de gameplay. Aucun nouvel arc, geste complet de tir à l’arc ou lancer de lance n’est produit ; les captures 565–585 ne prouvent pas ce lancer.',
 24:'Deux nouvelles feuilles de quatre poses alimentent les frappes de Dutch en H15:2–3 et du Hunter en P12:3–4. La pose fixe du Hunter vaincu avec dépôts verts arrive au raccord après le contrepoids, H15:4/P12:5. Ce raccord appartient à la fin du duel et au début du compte à rebours. Membres cachés et chorégraphie sont adaptés pour le jeu ; tubes détachés et chute articulée restent non représentés.',
 25:'Le Hunter utilise une pose fixe affaissée après le contrepoids, H15:4/P12:5, avec le tronc séparé. La fuite de Dutch reste une pose fixe et le panorama antérieur conserve son cadre de cockpit. Les captures 635/637 montrent un panache et la forêt dévastée, sans prouver un flash initial ou anneau de choc distinct ; ces concepts restent ouverts.',
}

cinematic_by_scene={1:['orbital-prologue'],6:['insertion-rappel'],10:['camp-rest-hut-insert'],11:['camp-office-insert'],15:['hunter-treatment'],21:['waterfall-descent'],25:['blast-panorama']}
for scene in scenes:
    n=scene['sequenceNumber']; chosen=[s for s in steps if s['chapterId'] in scene['chapterIds']]
    if n==5: chosen=[s for s in chosen if s['stepIndex']==0]
    elif n==6: chosen=[s for s in chosen if s['stepIndex']>=1]
    elif n==15: chosen=[s for s in chosen if s['stepIndex']>=1]
    elif n==16: chosen=[s for s in chosen if s['background']=='night-jungle-background']
    elif n==17: chosen=[s for s in chosen if s['step']['type']=='placeTrap']
    elif n==18: chosen=[s for s in chosen if s['chapterId']=='P06' or (s['step']['type'] in ['survive','reach'] and s['background']=='jungle-background')]
    elif n==23: chosen=[s for s in chosen if s['stepIndex']<2]
    elif n==24: chosen=[s for s in chosen if s['stepIndex'] in ([2,3,4] if s['chapterId']=='H15' else [2,3,4,5])]  # After-counterweight boundary also belongs to this film beat.
    elif n==25: chosen=[s for s in chosen if s['stepIndex']==len(chapters[s['chapterId']]['steps'])-1]
    chosen_cinematics=[s for s in cinematics if s['cinematicId'] in cinematic_by_scene.get(n,[])]
    selected=chosen+chosen_cinematics
    scene.update({'stepKeys':[s['sourceStateKey'] for s in chosen], 'cinematicIds':sorted({s['cinematicId'] for s in chosen_cinematics}),
                  'cinematicSampleKeys':[s['sourceStateKey'] for s in chosen_cinematics],
                  'requestedAssetIds':sorted({a for s in selected for a in s['requestedAssetIds']}),
                  'sourceReadyAssetIds':sorted({a for s in selected for a in s['sourceReadyAssetIds']}),
                  'proceduralLinkIds':sorted({l['id'] for s in selected for l in s.get('links',[])})})
    scene['unavailableOrBlockedAssetIds']=sorted(set(scene['requestedAssetIds'])-set(scene['sourceReadyAssetIds']))
    scene['newlySelectedAssetIds']=sorted(set(scene['sourceReadyAssetIds'])-set(baseline['filmScenes'][n-1]['sourceReadyAssetIds']))
    if n in scene_notes: scene['remainingWorkFr']=scene_notes[n]
scene_by_id={s['sceneId']:s for s in scenes}

STATIC='independent_static_candidate'; RELATED='related_static_substitute'; COMPONENT='composite_component'; DRAWN='drawn_sequence_candidate'
candidates=copy.deepcopy(baseline['candidateAliases'])
updates={}
def update(candidate,ids,relation,note):
    ids=ids.split() if isinstance(ids,str) else ids
    if ids and all(ready(a) for a in ids):
        updates[candidate]={'aliasAssetIds':ids,'relation':relation,'remainingWorkFr':note}

# The two new relations require ready files and actual selection in the associated beat.
update('forest_hit_splinters','forest-hit-splinters',STATIC,'Éclats fixes de bois/végétation guidés par 297/309 et raccordés au vrai événement barrageSplinters. Expansion, dérive et fondu sont procéduraux ; pas de physique du terrain ni de cycle dessiné de fragments.')
update('green_blood_wound','jungle-hunter-fallen',COMPONENT,'Dépôts verts peints sur le Hunter vaincu, guidés par 622/625. Composant de personnage, pas un VFX autonome de gerbe ou de sang projeté. Pose complète reconstruite depuis le corps masqué par le tronc en 623 ; raccord H15:4/P12:5 partagé avec la fin du duel.')
update('hunter_unmasked_melee','jungle-hunter-unmasked jungle-hunter-duel-strike-sheet',DRAWN,'Garde fixe et quatre poses de frappe à mains nues sélectionnées en P12:3–4 par l’horloge de l’action. Chorégraphie, cadence et articulations reconstruits pour le jeu ; pas de reproduction des coups du film image par image.')
update('dutch_injured','dutch-duel-wet dutch-root-crawl dutch-duel-strike-sheet',STATIC,'Deux poses fixes du duel et quatre poses natives de frappe en H15:2–3. La blessure est intégrée aux personnages ; le ramper reste fixe, les gestes et membres cachés sont reconstruits. Les quatre cellules de frappe sont comptées dans les séquences, sans transformer toute pose blessée en animation complète.')
update('hunter_grounded','jungle-hunter-fallen',STATIC,'Une pose fixe semi-assise après le contrepoids, sélectionnée en H15:4/P12:5. Le plan623 masque le corps ; jambes, appuis et pose entière sont une adaptation jouable. La chute et le geste du gantelet ne sont pas animés par ce PNG.')

for c in candidates:
    if c['candidateId'] in updates: c.update(updates[c['candidateId']])
    ids=c['aliasAssetIds']; related_keys={k for sid in c['sceneIds'] for k in scene_by_id[sid]['stepKeys']}; cinematic_keys={k for sid in c['sceneIds'] for k in scene_by_id[sid]['cinematicSampleKeys']}
    associated=[s for s in steps if s['sourceStateKey'] in related_keys]; associated_cinematics=[s for s in cinematics if s['sourceStateKey'] in cinematic_keys]
    c['filePresentAssetIds']=[a for a in ids if assets.get(a,{}).get('filePresent')]; c['sourceReadyAssetIds']=[a for a in ids if ready(a)]
    c['selectedInAssociatedSceneAssetIds']=sorted(set(ids)&{a for s in associated+associated_cinematics for a in s['sourceReadyAssetIds']})
    c['selectedInAssociatedSceneStepKeys']=[s['sourceStateKey'] for s in associated if set(ids)&set(s['sourceReadyAssetIds'])]
    c['selectedInAssociatedSceneCinematicIds']=sorted({s['cinematicId'] for s in associated_cinematics if set(ids)&set(s['sourceReadyAssetIds'])})
    c['selectedInAssociatedSceneCinematicSampleKeys']=[s['sourceStateKey'] for s in associated_cinematics if set(ids)&set(s['sourceReadyAssetIds'])]
    c['drawnSequenceIds']=[r['sequence'] for r in runtime['motionRoutes'] if r['asset'] in ids and r['sourceAndNativeFramesChecked']]
    if c['relation']=='no_specific_asset': c['coverageStatus']='unrepresented'
    elif c['relation']=='procedural_placeholder': c['coverageStatus']='procedural_partial'
    elif not c['sourceReadyAssetIds']: c['coverageStatus']='alias_not_yet_available'
    elif c['selectedInAssociatedSceneAssetIds']: c['coverageStatus']='partial_drawn_sequence' if c['relation']==DRAWN else 'partial_static_or_substitute'
    else: c['coverageStatus']='available_elsewhere_not_selected_for_this_beat'
    c['animationCompleted']=False; c['canonical1to1Validated']=False
    old=next(x for x in baseline['candidateAliases'] if x['candidateId']==c['candidateId'])
    c['changedSinceBaseline']=any(c.get(k)!=old.get(k) for k in ['aliasAssetIds','relation','coverageStatus','remainingWorkFr'])
for scene in scenes:
    rows=[c for c in candidates if scene['sceneId'] in c['sceneIds']]
    scene['candidateRelationCounts']=dict(Counter(c['relation'] for c in rows));scene['noSpecificAssetCandidateIds']=[c['candidateId'] for c in rows if c['relation']=='no_specific_asset']
    scene['substituteOrProceduralCandidateIds']=[c['candidateId'] for c in rows if c['relation'] in [RELATED,'procedural_placeholder']]

old_ids={a['id'] for a in baseline['assetInventory']};new_ids=sorted(a['id'] for a in inventory if a['filePresent'] and a['id'] not in old_ids)
chapter_selected={a for s in steps for a in s['sourceReadyAssetIds']};cinematic_selected={a for s in cinematics for a in s['sourceReadyAssetIds']};all_selected=chapter_selected|cinematic_selected
all_requested={a for s in steps+cinematics for a in s['requestedAssetIds']}
baseline_unrepresented={c['candidateId'] for c in baseline['candidateAliases'] if c['relation']=='no_specific_asset'}
current_unrepresented={c['candidateId'] for c in candidates if c['relation']=='no_specific_asset'}
newly_represented=sorted(baseline_unrepresented-current_unrepresented)
newly_unrepresented=sorted(current_unrepresented-baseline_unrepresented)
archived=[{'path':str(p.relative_to(DLC)),'bytes':p.stat().st_size,'sha256':sha(p),'runtimeIntegrated':False,'countedInAssetManifest':False} for p in sorted((DLC/'art-source/archived-studies').glob('*.png'))]
summary={
 'filmSequenceCount':len(scenes),'candidateIdCount':len(candidates),'baselinePngCount':baseline['summary']['pngFilesPresent'],'baselineActivePngCount':baseline['summary']['sourceReadyPngCount'],'baselineUnrepresentedConceptCount':baseline['summary']['candidateRelationCounts']['no_specific_asset'],
 'pngFilesPresent':sum(a['filePresent'] for a in inventory),'newPngCountSinceBaseline':len(new_ids),'newPngIds':new_ids,
 'newGeneratedPngCountSinceBaseline':sum('image_gen' in str(assets[a]['provenanceGenerator']) for a in new_ids),'newReusedPngCountSinceBaseline':sum(assets[a]['reusedExistingSource'] for a in new_ids),
 'manifestEntryCount':len(entries),'sourceReadyPngCount':sum(a['sourceReady'] for a in inventory),'galleryOnlyIds':[a['id'] for a in inventory if a['runtimeUsage']=='gallery-only'],'archivedPngOutsideManifestCount':len(archived),
 'chapterCountIncludingArrival':len(runtime['chapters']),'chapterStepCountInspected':len({(s['chapterId'],s['stepIndex']) for s in steps}),'chapterStateVariantCountInspected':len(steps),
 'insertionMontageSamples':[{'stepKey':s['sourceStateKey'],'elapsed':s['stateParameters'].get('stepElapsed',0),'shot':s['insertionShot'],'view':s.get('insertionView'),'assets':s['sourceReadyAssetIds']} for s in steps if s['chapterId']=='H01' and s['stepIndex']==2 and s['stateVariant']!='moving'],
 'cinematicDefinitionCount':len({s['cinematicId'] for s in cinematics}),'cinematicTriggerCount':len({(s['cinematicId'],s['chapterId']) for s in cinematics}),'cinematicSamplesInspected':len(cinematics),'sceneReviewLocationCount':len(reviews),
 'pngIdsSelectedInPlayableChapterSource':len(chapter_selected),'pngIdsSelectedInCinematicSource':len(cinematic_selected),'pngIdsSelectedInAnyPlayableSource':len(all_selected),
 'requestedUnavailableOrBlockedIds':sorted(all_requested-all_selected),
 'fileIdsNotSelectedInAnyPlayableSource':[a['id'] for a in inventory if a['filePresent'] and a['id'] not in all_selected],
 'fallbackOnlySourceIds':[a['id'] for a in inventory if a['sourceReady'] and a['id'] not in all_selected and a['selectedFallbackCaseKeys']],
 'unmanifestedFileIds':[a['id'] for a in inventory if a['filePresent'] and not a['manifestPresent']],
 'hashMismatchIds':[a['id'] for a in inventory if a['manifestPresent'] and not a['hashMatches']],'dimensionMismatchIds':[a['id'] for a in inventory if a['manifestPresent'] and not a['dimensionsMatch']],
 'newPngIdsWithoutProvenance':[a for a in new_ids if not assets[a]['provenancePresent']],
 'newlyRepresentedCandidateIds':newly_represented,'newlyRepresentedConceptCount':len(newly_represented),'newlyUnrepresentedCandidateIds':newly_unrepresented,'remainingUnrepresentedCandidateIds':sorted(current_unrepresented),
 'candidateRelationCounts':dict(Counter(c['relation'] for c in candidates)),'candidateCoverageStatusCounts':dict(Counter(c['coverageStatus'] for c in candidates)),'changedCandidateCount':sum(c['changedSinceBaseline'] for c in candidates),
 'drawnSequencesDeclared':len(runtime['motionRoutes']),'drawnSequencesSourceAndNativeChecked':sum(r['sourceAndNativeFramesChecked'] for r in runtime['motionRoutes']),
 'drawnFramesSourceAndNativeChecked':sum(len(r['nativeFrameChecks']) for r in runtime['motionRoutes'] if r['sourceAndNativeFramesChecked']),
 'animatedAssetSequencesBrowserVerifiedByThisReport':0,'humanArtisticValidationCount':sum(a['humanValidated'] for a in inventory),'canonical1to1ValidatedCount':sum(a['canonical1to1Validated'] for a in inventory),'coverageIsCompletionPercentage':False}
without_action={a for s in steps if not s['stateVariant'].startswith('action-') for a in s['sourceReadyAssetIds']}|cinematic_selected
default_and_cinematic={a for s in steps if s['stateVariant']=='default' for a in s['sourceReadyAssetIds']}|cinematic_selected
summary.update({'pngIdsSelectedWithoutActionSamples':len(without_action),
                'assetIdsSelectedOnlyWithActionSamples':sorted(all_selected-without_action),
                'pngIdsSelectedInDefaultAndCinematicSamples':len(default_and_cinematic),
                'assetIdsSelectedOnlyInConditionalVariants':sorted(all_selected-default_and_cinematic),
                'assetIdsRenderedThroughFrameSequences':sorted(r['asset'] for r in runtime['motionRoutes'] if r['allFramesReachable'])})
after={p:sha(DLC/p) for p in SOURCES};historical=[{'path':p,'sha256':history_before[p],'unchanged':history_before[p]==sha(DOCS/p)} for p in HISTORY]
limitations=[
 'Inspection de sources exécutées avec états synthétiques et images supposées chargées ; elle ne constitue ni une interaction navigateur, ni une validation des pixels à l’écran, ni une mesure de performance.',
 'Les quatre séquences sont candidates : marche à 8 poses et nage à 4 poses antérieures, plus deux frappes à 4 poses. Le contrôle vérifie les rectangles natifs, leur alpha et les indices rendus ; la continuité artistique et la fidélité au film restent distinctes.',
 'Les nouvelles frappes utilisent elapsed/duration de l’action, avec débuts de cellules 0 / 0,2 / 0,4 / 0,7. Leur chorégraphie et leur durée de 0,6 s sont des choix de jeu, pas des mesures du film.',
 'Le Hunter vaincu et les éclats sont chacun un dessin fixe. Transformer, déplacer ou fondre ces images ne crée pas une animation dessinée supplémentaire.',
 'green_blood_wound est représenté par des dépôts verts peints sur le Hunter vaincu, pas par un effet autonome de projection. Le raccord H15:4/P12:5 est inclus à la fois dans la fin du duel et dans le début du compte à rebours.',
 'Les trois touches de la chasse initiale sont une règle de progression. Le projectile réemploie un PNG existant ; aucun nouvel arc ni lancer de lance n’a été réalisé. Les captures 565–585 ne montrent pas un lancer de lance.',
 'Les tubes indépendants, le flash initial et l’onde de choc restent sans ressource spécifique. Les captures 590–599 ne prouvent pas des tubes posés au sol ;635/637 attestent le panache et les dégâts, pas ces deux effets.',
 'Les effets du barrage sont inspectés après exécution des helpers réels emitBarrageShot/updateBarrage. La projection est exécutée au sol et en canopée avec positions synthétiques ; le placement visible relève de la QA navigateur.',
 'Les 246 concepts historiques ne sont pas 246 fichiers et ne forment pas un pourcentage de complétion. Les alias antérieurs et blocages de génération sont conservés sans nouvelle tentative.',
 'Les poses, parties cachées, projections et raccords de scène sont des adaptations candidates. Aucune validation artistique humaine ni certification 1:1 n’est déclarée.',
]

legend=copy.deepcopy(baseline['relationLegendFr']);legend[DRAWN]='Série dessinée candidate avec plusieurs cellules natives, sélectionnée dans le moteur ; validation artistique et 1:1 toujours distinctes.'
generation_blocks=copy.deepcopy(baseline['generationBlocks'])
assert any(b.get('assetId')=='insertion-door-minigun' for b in generation_blocks), 'The blocked M134 attempt must remain explicit.'
coverage={'schemaVersion':2,'id':'predator1987-scene-coverage-continuation-20261207B','film':'Predator (1987)','targetDlcVersion':manifest['version'],'language':'fr',
 'snapshotLocal':datetime.now(ZoneInfo('Europe/Paris')).isoformat(timespec='seconds'),'timeZone':'Europe/Paris','baselineReport':BASELINE,'sourceAudit':'FILM_SCENE_AUDIT_20261205.json',
 'historicalDocuments':historical,'sourceSnapshots':[{'path':p,'sha256':after[p]} for p in SOURCES],'sourceChangedDuringInspection':[p for p in SOURCES if before[p]!=after[p]],
 'methodFr':'Exécution de sceneArtPlan, drawActors, drawCharacterSprite, selectMotionFrame, selectActionFrame, projection, emitBarrageShot/updateBarrage et drawEffects/drawFinalArrow avec enregistrement des sprites. Tous les chapitres et pas, variantes de locomotion et action, montage insertion, filet, thermique, barrage et cinématiques sont inspectés. Les poses d’action utilisent elapsed/duration ; les marches/nages utilisent la distance. Fichiers, SHA, alpha et cellules natives mesurés. Pas de navigateur dans cet outil.',
 'builder':{'path':'tools/build-continuation-coverage-20261207B.py','sha256':sha(Path(__file__))},
 'batchAssetIds':new_ids,'newlyRepresentedCandidateIds':newly_represented,
 'summary':summary,'generationBlocks':generation_blocks,'archivedStudiesOutsideManifest':archived,'limitationsFr':limitations,'relationLegendFr':legend,
 'assetInventory':inventory,'filmScenes':scenes,'candidateAliases':candidates,'newAssetsOutsideOriginalCandidateAliases':[a for a in new_ids if not any(a in c['aliasAssetIds'] for c in candidates)],
 'chapterStepRouting':steps,'cinematicRouting':cinematics,'motionSequenceRouting':runtime['motionRoutes'],'fallbackSourceInspection':runtime['fallbacks'],'scenePlanFallbackInspection':runtime['scenePlanFallbacks'],'sceneReviews':reviews,
 'carryStateRouting':[{'stepKey':s['sourceStateKey'],'chapterId':s['chapterId'],'stepIndex':s['stepIndex'],
   'groupAssetIds':[a for r in s['actors'] if r['role']=='linked-group' for a in r['assetIds']],
   'independentActorKinds':[r['kind'] for r in s['actors'] if r['role']!='linked-group'],
   'annaRenderedIndependently':any(r['kind']=='anna' and r['role']!='linked-group' for r in s['actors'])}
   for s in steps if s['chapterId'] in ['H10','H11','H12','P09'] and s['stateVariant']=='default'],
 'actorInspection':{'companionCapObserved':runtime['companionCap'],'sourceFunctionsExecuted':['drawActors','carriedGroupPlacement','drawCharacterSprite','selectMotionFrame','selectActionFrame','actorProjection','canopySurfaceY','emitBarrageShot','updateBarrage','drawEffects'],'noteFr':'Vie déduite des étapes canoniques ; projection réelle et positions d’état synthétiques, aucune validation de collisions ou de rendu à l’écran.'}}
assert len(candidates)==246 and sum(summary['candidateRelationCounts'].values())==246
assert all(x['unchanged'] for x in historical)
assert not coverage['sourceChangedDuringInspection'],coverage['sourceChangedDuringInspection']

assert set(new_ids)==EXPECTED_NEW_IDS, {'missing':sorted(EXPECTED_NEW_IDS-set(new_ids)), 'unexpected':sorted(set(new_ids)-EXPECTED_NEW_IDS)}
assert not summary['unmanifestedFileIds'], summary['unmanifestedFileIds']
assert not summary['hashMismatchIds'], summary['hashMismatchIds']
assert not summary['dimensionMismatchIds'], summary['dimensionMismatchIds']
assert not summary['newPngIdsWithoutProvenance'], summary['newPngIdsWithoutProvenance']
assert EXPECTED_NEW_IDS<=all_selected, sorted(EXPECTED_NEW_IDS-all_selected)
assert not newly_unrepresented, newly_unrepresented
assert set(newly_represented)=={'forest_hit_splinters','green_blood_wound'}, newly_represented
assert all(c['selectedInAssociatedSceneAssetIds'] for c in candidates if c['candidateId'] in newly_represented)
assert summary['candidateRelationCounts']['no_specific_asset']==len(baseline_unrepresented)-len(newly_represented)+len(newly_unrepresented)
assert not summary['humanArtisticValidationCount'] and not summary['canonical1to1ValidatedCount']


assert summary['drawnSequencesSourceAndNativeChecked']==4 and summary['drawnFramesSourceAndNativeChecked']==20
assert all(r['clock']!='action' or r['expiredActionReturnsNull'] for r in runtime['motionRoutes'])
assert {'breathing_tubes_detached','nuclear_flash','shockwave'}<=current_unrepresented
assert not summary['requestedUnavailableOrBlockedIds'],summary['requestedUnavailableOrBlockedIds']

# Keep the dated evidence complete but omit repeated renderer geometry and prose.
# No historical file or production source is written by this builder.
def compact_actor(actor):
    keys=['kind','role','assetIds','sequence','frameIndex','action','actionElapsed']
    result={k:actor[k] for k in keys if actor.get(k) is not None}
    if actor.get('sequence'):
        result.update({k:actor[k] for k in ['sourceRect','anchor','referenceHeight']})
    return result


def compact_state(state):
    keys=['sourceStateKey','stateVariant','stateParameters','campaignId','chapterId',
          'locationId','stepIndex','background','sourceReadyAssetIds','unavailableOrBlockedAssetIds']
    result={k:state[k] for k in keys if k in state}
    result['actors']=[compact_actor(a) for a in state['actors']]
    if state.get('eventSourceExecuted'): result['eventSourceExecuted']=state['eventSourceExecuted']
    if state.get('effectState'): result['effectState']=state['effectState']
    if state.get('failedActorSpriteAttempts'): result['failedActorSpriteAttempts']=state['failedActorSpriteAttempts']
    if state.get('insertionView'):
        result.update({k:state.get(k) for k in ['insertionView','insertionShot']})
    if state.get('cinematicId'):
        result.update({'cinematicId':state['cinematicId'],'elapsed':state['elapsed'],
                       'proceduralDrawCallCount':len(state['proceduralDrawCalls']),
                       'rendererSourceExecuted':state['rendererSourceExecuted']})
    return result


compact=copy.deepcopy(coverage)
compact['routingDetail']='Compact selected IDs, actors, action cells and emitted events; no repeated scene geometry.'
compact['chapterStepRouting']=[compact_state(s) for s in steps]
compact['cinematicRouting']=[compact_state(s) for s in cinematics]
compact['sceneReviews']=[{k:s[k] for k in ['locationId','name','theme','background','sourceReadyAssetIds']} for s in reviews]
for asset in compact['assetInventory']:
    for key in ['selectedStepKeys','selectedCinematicSampleKeys','selectedReviewLocationIds']:
        asset.pop(key,None)
    if asset['id'] not in new_ids:
        for key in ['references','fidelityNotes']:
            asset.pop(key,None)
for case in compact['fallbackSourceInspection']:
    case['actorDraws']=[compact_actor(a) for a in case['actorDraws']]
for case in compact['scenePlanFallbackInspection']:
    plan=case.pop('plan')
    case['background']=plan['background']
    case['requestedPropIds']=[p['asset'] for p in plan['props']]
for route in compact['motionSequenceRouting']:
    for sample in route['samples']:
        sample['draws']=[compact_actor(a) for a in sample['draws']]
compact['sceneBoundaryNotesFr']=[
 'La fin du duel (beat 24, captures 622/623/625) inclut désormais le raccord après-contrepoids H15:4/P12:5. Ces mêmes états ouvrent le beat 25 ; les ressources sont dédupliquées dans tous les totaux.',
 'Le beat 23 est limité aux étapes 0–1 de H15/P12, avant le démarrage du duel. Cette correction de correspondance ne modifie aucun rapport historique.'
]

short={STATIC:'PNG fixe dédié',RELATED:'Substitut partiel',COMPONENT:'Composant peint',
       DRAWN:'Série dessinée candidate','procedural_placeholder':'Procédural partiel',
       'no_specific_asset':'Pas de ressource spécifique'}
lines=['# Predator (1987) — couverture candidate.8, continuation B','',
 f"**Instantané : {coverage['snapshotLocal']} — Europe/Paris.** Base : [candidate.7](SCENE_COVERAGE_CONTINUATION_20261207.md).",'',
 f"**{summary['pngFilesPresent']} PNG**, dont **{summary['sourceReadyPngCount']} actifs**, et **{summary['drawnSequencesSourceAndNativeChecked']} séries de {summary['drawnFramesSourceAndNativeChecked']} poses au total** sont contrôlés. Les **{len(new_ids)} nouveaux fichiers** représentent deux feuilles de quatre poses et deux images fixes. **{len(current_unrepresented)} concepts restent sans ressource spécifique**, sur les {len(candidates)} concepts historiques. Aucune validation artistique humaine ni fidélité 1:1 n’est déclarée.",'',
 '## Résultat mesuré','','| Mesure | Candidate.7 | Candidate.8 |','|---|---:|---:|']
for label,key in [('PNG présents','pngFilesPresent'),('PNG actifs et conformes','sourceReadyPngCount'),
                  ('Séries dessinées contrôlées','drawnSequencesSourceAndNativeChecked'),
                  ('Poses natives dans ces séries','drawnFramesSourceAndNativeChecked')]:
    lines.append(f"| {label} | {baseline['summary'][key]} | {summary[key]} |")
lines += [f"| Concepts sans ressource spécifique | {len(baseline_unrepresented)} | {len(current_unrepresented)} |",'',
 f"Les contrôles exécutent les branches réelles sur **{summary['chapterCountIncludingArrival']} chapitres**, **{summary['chapterStepCountInspected']} étapes**, **{len(steps)} variantes d’état** et **{len(cinematics)} échantillons de cinématiques**. Les images sont supposées chargées ; les appels sont relevés avant le filtrage par la caméra. Ce rapport ne pilote pas le navigateur.",'',
 f"Sur les **{len(all_selected)} fichiers distincts sélectionnés**, **{len(without_action)}** apparaissent sans les variantes de frappe et **{len(all_selected-without_action)} feuilles** uniquement pendant ces actions. Ce premier total inclut déjà les déplacements, événements, montages et cinématiques. Un instantané limité au début de chaque étape n’en sélectionnerait que {len(default_and_cinematic)} ; ce chiffre ne mesure pas toute la couverture jouable.",'',
 '## Quatre nouveaux fichiers','','| Ressource et provenance | Format natif | Poses | Chapitres sélectionnés |','|---|---|---:|---|']
for aid in new_ids:
    a=assets[aid]
    lines.append(f"| [{aid}](../assets/{aid}.png) · [source](../art-source/{aid}.json) | {a['width']} × {a['height']} {a['mode']} | {a['framesDeclared']} | {codes(a['selectedChapterIds'])} |")
lines += ['', 'Les PNG sont conservés sans retouche de pixels. Les prompts exacts, références, empreintes et limites propres à chaque génération restent dans les quatre provenances. Les dimensions, SHA-256 et alpha sont relus ici depuis les fichiers.', '',
 '## Déclenchements et horloges','','| Série | Horloge | Étapes effectivement rendues | Indices atteints |','|---|---|---|']
for route in runtime['motionRoutes']:
    clock='temps de l’action' if route['clock']=='action' else 'distance parcourue'
    indices=sorted({d['frameIndex'] for s in route['samples'] for d in s['draws']})
    lines.append(f"| `{route['sequence']}` | {clock} | {codes(route['stepKeys'])} | {', '.join(map(str,indices))} |")
lines += ['', 'Pour chaque nouvelle frappe, `selectActionFrame` reçoit `elapsed/duration`. Les quatre intervalles commencent aux phases **0 / 0,2 / 0,4 / 0,7** ; les échantillons sont pris au milieu de chaque intervalle. À la durée complète, le sélecteur retourne `null`. Les appels réels de `drawActors` et `drawCharacterSprite` utilisent les cellules natives et leurs appuis mesurés. Les états d’action sont synthétiques : les tests de combat et la QA navigateur sont des preuves distinctes.', '',
 'Les deux séquences antérieures restent contrôlées par `selectMotionFrame` et la distance. Les nouvelles feuilles ne sont donc pas inspectées avec une distance de marche artificielle.', '',
 '| État inspecté | Émission réelle exécutée | Nouveaux effets sélectionnés |','|---|---|---|']
for state in steps:
    if state.get('eventSourceExecuted'):
        lines.append(f"| `{state['sourceStateKey']}` | {codes(state['eventSourceExecuted'])} | {codes(set(state['sourceReadyAssetIds'])&EXPECTED_NEW_IDS)} |")
lines += ['', '`forest-hit-splinters` provient de `emitBarrageShot`, puis de la branche `barrageSplinters` de `drawEffects`. Sa durée de 0,42 s, sa dérive et son fondu sont calculés par le moteur ; le fichier contient un seul dessin. La pose `jungle-hunter-fallen` est sélectionnée en **H15:4 et P12:5**, avec le tronc séparé.', '',
 '## Couverture de tous les chapitres','','| Chapitre | Étapes inspectées | PNG distincts sélectionnés | Nouveaux fichiers |','|---|---:|---:|---|']
for chapter in runtime['chapters']:
    chosen=[s for s in steps if s['chapterId']==chapter['id']]
    selected={a for s in chosen for a in s['sourceReadyAssetIds']}
    lines.append(f"| {chapter['id']} · {cell(chapter['title'])} | {len({s['stepIndex'] for s in chosen})} | {len(selected)} | {codes(sorted(selected&EXPECTED_NEW_IDS))} |")
lines += ['', '## Raccords au film modifiés','','| Séquence | Nouveaux fichiers sélectionnés | Portée et limites |','|---|---|---|']
for scene in scenes:
    if scene['sequenceNumber'] in scene_notes:
        lines.append(f"| {scene['sequenceNumber']}. {cell(scene['titleFr'])} | {codes(sorted(set(scene['sourceReadyAssetIds'])&EXPECTED_NEW_IDS))} | {cell(scene['remainingWorkFr'])} |")
lines += ['', 'Le raccord H15:4/P12:5 est partagé entre la fin du duel et le début du compte à rebours. Cela permet de rattacher les dépôts verts du Hunter vaincu aux captures 622/623/625 sans inventer une autre sélection d’acteur. Tous les totaux dédupliquent les ressources.', '',
 '## Concepts nouvellement représentés','','| Concept | Relation | Preuve et limite |','|---|---|---|']
for candidate in candidates:
    if candidate['candidateId'] in newly_represented:
        lines.append(f"| `{candidate['candidateId']}` | {short[candidate['relation']]} | {cell(candidate['remainingWorkFr'])} |")
lines += ['', '**Le sang vert est peint sur le personnage blessé. Ce lot ne contient aucun effet autonome de gerbe ou de projection sanguine.** Les feuilles de frappe et la pose vaincue améliorent également des concepts déjà représentés ; elles ne créent pas de nouveaux identifiants dans la liste historique.', '',
 f"### {len(current_unrepresented)} concepts encore sans ressource spécifique",'',
 '| Concept | Séquence associée |','|---|---|']
for candidate in candidates:
    if candidate['relation']=='no_specific_asset':
        titles=[f"{scene_by_id[sid]['sequenceNumber']}. {scene_by_id[sid]['titleFr']}" for sid in candidate['sceneIds']]
        lines.append(f"| `{candidate['candidateId']}` | {cell('; '.join(titles))} |")
lines += ['', '## Contrôles et conservation','','| Contrôle | Résultat |','|---|---|']
for key,label in [('unmanifestedFileIds','PNG sans entrée manifeste'),('hashMismatchIds','Empreintes divergentes'),
                  ('dimensionMismatchIds','Dimensions divergentes'),('newPngIdsWithoutProvenance','Nouveaux PNG sans provenance'),
                  ('requestedUnavailableOrBlockedIds','Sélections normales indisponibles'),('galleryOnlyIds','Galerie uniquement'),
                  ('fallbackOnlySourceIds','Repli uniquement')]:
    lines.append(f"| {label} | {codes(summary[key])} |")
lines += ['', f"Les **{len(historical)} documents historiques** contrôlés gardent leurs empreintes. Leurs SHA-256, ainsi que ceux des sources exécutées, figurent dans le JSON. Les **{len(generation_blocks)} blocages historiques** restent conservés ; aucune nouvelle tentative n’est déclarée. Les cas de PNG manquants sont inspectés séparément et exclus des totaux normaux.", '', '## Limites', '']
lines += ['- '+value for value in limitations]
lines += ['', '## Reproduction et preuves', '',
 '- [Rapport JSON compact](SCENE_COVERAGE_CONTINUATION_20261207B.json) : inventaire, 246 concepts, 26 séquences de film, états, cellules et replis.',
 '- [Références visuelles et incertitudes](VISUAL_REFERENCE_CONTINUATION_20261207B.md).',
 '- [Comparaison candidate.7](SCENE_COVERAGE_CONTINUATION_20261207.md).', '',
 '`python3 dlc/predator-1987/tools/build-continuation-coverage-20261207B.py`', '',
 'Cet outil écrit uniquement les deux rapports suffixés `20261207B`. Il ne modifie ni les pixels, ni le jeu, ni les manifestes, ni les rapports précédents.', '']
(DOCS/'SCENE_COVERAGE_CONTINUATION_20261207B.json').write_text(json.dumps(compact,ensure_ascii=False,indent=2)+'\n')
(DOCS/'SCENE_COVERAGE_CONTINUATION_20261207B.md').write_text('\n'.join(lines))
print(json.dumps({key:summary[key] for key in ['pngFilesPresent','sourceReadyPngCount','newPngIds',
    'drawnSequencesSourceAndNativeChecked','drawnFramesSourceAndNativeChecked','newlyRepresentedCandidateIds',
    'remainingUnrepresentedCandidateIds']},ensure_ascii=False,indent=2))
