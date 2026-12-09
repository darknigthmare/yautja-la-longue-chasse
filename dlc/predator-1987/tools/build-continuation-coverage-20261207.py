"""Inspect the current film DLC; write only the 2026-12-07 coverage pair.

Adapted from build-continuation-coverage-20261206B.py; never execute that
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
BASELINE = 'SCENE_COVERAGE_CONTINUATION_20261206B.json'
HISTORY = ['FILM_SCENE_AUDIT_20261205.md', 'FILM_SCENE_AUDIT_20261205.json',
           'SCENE_COVERAGE_20261205.md', 'SCENE_COVERAGE_20261205.json',
           'SCENE_COVERAGE_CONTINUATION_20261205.md', 'SCENE_COVERAGE_CONTINUATION_20261205.json',
           'SCENE_COVERAGE_CONTINUATION_20261206.md', 'SCENE_COVERAGE_CONTINUATION_20261206.json',
           'DELIVERY_CONTINUATION_20261206.md', 'SCENE_COVERAGE_CONTINUATION_20261206B.md', BASELINE,
           'DELIVERY_CONTINUATION_20261206B.md']
SOURCES = ['src/art-runtime.mjs', 'src/art-manifest.json', 'src/art-sequences.json', 'src/game-data.json',
           'src/browser-engine.js']
EXPECTED_NEW_IDS = {
    'barrage-smoke-puff', 'barrage-smoke-haze', 'barrage-cut-palm',
    'barrage-aftermath-background', 'recon-photographs', 'briefing-hanging-cable',
    'camp-storage-crates-stack', 'anna-gathered-vines', 'dutch-duel-wet',
    'dutch-root-crawl', 'dutch-final-run',
}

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
const effectsSource=source('function drawEffects(){','function drawThermalOverlay(');
const barrageSource=source('function emitBarrageShot(','function primaryAttack()');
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
 const S={review:false,chapter:ch,stepIndex,campaignId,targets,enemies,x:150,lane:0,facing:1,camera:0,thermal:false,cloak:false,cinematic:null,stepElapsed:0,moving:false,motionDistance:0,effects:[],...state};
 const SPRITES=bank(missing),ctx=context2d();
 const context={S,Art,SPRITES,artManifest:manifest,ctx,canvas:{width:1280,height:720},chapter:()=>ch,worldX:x=>x-S.camera,
  sprite(id,x,y,height,options={}){
   if(!SPRITES.get(id)){failed.push(id);return false;}
   const groupKind={'poncho-carried-trio':'poncho-support-trio','dutch-supporting-poncho-duo':'poncho-support-duo'}[id];
   const kind=groupKind||context.currentKind||id;
   records.push({kind,role:context.inspectEffects?'event-effect':groupKind?'linked-group':kind===ch.playable?'player':kind==='rifle'?'enemy':ch.observers?.some(o=>o.id===kind)?'observer':targetIds.includes(kind)?'target':'companion-or-fixed-actor',
    assetIds:[id],position:{x,y,height},sequence:options.sequence||null,frameIndex:options.frameIndex??null,sourceRect:options.sourceRect||null,anchor:options.anchor||null,referenceHeight:options.referenceHeight||null,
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
 if(['H15','P12'].includes(ch.id)&&i<3){
  variants.push({id:'event-blast',state:{effects:[{x:900,type:'blast',t:.3}]}});
  variants.push({id:'event-plasma-hit',state:{effects:[{x:900,type:'plasmaHit',t:.25}]}});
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
 const first=steps.find(s=>s.actors.some(a=>a.sequence===sequence.id));
 const samples=[];
 if(first){const camp=campaigns.find(c=>c.id===first.campaignId),ch=camp.chapters.find(c=>c.id===first.chapterId);
  for(let i=0;i<(sequence.frames||[]).length;i++){
   const distance=(i+.25)*sequence.stridePixels/sequence.frames.length;
   const a=actors(ch,camp.actorCampaignId||camp.id,first.stepIndex,{moving:true,motionDistance:distance});
   samples.push({distance,expectedFrameIndex:i,draws:a.records.filter(r=>r.sequence===sequence.id)});
  }
 }
 motionRoutes.push({sequence:sequence.id,asset:sequence.asset,motion:sequence.motion,baseAsset:sequence.baseAsset,declared:sequence,chapterIds:steps.filter(s=>s.actors.some(a=>a.sequence===sequence.id)).map(s=>s.chapterId).filter((x,i,a)=>a.indexOf(x)===i),sampleChapterId:first?.chapterId||null,sampleStepIndex:first?.stepIndex??null,samples,allFramesReachable:!!first&&samples.every(s=>s.draws.some(d=>d.frameIndex===s.expectedFrameIndex))});
}
const fallbacks=[];
for(const [chapterId,stepIndex,missing,state={}] of [['H10',0,['poncho-carried-trio']],['H11',0,['dutch-supporting-poncho-duo']],['H12',0,['dutch-supporting-poncho-duo']],['P09',0,['dutch-supporting-poncho-duo']],['H13',0,(manifest.sequences||[]).filter(s=>s.motion==='swim').map(s=>s.asset)],['H13',1,['dutch-bank-crawl']],['H09',1,['anna-gathered-vines']],['H15',2,['dutch-duel-wet']],['H15',3,['dutch-root-crawl'],{x:1550}],['H15',4,['dutch-final-run'],{moving:true,motionDistance:80}]]){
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
assert baseline['summary']['pngFilesPresent'] == 139
assert baseline['summary']['sourceReadyPngCount'] == 137
assert baseline['summary']['candidateRelationCounts']['no_specific_asset'] == 33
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
 5:'Les tirages aériens de la capture 023 sont ajoutés sur la table et un câble fin de la capture 010 est raccordé au haut du poste de commandement. Les photos restent une interprétation fixe ; géographie détaillée, lecture des documents et échanges animés ne sont pas validés.',
 10:'Des caisses olive empilées guidées par la capture 173 complètent le stockage du camp. Leur contenu n’est pas identifiable : elles ne constituent pas une preuve de boîtes de munitions. Architecture, rangement complet et destruction animée restent partiels.',
 14:'Le fond de forêt après le barrage, une palme brisée et un voile résiduel remplacent la végétation intacte dans les états d’après-tirs de H08/P05. Un panache court est demandé par les vrais helpers de tir inspectés. Ces images fixes ne réalisent ni rupture animée des troncs, ni douilles ou éclats en vol, ni reconstitution exacte du montage.',
 17:'Une pose fixe d’Anna portant une gerbe de lianes, guidée par la capture 399, complète la préparation de jour. Les lianes tenues ne prouvent ni nœud, ni attache réalisée, ni corde de la scène des hommes retrouvés. Construction complète et mécanisme du filet restent partiels.',
 24:'Dutch dispose d’une garde debout au torse partiellement lavé et d’une pose basse réservée à l’abri de racines. Les plans 595/602/610 guident les parties visibles ; membres cachés, posture complète et raccord spatial sont adaptés. Ce sont deux états fixes : coups, ramper articulé, chute et réactions ne deviennent pas des cycles dessinés.',
 25:'Une pose fixe de fuite de Dutch guidée par la capture 632 est sélectionnée pendant son déplacement final. La vue du champignon conserve le cadre de pare-brise existant. Course articulée, flash de détonation et onde de choc restent incomplets ; aucune animation de fuite image par image n’est déclarée.',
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
    elif n==23: chosen=[s for s in chosen if s['stepIndex']<3]
    elif n==24: chosen=[s for s in chosen if s['stepIndex'] in ([2,3] if s['chapterId']=='H15' else [2,3,4])]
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

# Only this dated batch receives new aliases; historical correspondences are inherited.
update('recon_photographs','recon-photographs',STATIC,'Tirages aériens à bord noir attestés dans le briefing par la capture 023, posés sur la table. Contenu fin, faces masquées et projection sont reconstruits ; image fixe sans lecture ni manipulation animée.')
update('hanging_cables','briefing-hanging-cable',STATIC,'Câble sombre fin attesté dans le haut du poste de commandement de la capture 010. Il appartient au briefing, pas à l’épave. Matériau, longueur complète et fixations hors champ restent interprétés.')
update('smoke_plumes','barrage-smoke-puff barrage-smoke-haze',STATIC,'Panache court guidé par 301/304 et voile résiduel guidé par 309/312. Deux dessins fixes raccordés aux tirs et à l’après-barrage ; aucun cycle dessiné de fumée ni simulation de fluide.')
update('cut_foliage','barrage-cut-palm barrage-aftermath-background',STATIC,'Palme endommagée autonome et fond de forêt abîmée guidés par 309/312 et le contexte 297. Silhouettes complètes, sol praticable et distances sont reconstruits ; aucune rupture de tronc animée ni physique de débris.')
update('anna_observe','anna anna-gathered-vines',RELATED,'La silhouette neutre et une pose portant une gerbe de lianes couvrent deux états de préparation. La capture 399 guide le portage, sans prouver une attache ou un cycle d’observation. Les lianes ne sont pas les rope_bindings de la scène des hommes retrouvés.')
update('dutch_injured','dutch-duel-wet dutch-root-crawl',STATIC,'Deux poses fixes du duel : garde debout au torse partiellement lavé et posture basse près des racines, d’après 595/602/610. Corps complet et articulations masquées reconstruits ; la boue demeure plus abondante que dans certains plans. Mêlée et ramper animés restent à faire.')
update('dutch_run','dutch-final-run',STATIC,'Pose fixe de fuite guidée par la capture sombre 632 avec les références de costume 595/610. Foulée complète et parties masquées sont reconstruites ; déplacer le PNG ne constitue pas un cycle de course dessiné.')

# Similar material does not close a different film object or another scene.
for candidate,note in [
 ('ammo_boxes','Les contenants olive de la capture 173 sont ajoutés comme camp-storage-crates-stack, mais leur contenu reste inconnu. Ils ne constituent pas une preuve de boîtes de munitions.'),
 ('rope_bindings','Ce concept appartient à la découverte des hommes retrouvés, p87_07_previous_team. Les lianes portées par Anna dans la préparation du filet, capture 399, ne prouvent pas ces attaches et ne ferment pas ce manque.')
]:
    next(c for c in candidates if c['candidateId']==candidate)['remainingWorkFr']=note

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
after={p:sha(DLC/p) for p in SOURCES};historical=[{'path':p,'sha256':history_before[p],'unchanged':history_before[p]==sha(DOCS/p)} for p in HISTORY]
limitations=copy.deepcopy(baseline['limitationsFr'])+\
['Les onze ajouts du 7 décembre sont des fichiers statiques. Les poses de Dutch debout, au sol et en fuite ne constituent pas trois cycles d’animation ; les deux séries dessinées déjà présentes restent comptées séparément.', 'Le panache du barrage est inspecté après exécution des helpers réels emitBarrageShot et updateBarrage. La projection réelle est exécutée au sol et en canopée avec des positions d’état synthétiques ; l’enregistrement des appels ne prouve pas le raccord visuel au canon en navigateur.', 'Le câble suspendu de cette livraison appartient au poste de commandement du briefing. Il ne valide pas les câbles de l’épave, un autre objet ou une autre scène.', 'Les caisses olive du camp ont un contenu inconnu. Les lianes qu’Anna porte ne constituent pas une attache réalisée et ne correspondent pas aux liens de la scène des hommes retrouvés.']
legend=copy.deepcopy(baseline['relationLegendFr']);legend[DRAWN]='Série dessinée candidate avec plusieurs cellules natives, sélectionnée dans le moteur ; validation artistique et 1:1 toujours distinctes.'
generation_blocks=copy.deepcopy(baseline['generationBlocks'])
assert any(b.get('assetId')=='insertion-door-minigun' for b in generation_blocks), 'The blocked M134 attempt must remain explicit.'
coverage={'schemaVersion':2,'id':'predator1987-scene-coverage-continuation-20261207','film':'Predator (1987)','targetDlcVersion':data['version'],'language':'fr',
 'snapshotLocal':datetime.now(ZoneInfo('Europe/Paris')).isoformat(timespec='seconds'),'timeZone':'Europe/Paris','baselineReport':BASELINE,'sourceAudit':'FILM_SCENE_AUDIT_20261205.json',
 'historicalDocuments':historical,'sourceSnapshots':[{'path':p,'sha256':after[p]} for p in SOURCES],'sourceChangedDuringInspection':[p for p in SOURCES if before[p]!=after[p]],
 'methodFr':'Exécution de sceneArtPlan, drawActors, carriedGroupPlacement, drawCharacterSprite, selectMotionFrame, actorProjection, canopySurfaceY, emitBarrageShot, updateBarrage et drawEffects avec un enregistreur de demandes de sprites. États immobiles/mobiles, insertion, filet, thermique, tirs de barrage, entrée/sortie de l’abri final, cinématiques et chaque cellule déclarée inspectés. Cas de repli séparés. Lecture des PNG pour dimensions, SHA-256, alpha et cellules natives. Aucun dessin de pixels ni navigateur dans cet outil.',
 'builder':{'path':'tools/build-continuation-coverage-20261207.py','sha256':sha(Path(__file__))},
 'batchAssetIds':new_ids,'newlyRepresentedCandidateIds':newly_represented,
 'summary':summary,'generationBlocks':generation_blocks,'archivedStudiesOutsideManifest':archived,'limitationsFr':limitations,'relationLegendFr':legend,
 'assetInventory':inventory,'filmScenes':scenes,'candidateAliases':candidates,'newAssetsOutsideOriginalCandidateAliases':[a for a in new_ids if not any(a in c['aliasAssetIds'] for c in candidates)],
 'chapterStepRouting':steps,'cinematicRouting':cinematics,'motionSequenceRouting':runtime['motionRoutes'],'fallbackSourceInspection':runtime['fallbacks'],'scenePlanFallbackInspection':runtime['scenePlanFallbacks'],'sceneReviews':reviews,
 'carryStateRouting':[{'stepKey':s['sourceStateKey'],'chapterId':s['chapterId'],'stepIndex':s['stepIndex'],
   'groupAssetIds':[a for r in s['actors'] if r['role']=='linked-group' for a in r['assetIds']],
   'independentActorKinds':[r['kind'] for r in s['actors'] if r['role']!='linked-group'],
   'annaRenderedIndependently':any(r['kind']=='anna' and r['role']!='linked-group' for r in s['actors'])}
   for s in steps if s['chapterId'] in ['H10','H11','H12','P09'] and s['stateVariant']=='default'],
 'actorInspection':{'companionCapObserved':runtime['companionCap'],'sourceFunctionsExecuted':['drawActors','carriedGroupPlacement','drawCharacterSprite','selectMotionFrame','actorProjection','canopySurfaceY','emitBarrageShot','updateBarrage','drawEffects'],'noteFr':'Vie déduite des étapes canoniques ; projection réelle et positions d’état synthétiques, aucune validation de collisions ou de rendu à l’écran.'}}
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
assert set(newly_represented)=={'recon_photographs','hanging_cables','smoke_plumes','cut_foliage'}, newly_represented
assert all(c['selectedInAssociatedSceneAssetIds'] for c in candidates if c['candidateId'] in newly_represented)
assert summary['candidateRelationCounts']['no_specific_asset']==len(baseline_unrepresented)-len(newly_represented)+len(newly_unrepresented)
assert not summary['humanArtisticValidationCount'] and not summary['canonical1to1ValidatedCount']

short={STATIC:'PNG fixe dédié',RELATED:'Substitut partiel',COMPONENT:'Composant peint',DRAWN:'Série dessinée candidate','procedural_placeholder':'Procédural partiel','no_specific_asset':'Pas de ressource spécifique'}
lines=['# Predator (1987) — couverture de la continuation du 7 décembre 2026','',f"**Instantané : {coverage['snapshotLocal']} — Europe/Paris.**",'',
 f"Le lot contient **{summary['pngFilesPresent']} PNG indexés**, dont **{len(new_ids)} nouveaux** depuis les {summary['baselinePngCount']} fichiers de candidate.6. **{summary['sourceReadyPngCount']}** sont actifs et conformes au manifeste ; **{len(all_selected)}** sont sélectionnés dans les états normaux inspectés. Les ressources de repli sont comptées à part. **Aucune validation artistique humaine ou fidélité 1:1 n’est déclarée.**",'',
 f"Le contrôle porte sur {summary['chapterCountIncludingArrival']} chapitres, {summary['chapterStepCountInspected']} étapes et {len(steps)} variantes d’état, {summary['cinematicDefinitionCount']} cinématiques/{summary['cinematicTriggerCount']} déclencheurs/{len(cinematics)} échantillons, ainsi que {len(reviews)} panoramas de revue. Il exécute les branches de source et contrôle les fichiers ; les preuves navigateur restent séparées.",'',
 '## Contrôles des fichiers et raccords','','| Contrôle | Résultat |','|---|---|']
for key,label in [('unmanifestedFileIds','PNG sans manifeste'),('hashMismatchIds','Empreintes non conformes'),('dimensionMismatchIds','Dimensions non conformes'),('newPngIdsWithoutProvenance','Nouveaux PNG sans provenance'),('requestedUnavailableOrBlockedIds','Ressources demandées indisponibles'),('galleryOnlyIds','Galerie uniquement'),('fallbackOnlySourceIds','Repli uniquement dans les cas inspectés'),('fileIdsNotSelectedInAnyPlayableSource','Non sélectionnés dans les états normaux')]:
    lines.append(f"| {label} | {codes(summary[key])} |")
lines+=['','## Nouveaux PNG','','| Ressource et provenance | Dimensions | Sélection normale | Limites |','|---|---|---|---|']
for aid in new_ids:
    a=assets[aid];where=codes(a['selectedChapterIds'])
    if a['selectedCinematicIds']:where+=' ; cinématique '+codes(a['selectedCinematicIds'])
    if a['runtimeUsage']=='gallery-only':where='Galerie uniquement'
    elif not a['sourceReady']:where='Ressource/manifeste incomplet'
    lines.append(f"| [{aid}](../assets/{aid}.png) · [provenance](../art-source/{aid}.json) | {a['width']} × {a['height']} {a['mode']} | {where} | {cell(' '.join(dict.fromkeys(a['fidelityNotes'])))} |")
lines+=['','## Raccords du 7 décembre','','Les états ci-dessous sont produits par le sélecteur réel et les fonctions de rendu instrumentées. Les effets de barrage proviennent des helpers d’émission exécutés dans cet inspecteur ; les preuves de placement visuel restent celles de la QA navigateur.','','| État | Nouvelles ressources sélectionnées | Émission de tir exécutée |','|---|---|---|']
for state in steps:
    selected=sorted(set(new_ids)&set(state['sourceReadyAssetIds']))
    if selected and (state['stateVariant']=='default' or state.get('eventSourceExecuted') or state['stateVariant'] in ['crawl-inside-shelter','wet-outside-shelter','final-running']):
        lines.append(f"| `{state['sourceStateKey']}` | {codes(selected)} | {codes(state.get('eventSourceExecuted',[]))} |")
lines+=['','## Chronologie du soutien de Poncho','','Le trio initial est réservé à H10. Aux passages tardifs, le duo remplace Dutch et Poncho pendant qu’Anna reste indépendante. Les lignes ci-dessous proviennent des appels réels au sélecteur d’acteurs exécutés avec les PNG disponibles.','','| État | Composite sélectionné | Acteurs indépendants | Anna indépendante |','|---|---|---|---|']
for state in coverage['carryStateRouting']:
    lines.append(f"| `{state['stepKey']}` | {codes(state['groupAssetIds'])} | {codes(state['independentActorKinds'])} | {state['annaRenderedIndependently']} |")
lines+=['','Les cas de ressource manquante sont séparés dans le JSON : absence du trio H10 ou du duo H11/H12/P09. Les silhouettes indépendantes prennent alors le relais ; ces variantes ne gonflent pas la sélection normale.','','## Plans de cabine et séries dessinées','','### Montage de l’insertion','','| Temps du pas H01:2 | Plan | Ressources sélectionnées |','|---|---:|---|']
for sample in summary['insertionMontageSamples']:
    lines.append(f"| {sample['elapsed']} s | {sample.get('view') or sample['shot']} · {sample['shot']} | {codes(sample['assets'])} |")
lines+=['','Le montage combine deux portraits fixes de casque et épaules avec les quatre plans centraux des sept membres assis de l’escouade. Aucun geste de dialogue, mouvement des mains, embarquement ou déplacement articulé ne résulte de ces plans.','','### Cellules de mouvement','','| Série | Ressource | Cellules | Toutes atteintes par le rendu source | Chapitres |','|---|---|---:|---|---|']
for route in runtime['motionRoutes']:
    lines.append(f"| `{route['sequence']}` | `{route['asset']}` | {len(route['nativeFrameChecks'])} | {route['sourceAndNativeFramesChecked']} | {codes(route['chapterIds'])} |")
lines += ['',f"**{summary['drawnSequencesSourceAndNativeChecked']} séries / {summary['drawnFramesSourceAndNativeChecked']} dessins** ont leurs rectangles, pixels visibles, ancres et sélection de source inspectés. Cela établit l’existence de dessins distincts et leur utilisation déclarée ; la fluidité artistique, le contact au sol/eau à l’écran et la performance demandent la revue navigateur. L’arrêt et la reprise sont des règles du moteur, pas une preuve de cadence exacte du film.",'',
 '## Les 26 séquences','','| Séquence | Chapitres et cinématiques | Ajouts depuis candidate.6 | État et limites |','|---|---|---|---|']
for sc in scenes:
    where=codes(sc['chapterIds'])+(' ; '+codes(sc['cinematicIds']) if sc['cinematicIds'] else '')
    lines.append(f"| {sc['sequenceNumber']:02}. {cell(sc['titleFr'])} | {where} | {codes(sc['newlySelectedAssetIds'])} | **{sc['implementationExtent']}** — {cell(sc['remainingWorkFr'])} |")
lines+=['','## Concepts sans pourcentage de complétion','','Les 246 concepts sont conservés. Les catégories qualifient leur relation aux fichiers et aux états ; elles ne mesurent pas un pourcentage de fidélité.','','| Relation | Candidate.6 | Maintenant |','|---|---:|---:|']
for key in legend:lines.append(f"| {short[key]} | {baseline['summary']['candidateRelationCounts'].get(key,0)} | {summary['candidateRelationCounts'].get(key,0)} |")
lines+=['',f"Les concepts sans ressource passent de **{len(baseline_unrepresented)}** à **{len(current_unrepresented)}** : **{len(newly_represented)}** concepts deviennent représentés par des ressources prêtes et sélectionnées dans leur scène, et **{len(newly_unrepresented)}** nouveau manque apparaît. Ce calcul compare les identifiants des deux rapports ; le total final n’est pas fixé à l’avance.",'',
 'Concepts nouvellement représentés : '+codes(newly_represented)+'.','',
 'Les photographies et le câble sont rattachés au briefing. Le feuillage et les deux états de fumée sont rattachés au barrage. Les caisses de stockage ne ferment pas `ammo_boxes` ; les lianes portées par Anna ne ferment pas `rope_bindings`. Les poses fixes de Dutch améliorent des concepts déjà représentés.','']
lines+=['','### Correspondances modifiées','','| Concept | Fichiers | Relation et travail restant |','|---|---|---|']
for c in candidates:
    if c['changedSinceBaseline']:lines.append(f"| `{c['candidateId']}` | {codes(c['aliasAssetIds'])} | {short[c['relation']]} — {cell(c['remainingWorkFr'])} |")
lines+=['','### Hors alias originels','',codes(coverage['newAssetsOutsideOriginalCandidateAliases'])+'.','',
 'La chute, la sortie de rive ou un état de soin peuvent ajouter des fichiers utiles sans créer artificiellement de nouveaux concepts dans les 246 identifiants historiques. Un objet d’une autre scène ne clôt pas un concept homonyme.','','## Limites','',*['- '+s for s in limitations],'',
 '## Sources et conservation','','| Source exécutée | SHA-256 |','|---|---|',*[f"| `{p}` | `{after[p]}` |" for p in SOURCES],'',
 '### Rapports historiques préservés','','| Document | SHA-256 inchangé |','|---|---|',*[f"| [{x['path']}]({x['path']}) | `{x['sha256']}` |" for x in historical],'',
 'Les anciennes générations bloquées restent décrites dans le JSON et le [registre du 5 décembre](GENERATION_BLOCKS_CONTINUATION_20261205.json). Elles ne sont pas comptées comme sorties réussies.','','## Données détaillées','',
 '- [Rapport JSON : inventaire, états, cinématiques, cellules et replis](SCENE_COVERAGE_CONTINUATION_20261207.json).',
 '- [Références de la végétation et des fumées du barrage](VISUAL_REFERENCE_BARRAGE_20261207.md).',
 '- [Base de comparaison candidate.6](SCENE_COVERAGE_CONTINUATION_20261206B.md).','',
 'Reproduction : `python3 dlc/predator-1987/tools/build-continuation-coverage-20261207.py` (Python/Pillow et Node). Cet outil ne modifie que les deux rapports du 7 décembre ; aucun PNG, code de jeu, manifeste ou historique ne change.','']
out_json=DOCS/'SCENE_COVERAGE_CONTINUATION_20261207.json';out_md=DOCS/'SCENE_COVERAGE_CONTINUATION_20261207.md'
out_json.write_text(json.dumps(coverage,indent=2,ensure_ascii=False)+'\n');out_md.write_text('\n'.join(lines))
print(json.dumps({'files':[out_md.name,out_json.name],'summary':summary},indent=2,ensure_ascii=False))
