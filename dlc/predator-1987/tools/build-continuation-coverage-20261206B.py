"""Inspect the current film DLC; write only the second 2026-12-06 coverage pair (B).

Adapted from build-continuation-coverage.py. Historical reports stay immutable.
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
BASELINE = 'SCENE_COVERAGE_CONTINUATION_20261206.json'
HISTORY = ['FILM_SCENE_AUDIT_20261205.md', 'FILM_SCENE_AUDIT_20261205.json',
           'SCENE_COVERAGE_20261205.md', 'SCENE_COVERAGE_20261205.json',
           'SCENE_COVERAGE_CONTINUATION_20261205.md', 'SCENE_COVERAGE_CONTINUATION_20261205.json',
           'SCENE_COVERAGE_CONTINUATION_20261206.md', BASELINE,
           'DELIVERY_CONTINUATION_20261206.md']
SOURCES = ['src/art-runtime.mjs', 'src/art-manifest.json', 'src/art-sequences.json', 'src/game-data.json',
           'src/browser-engine.js']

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
  actorProjection:(x,lane,scale)=>({x:x-S.camera,y:555-20*scale,feet:lane===1?550:575,scale:scale*(lane===1?.86:1)}),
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
 runInNewContext(cabinSource+'\n'+characterSource+'\n'+actorSource+'\n'+drawAdapters+'\ndrawActors();',context,{timeout:1000});
 context.inspectEffects=true;context.currentKind=null;
 runInNewContext(effectsSource+'\ndrawEffects();',context,{timeout:1000});
 return {records,failedAttempts:[...new Set(failed)],omitted:cap===null?[]:(ch.companions||[]).slice(cap)};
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
 const location=data.locations.find(l=>l.id===ch.location),plan=Art.sceneArtPlan(location,ch,{stepIndex:i,...state,hasAsset:id=>!!bank().get(id)});
 const a=actors(ch,camp.actorCampaignId||camp.id,i,state);
 return {sourceStateKey:ch.id+':'+i+(id==='default'?'':'@'+id),stateVariant:id,stateParameters:{stepIndex:i,...state},campaignId:camp.id,chapterId:ch.id,chapterTitle:ch.title,locationId:location.id,theme:location.theme,stepIndex:i,step:ch.steps[i],background:plan.background,props:inspectedProps(plan),links:plan.links||[],insertionShot:plan.insertionShot??null,insertionView:plan.insertionView??null,actors:a.records,failedActorSpriteAttempts:a.failedAttempts,omittedCompanions:a.omitted};
}
const steps=[];
for(const camp of campaigns)for(const ch of camp.chapters)for(let i=0;i<ch.steps.length;i++){
 const variants=[{id:'default',state:{}}];
 if((camp.actorCampaignId||camp.id)==='human')variants.push({id:'moving',state:{moving:true,motionDistance:0}});
 if(ch.id==='H01'&&i>=2)for(const stepElapsed of [0.3,1.8,3.3,4.8,6.3,7.8])variants.push({id:'insertion-'+stepElapsed,state:{stepElapsed}});
 if(ch.id==='P06'&&i===1)variants.push({id:'net-captured',state:{netCaptured:true}});
 if(ch.id==='H09'&&i===3)variants.push({id:'net-occupied-late',state:{stepElapsed:9}});
 if(ch.id==='P10')variants.push({id:'thermal-on',state:{thermal:true}});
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
for(const [chapterId,stepIndex,missing] of [['H10',0,['poncho-carried-trio']],['H11',0,['dutch-supporting-poncho-duo']],['H12',0,['dutch-supporting-poncho-duo']],['P09',0,['dutch-supporting-poncho-duo']],['H13',0,(manifest.sequences||[]).filter(s=>s.motion==='swim').map(s=>s.asset)],['H13',1,['dutch-bank-crawl']]]){
 const camp=campaigns.find(c=>c.chapters.some(ch=>ch.id===chapterId)),ch=camp.chapters.find(ch=>ch.id===chapterId);
 const a=actors(ch,camp.actorCampaignId||camp.id,stepIndex,{moving:true},missing);
 fallbacks.push({chapterId,stepIndex,deliberatelyUnavailable:missing,actorDraws:a.records,failedAttempts:a.failedAttempts,note:'Isolated source-only fallback scenario, excluded from normal selection totals.'});
}
const scenePlanFallbacks=[];
for(const [chapterId,stepIndex,elapsed,missing] of [
 ['H01',2,.3,['insertion-pilot-back']],['H01',2,.3,['insertion-cockpit-background']],
 ['H01',2,7.8,['insertion-door-gunner']],['H01',2,7.8,['insertion-door-background']],['H04',0,0,['camp-watchpost']],
 ['H04',0,0,['camp-footbridge']],['H05',1,0,['camp-fire-smoke','camp-wood-debris']]]){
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
assert baseline['summary']['pngFilesPresent'] == 117
assert baseline['summary']['sourceReadyPngCount'] == 115
assert baseline['summary']['candidateRelationCounts']['no_specific_asset'] == 53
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
 2:'Le personnel au sol et un voile bas de rotor complètent l’arrivée. Identité faciale, gestes du guidage, rotation des pales et disposition métrique du terrain restent non validés.',
 3:'Bois, petit empilement de blocs maçonnés et feu bas rejoignent les civils de la scène côtière. Les arrangements complets et faces cachées sont reconstruits ; aucun comportement animé n’est ajouté aux habitants.',
 9:'Un poste bas et une passerelle guidés par les captures remplacent ou complètent les huttes génériques. La passerelle est un décor arrière, sans surface jouable inventée. Aucun modèle précis de jerrican ou contenu de caisse à munitions n’est certifié.',
 10:'Le poste bas, les accessoires de ravitaillement, le feu/fumée et les débris sont raccordés à l’état du camp. Un court insert de salle commune suit la neutralisation et reprend le même objectif. Aucune couchette ou corps d’otage n’est inventé ; destruction et architecture métrique restent partielles.',
 23:'Étincelles et flammes natives sont déclenchées par les événements d’impact de H15/P12. Dutch conserve sa survie canonique. Les effets sont des dessins fixes fondus et déplacés, sans particules dessinées image par image ni impacts filmés exactement.',
 25:'Le panorama du champignon est désormais vu à travers un cadre de pare-brise guidé par635. Flash de détonation et onde de choc restent incomplets ; ne pas assimiler la fumée fixe à une onde animée.',
 6:'Un plan de cockpit et pilote de dos ouvre les quatre plans de cabine assise. Le M134 de porte n’a pas été produit après refus du générateur ; la vue complète de porte reste incomplète. Le dernier plan serre uniquement la tête et les épaules de l’équipier, sans mains ni arme. Le repli cabine est conservé si ce portrait ou son fond manque. Les casques intégrés, sièges et points d’appui sont adaptés, sans gestes parlés, embarquement ou rappel articulé.',
 15:'Le kit existant déclenche un insert facultatif à deux poses dessinées : instrument préparé puis au contact. Le personnage entier, ouverture/rangement du kit, pression des doigts et geste continu ne sont pas réalisés. Le plan340 est exclu comme preuve de soin : il montre Mac et la flasque.',
 18:'Filet entier/occupé/déchiré et Poncho blessé restent des états distincts. Le trio de soutien intervient dans la retraite initiale H10 après cette séquence ; il ne réalise pas l’impact du tronc, la capture animée ou le transport depuis ce premier plan.',
 19:'Le trio Dutch/Poncho/Anna représente la retraite initiale de H10, guidée par le plan442. Les trois contacts restent une pose fixe. Les états de blessure de Dillon, poursuite accroupie, tirs/gestes successifs et couverts exacts ne deviennent pas des animations.',
 20:'Un duo lié montre Dutch soutenant Poncho seul ; Anna reste indépendante en avant, selon les plans469/470/471/478. Le trio initial est réservé à H10. Le remplacement des seuls participants dépend du chargement du PNG, la cible Poncho reste conservée. Pose fixe : marche portée, chute finale, corps à terre et géométrie métrique du ravin restent incomplets.',
 21:'La chute conserve une silhouette fixe déplacée, désormais découpée au niveau de l’eau et raccordée à un patch d’écume. La nage garde quatre cellules dessinées et la sortie une pose basse. Les petits arcs de défaillance suivent le Hunter existant en P10:2. Forme de l’impact, panne temporelle exacte et sortie progressive restent des adaptations non validées1:1.'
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
    if ids and all(assets.get(a,{}).get('filePresent') for a in ids):
        updates[candidate]={'aliasAssetIds':ids,'relation':relation,'remainingWorkFr':note}

for person in ['dutch','dillon','mac','blain','billy','hawkins','poncho']:
    old=next(c for c in candidates if c['candidateId']==person+'_combat')
    additions=[person+'-insertion-seated']
    if person=='dutch': additions += [s['asset'] for s in manifest.get('sequences',[]) if s.get('motion')=='walk' and s.get('baseAsset')=='dutch-combat']
    update(person+'_combat',list(dict.fromkeys(old['aliasAssetIds']+additions)),old['relation'],
           'Tenue de combat et pose assise d’insertion distinctes ; les jambes cachées au cinéma et la projection sont reconstruites. La pose assise reste fixe. '+('Une série de marche dédiée est sélectionnée uniquement pour le costume de combat et les scènes autorisées ; autres tenues/acteurs restent sans cycle.' if person=='dutch' else 'Gestes en cabine et cycles de déplacement de ce personnage restent à dessiner.'))
update('dutch_support_poncho','poncho-carried-trio dutch-supporting-poncho-duo',STATIC,'Deux composites fixes pour deux moments : trio initial Dutch/Anna/Poncho dans H10, puis duo Dutch/Poncho dans H11/H12/P09 avec Anna indépendante. Le duo est celui sélectionné dans la scène historique associée au concept. Contacts et cible conservés ; marche portée et chute non animées.')
update('jungle_hunter_wounded','jungle-hunter hunter-healing-prep hunter-healing-apply',RELATED,'Le Hunter standard reste le corps jouable ; deux inserts en gros plan représentent préparation et contact du soin, sans corps entier blessé ni geste continu.')
update('medical_tools','medical-kit-open hunter-healing-prep hunter-healing-apply',COMPONENT,'Outils dans le kit et instrument tenu dans deux inserts ; objets indépendants, prise complète et rangement restent à produire.')
update('healing_tool','hunter-healing-prep hunter-healing-apply',COMPONENT,'Instrument composite tenu au-dessus puis au contact dans deux poses de soin ; pas de sprite autonome ni d’animation complète.')
update('green_blood','hunter-healing-prep hunter-healing-apply',COMPONENT,'Petite trace jaune-verte peinte dans les inserts de soin ; adaptation non graphique, sans gouttes autonomes ni simulation de fluide.')
swim=[s['asset'] for s in manifest.get('sequences',[]) if s.get('motion')=='swim']
update('dutch_swim',swim,DRAWN,'Série dessinée de nage avec rectangles natifs et contact de surface déclarés, sélectionnée en mouvement et au repos dans H13 étape0. Mouvement et cadence adaptés au jeu ; parties sous l’eau et fidélité 1:1 non certifiées.')

# Lot B: a historical concept receives an alias only when the matching pixels exist.
update('military_ground_crew','military-ground-crew',STATIC,'Personnel au sol attesté en007 ; silhouette de fond adaptée, visage et détail des équipements hors résolution reconstruits. Pas de cycle gestuel.')
update('rotor_dust','rotor-dust',STATIC,'Voile gris bas guidé par008/009, affiché à faible opacité sous le Huey. Un dessin fixe animé par fondu, pas une simulation ni une série de poussière dessinée.')
update('cut_logs','coastal-firewood',STATIC,'Bois au sol guidé par016. Arrangement, faces cachées et projection de jeu reconstruits.')
update('stacked_masonry_blocks','coastal-masonry-blocks',STATIC,'Petit empilement de blocs clairs guidé par016 ; géométrie complète reconstituée.')
update('campfire','coastal-campfire',STATIC,'Feu bas de la scène côtière016 ; état fixe, sans animation dessinée des flammes.')
update('crew_pilot','insertion-pilot-back',STATIC,'Pilote de dos, casque et épaules raccordés au cockpit039. Corps sous le cadrage non produit ; aucun visage inventé comme identité filmée.')
update('door_gunner','insertion-door-gunner',STATIC,'Équipier de porte guidé par059, limité à la tête et aux épaules vues de dos dans un plan serré. Les mains et l’arme restent hors cadrage. Le M134 bloqué n’est pas considéré comme réalisé ; pose fixe et cadrage adapté.')
update('door_m134','insertion-door-minigun',STATIC,'Arme de porte visible en059, répertoriée comme M134 dans le film. Géométrie masquée reconstruite ; aucune animation de tir ou rotation dessinée.')
update('headsets','insertion-pilot-back insertion-door-gunner',COMPONENT,'Casques et écouteurs peints sur les deux membres d’équipage ; pas d’objet autonome ni de geste de réglage.')
update('huey_cockpit','insertion-cockpit-background',STATIC,'Vue de cockpit guidée par039 avec pilote séparé ; perspective et dimensions complètes restent adaptées au jeu.')
update('camp_footbridge','camp-footbridge',STATIC,'Passerelle attestée, reconstruite en vue lisible. Placée comme structure arrière ; aucune surface jouable ni collision ne sont inventées sur son tablier.')
update('wood_bridge','camp-footbridge',RELATED,'Réemploi de la passerelle du même camp pour ses plans d’assaut ; un seul objet, aucune deuxième passerelle artificielle pour doubler le compte.')
update('wood_watchpost','camp-watchpost',RELATED,'Les captures120/170 montrent un poste bas maçonné/tressé et protégé de sacs. Le concept historique de tour en bois reste une approximation ; le sprite n’invente pas une haute tour.')
update('guard_bunker','camp-watchpost',RELATED,'Le poste bas est partagé avec le concept de watchpost : aucune seconde structure inventée. Fondations et faces hors champ sont reconstruites.')
update('camp_barracks_interior','camp-rest-hut-background',RELATED,'Les captures121/141 attestent une salle commune avec table, sans couchettes identifiées. Insert intérieur neutre après l’assaut ; pas de dortoir ou d’otages inventés.')
update('fire_smoke','camp-fire-smoke',STATIC,'Feu et fumée du camp guidés par les captures de l’assaut. Sprite fixe, sans destruction complète ni cycle de fumée dessiné.')
update('wood_debris','camp-wood-debris',STATIC,'Fragments de bois du camp guidés par les captures d’assaut. Un état au sol, sans simulation de destruction.')
update('cloak_electrical_failure','cloak-malfunction-arcs',COMPONENT,'Petit patch électrique bleu-violet guidé par506/507, attaché au Hunter existant dans l’état P10. Un dessin réutilisé ; le scintillement calculé ne constitue pas un cycle dessiné.')
update('water_splash','waterfall-spray',RELATED,'La capture489 atteste mousse et embruns du bassin mais ne sépare pas exactement l’impact de Dutch. Forme de raccord reconstruite, rendue à la fin de la chute ; pas de simulation fluide.')
update('helicopter_cockpit_view','extraction-cockpit-overlay blast-mushroom-background',COMPONENT,'Le cadre de pare-brise guidé par635 se superpose au panorama existant. Vue fixe et cadrage adaptés, sans déplacement aérien filmé 1:1.')
update('spark_impacts','impact-sparks',STATIC,'Étincelles guidées par560, déclenchées par de vrais événements d’impact de H15/P12. Un état fixe et un fondu calculé, pas une animation dessinée de fragments.')
bonfire=next(c for c in candidates if c['candidateId']=='bonfire')
bonfire['remainingWorkFr']='Le grand feu de préparation de l’inventaire historique reste à confirmer : les captures536/542/543 montrent l’allumage et la torche ;556 montre des flammes d’impact. Le nouvel effet night-impact-fire appartient à la chasse, pas à ce concept de préparation.'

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
archived=[{'path':str(p.relative_to(DLC)),'bytes':p.stat().st_size,'sha256':sha(p),'runtimeIntegrated':False,'countedInAssetManifest':False} for p in sorted((DLC/'art-source/archived-studies').glob('*.png'))]
summary={
 'filmSequenceCount':len(scenes),'candidateIdCount':len(candidates),'baselinePngCount':117,'baselineActivePngCount':115,'baselineUnrepresentedConceptCount':53,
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
 'candidateRelationCounts':dict(Counter(c['relation'] for c in candidates)),'candidateCoverageStatusCounts':dict(Counter(c['coverageStatus'] for c in candidates)),'changedCandidateCount':sum(c['changedSinceBaseline'] for c in candidates),
 'drawnSequencesDeclared':len(runtime['motionRoutes']),'drawnSequencesSourceAndNativeChecked':sum(r['sourceAndNativeFramesChecked'] for r in runtime['motionRoutes']),
 'drawnFramesSourceAndNativeChecked':sum(len(r['nativeFrameChecks']) for r in runtime['motionRoutes'] if r['sourceAndNativeFramesChecked']),
 'animatedAssetSequencesBrowserVerifiedByThisReport':0,'humanArtisticValidationCount':sum(a['humanValidated'] for a in inventory),'canonical1to1ValidatedCount':sum(a['canonical1to1Validated'] for a in inventory),'coverageIsCompletionPercentage':False}
after={p:sha(DLC/p) for p in SOURCES};historical=[{'path':p,'sha256':history_before[p],'unchanged':history_before[p]==sha(DOCS/p)} for p in HISTORY]
limitations=[
 'Ce rapport exécute les sélecteurs et branches réelles de rendu dans un contexte instrumenté. Il ne pilote pas le navigateur et ne prouve pas la visibilité à l’écran ou les performances.',
 'Les images sont supposées disponibles après leur vérification locale ; les appels sont enregistrés avant le culling de caméra. Des variantes de fichiers indisponibles sont inspectées séparément et exclues des totaux normaux.',
 'Les deux séries dessinées candidates possèdent plusieurs dessins et rectangles explicites ; la sélection du moteur est vérifiée. La continuité artistique et la cadence filmée restent à valider dans les captures QA et par un humain.',
 'Le trio porté initial et le duo tardif sont deux poses fixes correspondant à des étapes différentes : H10 pour le trio, H11/H12/P09 avant décès pour le duo, Anna restant alors indépendante. Les deux inserts de soin sont deux états fixes. Un déplacement, miroir ou changement d’état ne constitue pas un cycle continu de marche ou de soin.',
 'Les poses assises, membres hors champ, projection latérale et géométrie des cabines sont reconstruits. Aucun rendu 1:1 canonique n’est certifié.',
 'Les 246 concepts ne sont pas 246 fichiers ; une image peut couvrir plusieurs composants et plusieurs images peuvent être nécessaires pour un concept. Les comptes ne forment pas un pourcentage de complétion.',
 'Les cinématiques sont de courts raccords de jeu : images fixes, trajectoires calculées et deux états de soin. Le montage, la durée et la physique du film ne sont pas reproduits exactement.',
 'L’ancienne image dutch-river peut rester un repli si les nouvelles ressources aquatiques sont indisponibles. Les ressources de repli sont listées séparément de la sélection normale.',
 'Le masque V62 et jungle-hunter sont des sources déjà présentes ; leur réemploi ne fournit pas de nouvelle provenance officielle. Les anciennes sorties bloquées restent inscrites comme sans fichier.',
 'Le plan340 concerne Mac et la flasque au-dessus de Blain ; le complément de références carry-heal corrige son attribution ancienne au soin du Hunter sans réécrire l’audit historique.',
 'La revue chronologique corrige aussi le premier placement du trio dans les scènes tardives :442 justifie le trio initial ;469/470/471 et478 montrent Anna séparée. Le plan480 trop serré ne prouve pas un nouveau contact d’Anna au moment du tir.'
]
legend=copy.deepcopy(baseline['relationLegendFr']);legend[DRAWN]='Série dessinée candidate avec plusieurs cellules natives, sélectionnée dans le moteur ; validation artistique et 1:1 toujours distinctes.'
generation_blocks=copy.deepcopy(baseline['generationBlocks'])
crew_reference=json.loads((DOCS/'VISUAL_REFERENCE_CREW_20261206B.json').read_text())
for blocked in crew_reference.get('generationBlocks',[]):
    item=copy.deepcopy(blocked)
    item['assetId']=item.get('assetId',item.get('id'))
    if item['assetId']=='insertion-door-minigun':item['candidateIds']=['door_m134']
    generation_blocks.append(item)
assert any(b.get('assetId')=='insertion-door-minigun' for b in generation_blocks), 'The blocked M134 attempt must remain explicit.'
coverage={'schemaVersion':2,'id':'predator1987-scene-coverage-continuation-20261206b','film':'Predator (1987)','targetDlcVersion':data['version'],'language':'fr',
 'snapshotLocal':datetime.now(ZoneInfo('Europe/Paris')).isoformat(timespec='seconds'),'timeZone':'Europe/Paris','baselineReport':BASELINE,'sourceAudit':'FILM_SCENE_AUDIT_20261205.json',
 'historicalDocuments':historical,'sourceSnapshots':[{'path':p,'sha256':after[p]} for p in SOURCES],'sourceChangedDuringInspection':[p for p in SOURCES if before[p]!=after[p]],
 'methodFr':'Exécution de sceneArtPlan, drawActors, carriedGroupPlacement, drawCharacterSprite, selectMotionFrame et drawEffects avec un enregistreur de demandes de sprites. États immobiles/mobiles, plans d’insertion à0/0,3/1,8/3,3/4,8/6,3/7,8s, filet, thermique, cinématiques et chaque cellule déclarée inspectés. Cas de repli séparés. Lecture des PNG pour dimensions, SHA-256, alpha et cellules natives. Aucun dessin de pixels ni navigateur dans cet outil.',
 'summary':summary,'generationBlocks':generation_blocks,'archivedStudiesOutsideManifest':archived,'limitationsFr':limitations,'relationLegendFr':legend,
 'assetInventory':inventory,'filmScenes':scenes,'candidateAliases':candidates,'newAssetsOutsideOriginalCandidateAliases':[a for a in new_ids if not any(a in c['aliasAssetIds'] for c in candidates)],
 'chapterStepRouting':steps,'cinematicRouting':cinematics,'motionSequenceRouting':runtime['motionRoutes'],'fallbackSourceInspection':runtime['fallbacks'],'scenePlanFallbackInspection':runtime['scenePlanFallbacks'],'sceneReviews':reviews,
 'carryStateRouting':[{'stepKey':s['sourceStateKey'],'chapterId':s['chapterId'],'stepIndex':s['stepIndex'],
   'groupAssetIds':[a for r in s['actors'] if r['role']=='linked-group' for a in r['assetIds']],
   'independentActorKinds':[r['kind'] for r in s['actors'] if r['role']!='linked-group'],
   'annaRenderedIndependently':any(r['kind']=='anna' and r['role']!='linked-group' for r in s['actors'])}
   for s in steps if s['chapterId'] in ['H10','H11','H12','P09'] and s['stateVariant']=='default'],
 'actorInspection':{'companionCapObserved':runtime['companionCap'],'sourceFunctionsExecuted':['drawActors','carriedGroupPlacement','drawCharacterSprite','selectMotionFrame','drawEffects'],'noteFr':'Vie déduite des étapes canoniques ; données de projection simplifiées, aucune validation de collisions ou de rendu à l’écran.'}}
assert len(candidates)==246 and sum(summary['candidateRelationCounts'].values())==246
assert all(x['unchanged'] for x in historical)
assert not coverage['sourceChangedDuringInspection'],coverage['sourceChangedDuringInspection']

short={STATIC:'PNG fixe dédié',RELATED:'Substitut partiel',COMPONENT:'Composant peint',DRAWN:'Série dessinée candidate','procedural_placeholder':'Procédural partiel','no_specific_asset':'Pas de ressource spécifique'}
lines=['# Predator (1987) — couverture de la continuation du 6 décembre 2026 — lot B','',f"**Instantané : {coverage['snapshotLocal']} — Europe/Paris.**",'',
 f"Le lot contient **{summary['pngFilesPresent']} PNG indexés**, dont **{len(new_ids)} nouveaux** depuis les 117 fichiers de candidate.5. **{summary['sourceReadyPngCount']}** sont actifs et conformes au manifeste ; **{len(all_selected)}** sont sélectionnés dans les états normaux inspectés. Les ressources de repli sont comptées à part. **Aucune validation artistique humaine ou fidélité 1:1 n’est déclarée.**",'',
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
 '## Les 26 séquences','','| Séquence | Chapitres et cinématiques | Ajouts depuis candidate.5 | État et limites |','|---|---|---|---|']
for sc in scenes:
    where=codes(sc['chapterIds'])+(' ; '+codes(sc['cinematicIds']) if sc['cinematicIds'] else '')
    lines.append(f"| {sc['sequenceNumber']:02}. {cell(sc['titleFr'])} | {where} | {codes(sc['newlySelectedAssetIds'])} | **{sc['implementationExtent']}** — {cell(sc['remainingWorkFr'])} |")
lines+=['','## Concepts sans pourcentage de complétion','','Les 246 concepts sont conservés. Les catégories qualifient leur relation aux fichiers et aux états ; elles ne mesurent pas un pourcentage de fidélité.','','| Relation | Candidate.5 | Maintenant |','|---|---:|---:|']
for key in legend:lines.append(f"| {short[key]} | {baseline['summary']['candidateRelationCounts'].get(key,0)} | {summary['candidateRelationCounts'].get(key,0)} |")
lines+=['','### Correspondances modifiées','','| Concept | Fichiers | Relation et travail restant |','|---|---|---|']
for c in candidates:
    if c['changedSinceBaseline']:lines.append(f"| `{c['candidateId']}` | {codes(c['aliasAssetIds'])} | {short[c['relation']]} — {cell(c['remainingWorkFr'])} |")
lines+=['','### Hors alias originels','',codes(coverage['newAssetsOutsideOriginalCandidateAliases'])+'.','',
 'La chute, la sortie de rive ou un état de soin peuvent ajouter des fichiers utiles sans créer artificiellement de nouveaux concepts dans les 246 identifiants historiques. Un objet d’une autre scène ne clôt pas un concept homonyme.','','## Limites','',*['- '+s for s in limitations],'',
 '## Sources et conservation','','| Source exécutée | SHA-256 |','|---|---|',*[f"| `{p}` | `{after[p]}` |" for p in SOURCES],'',
 '### Rapports historiques préservés','','| Document | SHA-256 inchangé |','|---|---|',*[f"| [{x['path']}]({x['path']}) | `{x['sha256']}` |" for x in historical],'',
 'Les anciennes générations bloquées restent décrites dans le JSON et le [registre du 5 décembre](GENERATION_BLOCKS_CONTINUATION_20261205.json). Elles ne sont pas comptées comme sorties réussies.','','## Données détaillées','',
 '- [Rapport JSON : inventaire, états, cinématiques, cellules et replis](SCENE_COVERAGE_CONTINUATION_20261206B.json).',
 '- [Références du soutien de Poncho et du soin](VISUAL_REFERENCE_CONTINUATION_20261206-carry-heal.md).',
 '- [Base de comparaison candidate.5](SCENE_COVERAGE_CONTINUATION_20261206.md).','',
 'Reproduction : `python3 dlc/predator-1987/tools/build-continuation-coverage-20261206B.py` (Python/Pillow et Node). Cet outil ne modifie que les deux rapports du lot B du 6 décembre ; aucun PNG, code de jeu, manifeste ou historique ne change.','']
out_json=DOCS/'SCENE_COVERAGE_CONTINUATION_20261206B.json';out_md=DOCS/'SCENE_COVERAGE_CONTINUATION_20261206B.md'
out_json.write_text(json.dumps(coverage,indent=2,ensure_ascii=False)+'\n');out_md.write_text('\n'.join(lines))
print(json.dumps({'files':[out_md.name,out_json.name],'summary':summary},indent=2,ensure_ascii=False))
