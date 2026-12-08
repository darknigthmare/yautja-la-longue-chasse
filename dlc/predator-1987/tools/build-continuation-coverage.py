"""Read current assets/selectors and write only the two continuation reports.

This utility does not build, mutate game sources, regenerate art or rewrite the
historical audits. Run after the final PNG/manifest list is confirmed by root.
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
NODE = os.environ.get('PREDATOR_NODE_BINARY', 'node')
NODE_INSPECTOR = r"""
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';
const root=process.argv[1];
const Art=await import(pathToFileURL(root+'/src/art-runtime.mjs'));
const data=JSON.parse(fs.readFileSync(root+'/src/game-data.json','utf8'));
const manifest=JSON.parse(fs.readFileSync(root+'/src/art-manifest.json','utf8'));
const engine=fs.readFileSync(root+'/src/browser-engine.js','utf8');
const capMatch=engine.match(/comps\.slice\(0,\s*(\d+)\)/);
const cap=capMatch?Number(capMatch[1]):null;
const normalized=Art.normalizeArtManifest(manifest);
const byId=new Map(normalized.map(a=>[a.id,a]));
// Execute the current actor draw branch with recording draw functions. No browser,
// world state, source file, image pixel or save is mutated by this source inspection.
const actorStart=engine.indexOf('function drawActors(){');
const actorEnd=engine.indexOf('function drawHuman(',actorStart);
const flightStart=engine.indexOf('function isExtractionCabin()');
const flightEnd=engine.indexOf('function canUseMedicalKit()',flightStart);
if([actorStart,actorEnd,flightStart,flightEnd].some(n=>n<0))throw new Error('Actor/cabin source boundaries changed; update this inspection before reporting coverage.');
const actorSource=engine.slice(actorStart,actorEnd);
const flightSource=engine.slice(flightStart,flightEnd);
function actors(ch,campaignId,stepIndex,state={}){
 const records=[],previous=(ch.steps||[]).slice(0,stepIndex);
 const dead=new Set(previous.filter(s=>['plasmaTarget','meleeTarget'].includes(s.type)&&!s.nonLethal&&!(ch.id==='P12'&&s.target==='dutch')).map(s=>s.target));
 const targetIds=[...(ch.targets||[])];if(ch.boss&&!targetIds.includes(ch.boss))targetIds.push(ch.boss);
 if(campaignId==='predator'&&ch.id==='P12'&&!targetIds.includes('dutch'))targetIds.push('dutch');
 const targets=targetIds.map((id,i)=>({id,kind:id,x:900+i*520,lane:id==='mac'?1:0,alive:!dead.has(id)}));
 const enemies=Array.from({length:ch.enemies||0},(_,i)=>({id:'g'+i,x:620+i*150,lane:0,alive:!previous.some(s=>s.type==='eliminate'&&s.count>=ch.enemies)}));
 const S={review:false,chapter:ch,stepIndex,campaignId,targets,enemies,x:150,lane:0,facing:1,thermal:false,cloak:false,cinematic:null,...state};
 const record=kind=>records.push({kind,role:kind===ch.playable?'player':kind==='rifle'?'enemy':ch.observers?.some(o=>o.id===kind)?'observer':targetIds.includes(kind)?'target':'companion-or-fixed-actor',condition:'Current drawActors source; actor liveness inferred from previously completed steps; thermal vision off',assetIds:Art.characterArtId(kind,{civilian:ch.costume==='civilian',chapterId:ch.id,stepIndex})});
 const context={S,Art,chapter:()=>ch,actorProjection:(x,lane,scale)=>({x,y:555,feet:lane===1?550:575,scale}),drawHuman:(_x,_y,_scale,_color,kind)=>record(kind),drawPredator:()=>record('jungle-hunter')};
 runInNewContext(flightSource+'\n'+actorSource+'\ndrawActors();',context,{timeout:1000});
 return {records,omitted:cap===null?[]:(ch.companions||[]).slice(cap),actorSourceExecuted:true};
}
const steps=[];
const campaigns=[{id:'arrival',actorCampaignId:'human',chapters:data.prologue?.chapters||[]},...data.campaigns];
const inspectedProps=plan=>plan.props.map(p=>({...p,allowedByManifest:Art.mayRenderSceneProp(byId.get(p.asset),p)&&(!p.attachment||Art.mayRenderSceneProp(byId.get(p.attachment.asset),plan.props.find(parent=>parent.asset===p.attachment.asset)||{}))}));
const cinematicDrawStart=engine.indexOf('function drawCinematic(w,h){');
const cinematicDrawEnd=engine.indexOf('function drawMenuBackdrop(',cinematicDrawStart);
function cinematicDrawing(definition,elapsed){
 if(cinematicDrawStart<0||cinematicDrawEnd<0)throw new Error('Cinematic draw source boundaries changed; inspect them before reporting.');
 const calls=[],gradient={addColorStop(){}};
 const ctx=new Proxy({}, {get(target,key){if(key==='createLinearGradient')return ()=>gradient;if(key in target)return target[key];return (...args)=>calls.push({operation:key,arguments:args});},set(target,key,value){target[key]=value;return true;}});
 const context={ctx,canvas:{clientWidth:1280},S:{cinematic:{...definition,elapsed}},drawSceneProps(){}};
 runInNewContext(engine.slice(cinematicDrawStart,cinematicDrawEnd)+'\ndrawCinematic(1280,720);',context,{timeout:1000});
 return calls;
}
for(const camp of campaigns)for(const ch of camp.chapters){
 const location=data.locations.find(l=>l.id===ch.location);
 for(let i=0;i<ch.steps.length;i++){
  const variants=[{id:'default',state:{}}];
  if(ch.id==='P06'&&i===1&&engine.includes('S.netCaptured'))variants.push({id:'net-captured',state:{netCaptured:true}});
  if(ch.id==='H09'&&i===3&&engine.includes('S.netCaptured'))variants.push({id:'net-occupied-late',state:{stepElapsed:9}});
  for(const variant of variants){
   const state={stepIndex:i,...variant.state};
   const plan=Art.sceneArtPlan(location,ch,state);
   const a=actors(ch,camp.actorCampaignId||camp.id,i,variant.state);
   steps.push({sourceStateKey:ch.id+':'+i+(variant.id==='default'?'':'@'+variant.id),stateVariant:variant.id,stateParameters:state,campaignId:camp.id,chapterId:ch.id,chapterTitle:ch.title,locationId:location.id,theme:location.theme,stepIndex:i,step:ch.steps[i],background:plan.background,props:inspectedProps(plan),links:plan.links||[],actors:a.records,omittedCompanions:a.omitted});
  }
 }
}
const cinematics=[];
for(const definition of data.cinematics||[]){
 for(const chapterId of definition.trigger.chapters){
  const camp=campaigns.find(c=>c.chapters.some(ch=>ch.id===chapterId));
  const ch=camp?.chapters.find(ch=>ch.id===chapterId);
  if(!ch)throw new Error('Cinematic trigger references an unknown chapter: '+chapterId);
  const location=data.locations.find(l=>l.id===ch.location);
  const stepIndex=definition.trigger.event==='chapter-complete'?ch.steps.length:definition.trigger.event==='step-complete'?definition.trigger.stepIndex+1:0;
  for(const elapsed of [0,definition.seconds/2,Math.max(0,definition.seconds-.05)]){
   const state={stepIndex,cinematic:definition.id,cinematicElapsed:elapsed};
   const plan=Art.sceneArtPlan(location,ch,state);
   cinematics.push({sourceStateKey:definition.id+':'+chapterId+':'+elapsed,cinematicId:definition.id,definition,campaignId:camp.id,chapterId:ch.id,stepIndex,stateParameters:state,elapsed,background:plan.background,props:inspectedProps(plan),links:plan.links||[],actors:[],actorNote:'The current draw branch exits through drawCinematic before ground actors.',rendererSourceExecuted:true,proceduralDrawCalls:cinematicDrawing(definition,elapsed)});
  }
 }
}
if(cinematics.length&&!engine.includes('if(S.cinematic){drawCinematic(w,h);'))throw new Error('Cinematic actor gating changed; inspect it before reporting.');
const reviews=data.locations.map(l=>({locationId:l.id,name:l.name,theme:l.theme,...Art.sceneArtPlan(l,{id:'REVIEW-'+l.id,location:l.id},{stepIndex:0})}));
console.log(JSON.stringify({steps,cinematics,reviews,normalizedIds:normalized.map(a=>a.id),companionCap:cap,chapters:campaigns.flatMap(c=>c.chapters.map(ch=>({id:ch.id,campaignId:c.id,title:ch.title,location:ch.location,steps:ch.steps})))}));
"""
DOCS = DLC / 'docs'
HISTORY = ['FILM_SCENE_AUDIT_20261205.md', 'FILM_SCENE_AUDIT_20261205.json',
           'SCENE_COVERAGE_20261205.md', 'SCENE_COVERAGE_20261205.json']
SOURCES = ['src/art-runtime.mjs', 'src/art-manifest.json', 'src/game-data.json',
           'src/browser-engine.js']


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def codes(items):
    return ', '.join(f'`{x}`' for x in items) or '—'


def cell(value):
    return str(value).replace('|', '\\|').replace('\n', ' ')


history_before = {p: sha(DOCS / p) for p in HISTORY}
before = {p: sha(DLC / p) for p in SOURCES}
baseline = json.loads((DOCS / 'SCENE_COVERAGE_20261205.json').read_text())
runtime = json.loads(subprocess.check_output([
    NODE, '--input-type=module', '-e', NODE_INSPECTOR, str(DLC)], text=True))
manifest = json.loads((DLC / 'src/art-manifest.json').read_text())
entries = {a['id']: a for a in manifest['assets']}
inventory = []
for aid in sorted(set(entries) | {p.stem for p in (DLC / 'assets').glob('*.png')}):
    entry = entries.get(aid, {})
    relative = entry.get('path', f'assets/{aid}.png')
    path = DLC / relative
    provenance_path = DLC / 'art-source' / f'{aid}.json'
    provenance = json.loads(provenance_path.read_text()) if provenance_path.exists() else {}
    row = {'id': aid, 'path': relative, 'filePresent': path.is_file(),
           'manifestPresent': bool(entry), 'manifestAccepted': aid in runtime['normalizedIds'],
           'provenancePresent': bool(provenance), 'provenance': f'art-source/{aid}.json'}
    if path.is_file():
        with Image.open(path) as im:
            alpha = im.getchannel('A') if 'A' in im.getbands() else None
            row.update({'sha256': sha(path), 'bytes': path.stat().st_size,
                        'width': im.width, 'height': im.height, 'mode': im.mode,
                        'alphaExtrema': list(alpha.getextrema()) if alpha else [255, 255]})
    row.update({'enabled': entry.get('enabled', True), 'kind': entry.get('kind'),
                'runtimeUsage': entry.get('runtimeUsage'), 'status': entry.get('status'),
                'pixelSource': entry.get('pixelSource'), 'framesDeclared': entry.get('frames'),
                'animationStatus': entry.get('animationStatus'), 'bounds': entry.get('bounds'),
                'humanValidated': entry.get('humanValidated', False),
                'canonical1to1Validated': entry.get('canonical1to1Validated', False),
                'manifestSha256': entry.get('sha256'),
                'hashMatches': bool(entry) and row.get('sha256') == entry.get('sha256'),
                'dimensionsMatch': bool(entry) and (row.get('width'), row.get('height')) ==
                    (entry.get('width'), entry.get('height')),
                'fidelityNotes': entry.get('fidelityNotes', provenance.get('limitations', [])),
                'provenanceSha256': sha(provenance_path) if provenance else None,
                'provenanceGenerator': provenance.get('generator'),
                'reusedExistingSource': bool(provenance.get('originalSourcePath')),
                'references': provenance.get('references', []),
                'browserLoadVerifiedByThisReport': False})
    row['sourceReady'] = bool(row['filePresent'] and row['manifestAccepted'] and row['enabled']
                              and row['runtimeUsage'] != 'gallery-only'
                              and row['hashMatches'] and row['dimensionsMatch'])
    inventory.append(row)
assets = {a['id']: a for a in inventory}


def ready(aid):
    return assets.get(aid, {}).get('sourceReady', False)


def inspect_selection(s):
    requested = set([s['background']] if s['background'] else [])
    requested.update(p['asset'] for p in s['props'])
    requested.update(a for actor in s['actors'] for a in actor['assetIds'])
    allowed = requested - {p['asset'] for p in s['props'] if not p['allowedByManifest']}
    s['requestedAssetIds'] = sorted(requested)
    s['sourceReadyAssetIds'] = sorted(a for a in allowed if ready(a))
    s['unavailableOrBlockedAssetIds'] = sorted(requested - set(s['sourceReadyAssetIds']))
    return s


steps = [inspect_selection(s) for s in runtime['steps']]
cinematics = [inspect_selection(s) for s in runtime.get('cinematics', [])]
reviews = []
for r in runtime['reviews']:
    requested = set([r['background']] if r['background'] else [])
    requested.update(p['asset'] for p in r['props'])
    r['requestedAssetIds'] = sorted(requested)
    r['sourceReadyAssetIds'] = sorted(a for a in requested if ready(a))
    reviews.append(r)
for a in inventory:
    a['selectedChapterIds'] = sorted({s['chapterId'] for s in steps if a['id'] in s['sourceReadyAssetIds']})
    a['selectedStepKeys'] = [s['sourceStateKey'] for s in steps if a['id'] in s['sourceReadyAssetIds']]
    a['selectedCinematicIds'] = sorted({s['cinematicId'] for s in cinematics if a['id'] in s['sourceReadyAssetIds']})
    a['selectedCinematicSampleKeys'] = [s['sourceStateKey'] for s in cinematics if a['id'] in s['sourceReadyAssetIds']]
    a['selectedReviewLocationIds'] = sorted({s['locationId'] for s in reviews if a['id'] in s['sourceReadyAssetIds']})

scenes = copy.deepcopy(baseline['filmScenes'])
chapters = {c['id']: c for c in runtime['chapters']}
scene_notes = {
    1: 'Un fond Terre/étoiles et un vaisseau isolé sont raccordés au prologue orbital. La coque est reconstituée depuis des plans flous ; capsule et traînée sont des effets procéduraux, sans sprite de capsule détaillée ni animation dessinée.',
    2: 'Le Bell 212 et la côte ont des sprites candidats ; une barque est indépendante si présente. Rotor, pilotage, embarquement et dimensions métriques de la baie restent à réaliser ou confirmer.',
    4: 'Les tenues civiles et le transfert ont des poses fixes. Un sac indépendant peut accompagner la scène ; marches, gestes, portage et entrée dans la jeep restent incomplets.',
    5: 'Le poste a un fond, une table et une chaise si sélectionnée. Carte, photos, ventilateur et échanges animés restent distincts.',
    6: 'Le vol dispose d’un fond de cabine rouge, puis d’un insert de rappel avec un fond de canopée et une silhouette indépendante. Le déplacement est calculé par le moteur ; équipage assis, mitrailleur de porte, poses articulées et séries dédiées à chaque commando restent absents.',
    8: 'Les plaques de Hopper sont maintenant un prop distinct si sélectionnées ci-dessous. Corps suspendus, réaction et pose d’inspection restent absents ou partiels.',
    9: 'Les jumelles sont un détail dédié de reconnaissance. La pose d’observation, les photographies et la vue exacte du camp depuis la crête restent à compléter.',
    10: 'Pompe, sacs, sacoche, caisses et écran végétal complètent le camp selon les fichiers disponibles. La courroie est une liaison procédurale attachée au pickup et à la pompe ; elle ne fournit pas une transmission simulée. Intérieurs, otages et variantes de figurants restent incomplets.',
    11: 'Une hutte brûlée fixe et un insert de bureau sont disponibles. Les papiers font partie du fond et ne sont pas lisibles ou manipulables. État en flammes, fumées, fouille et comportements thermiques ne sont pas des animations réalisées.',
    14: 'Mac dispose d’une pose de M134 si demandée dans les étapes ci-dessous. Mort de Blain, corps couvert, feu animé et végétation pulvérisée restent à réaliser.',
    15: 'Le kit ouvert est un prop et une interaction de soins facultative raccordés à P05 après l’étape initiale. Il ne reproduit pas toute la séquence filmée de traitement ni une animation de soin.',
    16: 'Un sanglier couché fixe représente l’animal après l’incident. Garde animée, mouvement d’alarme, périmètre et prélèvement du corps restent incomplets.',
    17: 'Le filet collectif reste un prop fixe. La construction au jour, les nœuds, le déclencheur caché et le mécanisme collectif ne sont pas animés. Le piège à pieux final reste un autre objet.',
    18: 'Les états de filet occupé et déchiré, ainsi que Poncho blessé, ajoutent des poses fixes distinctes. La capture et la libération changent d’état dans le moteur ; mouvement des mailles, tronc collectif, impact et soutien physique de Poncho restent incomplets.',
    19: 'Une pose de Dillon blessé peut suivre le plasma. La poursuite accroupie, les tirs/gestes successifs, le laser et les couverts exacts ne deviennent pas des animations.',
    20: 'Le tronc de ravin et Billy défi sont présents ; Poncho blessé ajoute un état fixe. Le soutien par Dutch/Anna, le transport, le corps à terre et la profondeur précise du ravin restent à compléter.',
    22: 'Torche, flèche, lance, rack à pieux et trophées ajoutent des props selon les fichiers réellement disponibles ci-dessous. Arc absent après blocage de génération ; fabrication, liens et poses d’usage restent incomplets.',
    23: 'Les armes improvisées et l’abri rocheux disponibles sont des images fixes. Aucun cycle d’attaque, projectile animé fidèle ou feu/plasma dessiné n’est réalisé par leur présence.',
    24: 'La pose du Hunter démasqué et le contrepoids restent fixes. Un masque V62 existant est réemployé comme prop posé, sans nouvelle génération ; retrait du masque/tubes, mêlée, chute et immobilisation restent incomplets.',
    25: 'Le bracelet ouvert r2 est un prop fixe ; la première sortie est conservée en galerie. Ses glyphes ne constituent pas un décompte animé. Un panorama fixe du champignon suit la fin de H15 ou P12 ; expansion de l’explosion, onde volumétrique et point de vue du cockpit ne sont pas réalisés par ce fond.',
    26: 'Cabine diurne, pilote, Dutch et Anna assis, banquette et fond après explosion complètent l’extraction selon le routage présent. Les parties masquées sont reconstruites ; ces poses ne réalisent pas l’embarquement ou l’envol animés.',
}
for sc in scenes:
    n = sc['sequenceNumber']
    cinematic_id = {1: 'orbital-prologue', 6: 'insertion-rappel', 11: 'camp-office-insert', 25: 'blast-panorama'}.get(n)
    chosen_cinematics = [s for s in cinematics if s['cinematicId'] == cinematic_id]
    if n == 1 and chosen_cinematics:
        sc['implementationExtent'] = 'cinematic-partial'
    if n == 15:
        sc['chapterIds'] = ['P05']
        sc['implementationExtent'] = 'partial'
    chosen = [s for s in steps if s['chapterId'] in sc['chapterIds']]
    if n == 5:
        chosen = [s for s in chosen if s['stepIndex'] == 0]
    elif n == 6:
        chosen = [s for s in chosen if s['stepIndex'] >= 1]
    elif n == 15:
        chosen = [s for s in chosen if s['stepIndex'] >= 1]
    elif n == 16:
        chosen = [s for s in chosen if s['background'] == 'night-jungle-background']
    elif n == 17:
        chosen = [s for s in chosen if s['step']['type'] == 'placeTrap']
    elif n == 18:
        chosen = [s for s in chosen if s['chapterId'] == 'P06' or
                  (s['step']['type'] in ['survive', 'reach'] and s['background'] == 'jungle-background')]
    elif n == 23:
        chosen = [s for s in chosen if s['stepIndex'] < 3]
    elif n == 24:
        chosen = [s for s in chosen if s['stepIndex'] in ([2, 3] if s['chapterId'] == 'H15' else [2, 3, 4])]
    elif n == 25:
        chosen = [s for s in chosen if s['stepIndex'] == len(chapters[s['chapterId']]['steps']) - 1]
    sc['stepKeys'] = [s['sourceStateKey'] for s in chosen]
    sc['cinematicIds'] = sorted({s['cinematicId'] for s in chosen_cinematics})
    sc['cinematicSampleKeys'] = [s['sourceStateKey'] for s in chosen_cinematics]
    selected_states = chosen + chosen_cinematics
    sc['requestedAssetIds'] = sorted({a for s in selected_states for a in s['requestedAssetIds']})
    sc['proceduralLinkIds'] = sorted({link['id'] for s in selected_states for link in s.get('links', [])})
    sc['sourceReadyAssetIds'] = sorted({a for s in selected_states for a in s['sourceReadyAssetIds']})
    sc['unavailableOrBlockedAssetIds'] = sorted(set(sc['requestedAssetIds']) - set(sc['sourceReadyAssetIds']))
    sc['newlySelectedAssetIds'] = sorted(set(sc['sourceReadyAssetIds']) - set(baseline['filmScenes'][n - 1]['sourceReadyAssetIds']))
    if n in scene_notes:
        sc['remainingWorkFr'] = scene_notes[n]
scene_by_id = {s['sceneId']: s for s in scenes}

# Only map a candidate when its actual concept is represented. New final stakes
# do not close the collective trap's tripwire_stakes; extraction is not insertion.
updates = {}


def update(candidate, ids, relation, note):
    ids = ids.split()
    if all(assets.get(a, {}).get('filePresent') for a in ids):
        updates[candidate] = {'aliasAssetIds': ids, 'relation': relation, 'remainingWorkFr': note}


STATIC = 'independent_static_candidate'
RELATED = 'related_static_substitute'
COMPONENT = 'composite_component'
update('water_pump', 'camp-water-pump', STATIC, 'Pompe autonome fixe. Courroie externe dessinée par le moteur à partir des deux ancrages ; faces cachées, rotation, transmission et eau restent à réaliser ou valider.')
update('willys_pickup_pump', 'guerrilla-pickup camp-water-pump', RELATED, 'Pickup et pompe séparés et liaison de courroie procédurale disponibles ; transmission, animation et disposition filmée métrique non validées.')
update('sandbag_emplacement', 'sandbag-barricade', STATIC, 'Barricade fixe guidée par capture ; organisation exacte de tous les sacs et destruction non validées.')
update('camp_palapa_damaged', 'guerrilla-hut-burned', STATIC, 'Hutte abîmée/brûlée fixe dérivée du modèle existant ; dommages hors champ reconstruits.')
update('camp_palapa_burning', 'guerrilla-hut-burned', RELATED, 'État brûlé disponible ; ni flammes ni combustion animée dans cette image.')
update('burned_camp', 'guerrilla-hut-burned', RELATED, 'Une hutte brûlée ne représente pas tout le camp détruit ni sa fumée.')
update('medical_kit_open', 'medical-kit-open', STATIC, 'Kit ouvert fixe. Interaction de soin raccordée ; gestes et fermeture/ouverture animés non réalisés.')
update('medical_tools', 'medical-kit-open', COMPONENT, 'Outils peints dans le kit ; pas de sprites autonomes ni manipulation animée.')
update('healing_tool', 'medical-kit-open', COMPONENT, 'Outil visible dans le plateau ; prise en main, application et état séparé non réalisés.')
update('boar', 'boar', STATIC, 'Sanglier couché fixe après l’incident ; aucun cycle de déplacement.')
update('boar_disturbance', 'boar', RELATED, 'L’animal couché ne réalise pas son mouvement dans le périmètre ni la réaction du groupe.')
update('net_torn', 'trap-net-torn', STATIC, 'Filet déchiré distinct ; occupation du filet, déchirure et transition restent non animées.')
update('net_trap', 'trap-net', STATIC, 'Filet entier fixe ; un état déchiré séparé existe désormais, sans cycle de capture/évasion.')
update('net_ropes', 'trap-net trap-net-torn', COMPONENT, 'Cordages peints dans les deux états de filet, sans composant autonome ni simulation de maille.')
update('fire_torch', 'dutch-torch', STATIC, 'Torche isolée fixe ; feu peint, aucun cycle de flamme ou pose de portage animée.')
update('explosive_arrow', 'dutch-explosive-arrow', STATIC, 'Flèche isolée fixe guidée par capture. Prop extérieur, sans trajectoire/impact animé.')
update('fire_arrow', 'dutch-explosive-arrow', RELATED, 'Flèche éteinte disponible ; variante enflammée et cycle de tir restent distincts.')
update('wood_arrows', 'dutch-explosive-arrow', RELATED, 'Une flèche précise est disponible ; faisceau, autres variantes et fabrication ne sont pas produits.')
update('hunter_trophy_skull', 'hunter-trophy-skulls', STATIC, 'Ensemble de trois crânes proprement exposés ; pose de prise, nettoyage et faces masquées non validées.')
update('wrist_device_open', 'hunter-wristbomb-open-r2', STATIC, 'Bracelet ouvert r2 fixe. Première sortie conservée en galerie en raison du cadrage ; pas de séquence d’ouverture.')
update('red_glyph_countdown', 'hunter-wristbomb-open-r2', COMPONENT, 'Glyphes peints dans le bracelet ; aucune suite de glyphes temporellement exacte ni animation du décompte.')
update('huey_cabin_interior_day', 'helicopter-cabin-background', STATIC, 'Cabine vide reconstruite à partir de trois gros plans finaux. Géométrie complète, sièges et sol ne sont pas attestés 1:1.')
update('pilot', 'extraction-pilot', STATIC, 'Pilote final assis guidé par frame633. Jambes, mains et bottes reconstruites hors champ ; pose fixe.')
update('mac_minigun', 'mac-minigun', STATIC, 'Mac avec M134 dans une pose fixe dédiée. Rotation des canons, recul et tir image par image restent à produire.')
update('poncho_wounded', 'poncho-wounded', STATIC, 'Pose de blessure distincte. Soutien coordonné par Dutch/Anna, déplacement et mort restent des états séparés.')
update('poncho_down', 'poncho-wounded', RELATED, 'Pose blessée disponible ; elle ne réalise pas la chute finale ni un corps mort au sol.')
dillon_wounded_asset = 'dillon-wounded-r2' if assets.get('dillon-wounded-r2', {}).get('filePresent') else 'dillon-wounded'
update('dillon_wounded', dillon_wounded_asset, STATIC, 'Pose blessée distincte après plasma ; transition, mouvement du bras et attaque finale ne sont pas animés.')
update('dillon_last_stand', 'dillon-hunt ' + dillon_wounded_asset, RELATED, 'Deux états fixes disponibles ; dernier tir, mêlée et chute ne sont pas dessinés image par image.')
update('dog_tags', 'dog-tags-hopper', STATIC, 'Plaques distinctes guidées par le gros plan ; marquages secondaires peu lisibles non certifiés.')
update('spear', 'dutch-improvised-spear', STATIC, 'Lance distincte guidée par le plan filmé ; portage, attaque et fabrication restent à animer.')
update('hunter_biomask_detached', 'hunter-biomask-existing-v62', STATIC, 'PNG V62 préexistant réemployé comme masque posé ; reconstruction du projet en vue trois quarts, non extraite de PHG, sans dos/tubes ni retrait animé. La tentative de nouvelle génération est restée bloquée sans sortie.')

# Additional recovered/generated stills. A named part does not close an entire scene.
update('barques_cotieres', 'coastal-rowboat', STATIC, 'Une barque côtière isolée ; flotte complète, flottaison et transport non animés.')
update('duffel_bags', 'duffel-bag', STATIC, 'Un sac de voyage autonome ; gestes de portage, nombre et répartition exacte du film non validés.')
update('slatted_chair', 'command-chair', STATIC, 'Chaise de commandement isolée ; géométrie cachée reconstruite et usage assis non animé.')
update('explosive_satchel', 'camp-satchel', STATIC, 'Prop de sacoche extérieur attaché au plateau du pickup avant assaut ; aucun mécanisme réel ou cycle de manipulation.')
update('wood_crates', 'camp-wood-crate', STATIC, 'Une caisse en bois distincte ; elle ne valide pas toutes les caisses ni leur contenu.')
update('palm_screens', 'camp-palm-screen', STATIC, 'Écran végétal isolé ; une façade partielle ne valide pas tout le bâtiment.')
update('huey_cabin_interior', 'helicopter-insertion-background', STATIC, 'Panorama rouge de l’insertion, distinct de la cabine finale ; autres angles, occupants et géométrie métrique à compléter.')
update('cabin_red_light', 'helicopter-insertion-background', COMPONENT, 'Éclairage rouge peint dans le fond ; lampe autonome et cycle lumineux absents.')
update('dutch_exhausted', 'dutch-extraction-seated', STATIC, 'Dutch assis dans un état fixe d’extraction ; bas du corps reconstitué et aucun cycle d’embarquement.')
update('anna_survivor', 'anna-extraction-seated', STATIC, 'Anna assise dans un état fixe d’extraction ; pose et proportions masquées restent reconstituées.')
update('rock_shelter', 'final-rock-shelter', STATIC, 'Abri rocheux indépendant guidé par référence ; volumes hors champ et collision métrique non validés.')
update('green_blood_leaf', 'green-blood-leaf', STATIC, 'Feuille portant du sang vert, image fixe guidée par capture ; écoulement et gouttes non animés.')
update('fern_cluster', 'fern-cluster', STATIC, 'Touffe de fougères reconstituée ; espèce botanique et copie métrique d’une plante non confirmées.')
update('hanging_lianas', 'hanging-vines', STATIC, 'Lianes pendantes isolées ; mouvement et positions exactes de chaque scène non validés.')
update('hanging_vines', 'hanging-vines', RELATED, 'Lianes réutilisables depuis un autre plan de jungle ; raccord précis de la chasse nocturne non certifié.')
update('mac_razor', 'mac-razor', STATIC, 'Rasoir de Mac indépendant ; main, passage sur la joue et mouvement non animés.')
update('terre_limb', 'orbital-earth-background', STATIC, 'Terre et limbe peints depuis la référence orbitale ; planète statique, projection globale et géométrie hors champ reconstituées.')
update('etoiles', 'orbital-earth-background', COMPONENT, 'Étoiles peintes dans le fond orbital ; aucune couche stellaire indépendante ni astrométrie filmée vérifiée.')
update('vaisseau_jungle_hunter_exterieur', 'orbital-hunter-ship', STATIC, 'Silhouette extérieure isolée depuis deux plans flous ; détails de coque et faces cachées reconstitués. Le mouvement de cinématique ne crée pas des images d’animation dessinées.')
update('rope_descent', 'commando-rappel', STATIC, 'Un commando anonyme dans une pose fixe de rappel ; corde et déplacement raccordés par le moteur, sans cycle articulé ni série dédiée à chaque membre de l’équipe.')
update('jungle_hunter_net', 'trap-net-occupied', STATIC, 'Hunter et mailles composés dans une image fixe de filet occupé. La capture, la déchirure et la sortie restent des transitions du moteur, sans animation dessinée image par image.')
update('distant_mushroom_cloud', 'blast-mushroom-background', STATIC, 'Fond fixe du champignon lointain guidé par la référence 635 ; le raccord temporel du moteur ne produit ni expansion volumétrique ni dynamique physique fidèle.')
update('documents', 'camp-office-background', COMPONENT, 'Papiers peints dans le bureau, visibles dans l’insert de H06. Ils ne constituent pas des documents autonomes, lisibles ou manipulables, ni une scène intérieure de caserne distincte.')
update('radio_documents', 'camp-office-background', COMPONENT, 'Papiers peints dans le bureau de l’après-assaut ; ni radio indépendante attestée par ce fond ni documents lisibles/manipulation animée.')
if any(link.get('id') == 'camp-pump-belt' for step in steps for link in step.get('links', [])):
    update('pickup_belt_drive', 'guerrilla-pickup camp-water-pump', 'procedural_placeholder', 'Deux brins sont dessinés entre les ancrages du pickup et de la pompe. Liaison visuelle calculée, sans sprite indépendant, rotation ni transmission simulée.')
if any(s['cinematicId'] == 'orbital-prologue' and
       {'arc', 'lineTo'}.issubset({call['operation'] for call in s['proceduralDrawCalls']}) for s in cinematics):
    update('capsule_descente', '', 'procedural_placeholder', 'Point lumineux lointain tracé par le moteur pendant le prologue. Aucun PNG de capsule, aucune coque détaillée ou géométrie interne inventée ; silhouette physique non vérifiable dans les captures.')
    update('trainee_entree_atmosphere', '', 'procedural_placeholder', 'Court trait lumineux calculé par le moteur avec le point de descente. Ce rendu est un effet procédural et ne fournit pas une série dessinée de rentrée atmosphérique.')
    for candidate_id in ['capsule_descente', 'trainee_entree_atmosphere']:
        updates[candidate_id]['proceduralCinematicIds'] = ['orbital-prologue']

candidates = copy.deepcopy(baseline['candidateAliases'])
for c in candidates:
    if c['candidateId'] in updates:
        c.update(updates[c['candidateId']])
    ids = c['aliasAssetIds']
    c['filePresentAssetIds'] = [a for a in ids if assets.get(a, {}).get('filePresent')]
    c['sourceReadyAssetIds'] = [a for a in ids if ready(a)]
    related_keys = {key for sid in c['sceneIds'] for key in scene_by_id[sid]['stepKeys']}
    related_cinematic_keys = {key for sid in c['sceneIds'] for key in scene_by_id[sid]['cinematicSampleKeys']}
    associated = [s for s in steps if s['sourceStateKey'] in related_keys]
    associated_cinematics = [s for s in cinematics if s['sourceStateKey'] in related_cinematic_keys]
    c['selectedInAssociatedSceneAssetIds'] = sorted(set(ids) & {a for s in associated + associated_cinematics for a in s['sourceReadyAssetIds']})
    c['selectedInAssociatedSceneStepKeys'] = [s['sourceStateKey'] for s in associated if set(ids) & set(s['sourceReadyAssetIds'])]
    c['selectedInAssociatedSceneCinematicIds'] = sorted({s['cinematicId'] for s in associated_cinematics if set(ids) & set(s['sourceReadyAssetIds'])})
    c['selectedInAssociatedSceneCinematicSampleKeys'] = [s['sourceStateKey'] for s in associated_cinematics if set(ids) & set(s['sourceReadyAssetIds'])]
    if c['relation'] == 'no_specific_asset':
        c['coverageStatus'] = 'unrepresented'
    elif c['relation'] == 'procedural_placeholder':
        c['coverageStatus'] = 'procedural_partial'
    elif not c['sourceReadyAssetIds']:
        c['coverageStatus'] = 'alias_not_yet_available'
    elif c['selectedInAssociatedSceneAssetIds']:
        c['coverageStatus'] = 'partial_static_or_substitute'
    else:
        c['coverageStatus'] = 'available_elsewhere_not_selected_for_this_beat'
    c['animationCompleted'] = False
    c['canonical1to1Validated'] = False
    old = next(x for x in baseline['candidateAliases'] if x['candidateId'] == c['candidateId'])
    c['changedSinceBaseline'] = any(c.get(k) != old.get(k) for k in ['aliasAssetIds', 'relation', 'coverageStatus', 'remainingWorkFr'])
for sc in scenes:
    rows = [c for c in candidates if sc['sceneId'] in c['sceneIds']]
    sc['candidateRelationCounts'] = dict(Counter(c['relation'] for c in rows))
    sc['noSpecificAssetCandidateIds'] = [c['candidateId'] for c in rows if c['relation'] == 'no_specific_asset']
    sc['substituteOrProceduralCandidateIds'] = [c['candidateId'] for c in rows if c['relation'] in [RELATED, 'procedural_placeholder']]

old_ids = {a['id'] for a in baseline['assetInventory']}
new_ids = sorted(a['id'] for a in inventory if a['filePresent'] and a['id'] not in old_ids)
chapter_selected = {a for s in steps for a in s['sourceReadyAssetIds']}
cinematic_selected = {a for s in cinematics for a in s['sourceReadyAssetIds']}
all_requested = {a for s in steps + cinematics for a in s['requestedAssetIds']}
all_selected = chapter_selected | cinematic_selected
archived_studies = [
    {'path': str(path.relative_to(DLC)), 'bytes': path.stat().st_size, 'sha256': sha(path),
     'runtimeIntegrated': False, 'countedInAssetManifest': False}
    for path in sorted((DLC / 'art-source/archived-studies').glob('*.png'))
]
summary = {
    'filmSequenceCount': 26, 'candidateIdCount': len(candidates),
    'baselinePngCount': baseline['summary']['pngFilesPresent'],
    'pngFilesPresent': sum(a['filePresent'] for a in inventory),
    'newPngCountSinceBaseline': len(new_ids), 'newPngIds': new_ids,
    'newGeneratedPngCountSinceBaseline': sum('image_gen' in str(assets[a]['provenanceGenerator']) for a in new_ids),
    'newReusedPngCountSinceBaseline': sum(assets[a]['reusedExistingSource'] for a in new_ids),
    'manifestEntryCount': len(entries),
    'sourceReadyPngCount': sum(a['sourceReady'] for a in inventory),
    'galleryOnlyIds': [a['id'] for a in inventory if a['runtimeUsage'] == 'gallery-only'],
    'archivedPngOutsideManifestCount': len(archived_studies),
    'chapterCountIncludingArrival': len(runtime['chapters']),
    'chapterStepCountInspected': len({(s['chapterId'], s['stepIndex']) for s in steps}),
    'chapterStateVariantCountInspected': len(steps),
    'cinematicDefinitionCount': len({s['cinematicId'] for s in cinematics}),
    'cinematicTriggerCount': len({(s['cinematicId'], s['chapterId']) for s in cinematics}),
    'cinematicSamplesInspected': len(cinematics),
    'sceneReviewLocationCount': len(reviews),
    'proceduralLinkIds': sorted({link['id'] for s in steps + cinematics for link in s.get('links', [])}),
    'pngIdsSelectedInPlayableChapterSource': len(chapter_selected),
    'pngIdsSelectedInCinematicSource': len(cinematic_selected),
    'pngIdsSelectedInAnyPlayableSource': len(all_selected),
    'requestedUnavailableOrBlockedIds': sorted(all_requested - all_selected),
    'fileIdsNotSelectedInPlayableChapterSource': [a['id'] for a in inventory if a['filePresent'] and not a['selectedChapterIds']],
    'fileIdsNotSelectedInAnyPlayableSource': [a['id'] for a in inventory if a['filePresent'] and not a['selectedChapterIds'] and not a['selectedCinematicIds']],
    'unmanifestedFileIds': [a['id'] for a in inventory if a['filePresent'] and not a['manifestPresent']],
    'hashMismatchIds': [a['id'] for a in inventory if a['manifestPresent'] and not a['hashMatches']],
    'dimensionMismatchIds': [a['id'] for a in inventory if a['manifestPresent'] and not a['dimensionsMatch']],
    'newPngIdsWithoutProvenance': [a for a in new_ids if not assets[a]['provenancePresent']],
    'candidateRelationCounts': dict(Counter(c['relation'] for c in candidates)),
    'candidateCoverageStatusCounts': dict(Counter(c['coverageStatus'] for c in candidates)),
    'changedCandidateCount': sum(c['changedSinceBaseline'] for c in candidates),
    'animatedAssetSequencesVerified': 0, 'canonical1to1ValidatedCount': 0,
    'coverageIsCompletionPercentage': False,
}
after = {p: sha(DLC / p) for p in SOURCES}
historical = [{'path': p, 'sha256': history_before[p], 'unchanged': history_before[p] == sha(DOCS / p)} for p in HISTORY]
limitations = copy.deepcopy(baseline['limitationsFr'])
limitations[0] = 'Ce rapport exécute les sélecteurs de source et inspecte fichiers/manifeste. Il ne pilote pas le navigateur ; les vérifications de jeu sont conservées dans les reçus QA séparés.'
limitations += [
    'Les cabines d’insertion et d’extraction, la banquette et les poses assises sont des reconstructions guidées par des angles partiels. Leurs géométries masquées ne sont pas certifiées.',
    'Un objet de la préparation finale ne clôt pas le candidat homonyme d’une autre scène : les pieux du duel ne sont pas les piquets du piège collectif ; le pilote final ne remplace pas l’équipage de l’insertion.',
    'Le premier bracelet ouvert reste conservé mais gallery-only. Il ne constitue pas un second équipement actif ni une seconde animation.',
    'La première sortie Dillon blessé reste également conservée en galerie ; Dillon blessé r2 est la variante raccordée. Les deux fichiers ne constituent pas une animation.',
    'Le masque V62 provient d’une reconstruction déjà présente dans le projet. Sa copie exacte préserve la source ; elle ne certifie pas une provenance officielle PHG ou une conformité 1:1 au film.',
    'Les quatre cinématiques sont des raccords courts utilisant des images fixes, des déplacements calculés et un point/trait lumineux orbital. Elles ne constituent pas une copie animée du montage du film.',
]
blocked = [
    {'assetId': 'dutch-improvised-bow', 'status': 'blocked-no-output', 'reportedBy': 'root', 'reasonFr': 'Génération refusée par le filtre de la demande ; aucun PNG produit et aucun nouvel essai de contournement.', 'candidateIds': ['improvised_bow']},
    {'assetId': 'hunter-biomask-detached', 'status': 'blocked-no-output', 'reportedBy': 'root', 'reasonFr': 'Sortie refusée par le générateur ; aucun PNG produit et aucun nouvel essai de contournement. Un PNG V62 distinct déjà présent dans le projet est réemployé sous hunter-biomask-existing-v62.', 'candidateIds': ['hunter_biomask_detached'], 'existingAssetReusedSeparately': 'hunter-biomask-existing-v62'},
]
block_path = DOCS / 'GENERATION_BLOCKS_CONTINUATION_20261205.json'
if block_path.exists():
    for attempt in json.loads(block_path.read_text()).get('attempts', []):
        blocked.append({'assetId': attempt['id'], 'status': attempt['status'], 'outputPng': attempt.get('outputPng'),
                        'reasonFr': attempt.get('reason', ''), 'source': block_path.name,
                        'runtimeIntegrated': attempt.get('runtimeIntegrated', False)})

coverage = {
    'schemaVersion': 1, 'id': 'predator1987-scene-coverage-continuation-20261205',
    'film': 'Predator (1987)', 'targetDlcVersion': json.loads((DLC / 'src/game-data.json').read_text())['version'], 'language': 'fr',
    'snapshotLocal': datetime.now(ZoneInfo('Europe/Paris')).isoformat(timespec='seconds'),
    'timeZone': 'Europe/Paris', 'baselineReport': 'SCENE_COVERAGE_20261205.json',
    'sourceAudit': 'FILM_SCENE_AUDIT_20261205.json',
    'historicalDocuments': historical,
    'sourceSnapshots': [{'path': p, 'sha256': after[p]} for p in SOURCES],
    'sourceChangedDuringInspection': [p for p in SOURCES if before[p] != after[p]],
    'methodFr': 'Exécution des fonctions exportées sceneArtPlan/characterArtId et de la branche drawActors actuelle dans un contexte de lecture enregistrant les demandes de dessin ; vie des acteurs déduite des objectifs des étapes antérieures, avec variantes netCaptured de P06 et filet occupé tardif de H09. Les définitions D.cinematics sont évaluées au début, au milieu et à la fin de chaque déclencheur ; la branche drawCinematic réelle est exécutée avec enregistrement de ses appels de dessin. Comparaison de chaque PNG, dimensions et SHA-256 avec le manifeste normalisé. Correspondances de concepts examinées séparément des noms de fichiers.',
    'summary': summary, 'generationBlocks': blocked, 'archivedStudiesOutsideManifest': archived_studies,
    'limitationsFr': limitations,
    'relationLegendFr': baseline['relationLegendFr'], 'assetInventory': inventory,
    'filmScenes': scenes, 'candidateAliases': candidates,
    'newAssetsOutsideOriginalCandidateAliases': [a for a in new_ids if not any(a in c['aliasAssetIds'] for c in candidates)],
    'chapterStepRouting': steps, 'cinematicRouting': cinematics, 'sceneReviews': reviews,
    'actorInspection': {'companionCapObserved': runtime['companionCap'],
        'omittedCompanionCases': [{'chapterId': s['chapterId'], 'stepIndex': s['stepIndex'], 'ids': s['omittedCompanions']} for s in steps if s['omittedCompanions']],
        'deathGates': ['H07 Hawkins >=2', 'H08 Blain >=1', 'H11 Billy >=1, fixed actor at1', 'H12 Poncho >=2'],
        'noteFr': 'Les requêtes sont conditionnelles à la vie, au cadrage et à la branche de rendu. Aucun test visuel exécuté par ce rapport.'},
}
assert len(candidates) == 246
assert sum(summary['candidateRelationCounts'].values()) == 246
assert all(x['unchanged'] for x in historical)
assert not coverage['sourceChangedDuringInspection'], coverage['sourceChangedDuringInspection']

short = {STATIC: 'PNG fixe dédié', RELATED: 'Substitut partiel', COMPONENT: 'Composant peint',
         'procedural_placeholder': 'Procédural partiel', 'no_specific_asset': 'Pas de ressource spécifique'}
lines = [
    '# Predator (1987) — couverture de la continuation du 5 décembre 2026', '',
    f"**Instantané : {coverage['snapshotLocal']} — Europe/Paris.**", '',
    f"Le lot contient **{summary['pngFilesPresent']} PNG**, dont **{summary['newPngCountSinceBaseline']} nouveaux fichiers** depuis le rapport historique de 55 PNG. "
    f"**{summary['sourceReadyPngCount']}** fichiers sont actifs, conformes à leur manifeste et utilisables en scène ; "
    f"**{summary['pngIdsSelectedInAnyPlayableSource']}** sont effectivement demandés par les sélecteurs de chapitre ou de cinématique. "
    'Ces chiffres décrivent des fichiers et des raccords de source. **Aucune animation dessinée ni fidélité 1:1 n’est certifiée.**', '',
    f"La continuation ajoute **{summary['newGeneratedPngCountSinceBaseline']} sorties de génération** et **{summary['newReusedPngCountSinceBaseline']} réemploi de source existante**. Les sorties remplacées sont conservées et identifiées dans le tableau de vérification.", '',
    f"**{summary['archivedPngOutsideManifestCount']} étude(s) PNG supplémentaire(s)** sont conservées hors manifeste sous `art-source/archived-studies/`. Elles ne sont ni chargées par le jeu ni ajoutées au total des sprites actifs.", '',
    'Les quatre audits historiques sont conservés sans modification. Ce document les complète ; il n’écrase pas leur instantané antérieur.', '',
    '## Vérification de l’état courant', '',
    f"Les fonctions du jeu ont été évaluées sur **{summary['chapterCountIncludingArrival']} chapitres**, "
    f"**{summary['chapterStepCountInspected']} étapes** (**{summary['chapterStateVariantCountInspected']} états avec les variantes du filet occupé**) et **{summary['sceneReviewLocationCount']} panoramas de revue**. "
    f"Les **{summary['cinematicDefinitionCount']} cinématiques** ont **{summary['cinematicTriggerCount']} déclencheurs par chapitre**, examinés sur **{summary['cinematicSamplesInspected']} échantillons temporels**. "
    f"Les chapitres sélectionnent {summary['pngIdsSelectedInPlayableChapterSource']} PNG, les cinématiques {summary['pngIdsSelectedInCinematicSource']} ; l’union contient {summary['pngIdsSelectedInAnyPlayableSource']} fichiers distincts. "
    'La revue ne donne pas une mission supplémentaire. Le navigateur n’est pas piloté par ce rapport ; les preuves QA doivent être lues dans leurs reçus séparés.', '',
    '| Contrôle | Résultat |', '|---|---|',
    f"| PNG sans entrée manifeste | {codes(summary['unmanifestedFileIds'])} |",
    f"| Hashes non conformes | {codes(summary['hashMismatchIds'])} |",
    f"| Dimensions non conformes | {codes(summary['dimensionMismatchIds'])} |",
    f"| Nouveaux PNG sans provenance | {codes(summary['newPngIdsWithoutProvenance'])} |",
    f"| IDs demandés mais indisponibles/bloqués au rendu | {codes(summary['requestedUnavailableOrBlockedIds'])} |",
    f"| Fichiers réservés à la galerie | {codes(summary['galleryOnlyIds'])} |",
    f"| PNG non sélectionnés en chapitre ou cinématique | {codes(summary['fileIdsNotSelectedInAnyPlayableSource'])} |", '',
    '## Nouveaux fichiers et raccords', '',
    'Les liens pointent vers les PNG natifs. La provenance contient les références, le prompt et les limites de reconstruction. Un ID sélectionné peut être hors caméra ou soumis à une condition de vie.', '',
    '| PNG | Pixels | Raccord par chapitre ou cinématique | Limites |', '|---|---|---|---|',
]
for aid in new_ids:
    a = assets[aid]
    state = codes(a['selectedChapterIds'])
    if a['selectedCinematicIds']:
        state = (state + ' ; ' if a['selectedChapterIds'] else '') + 'cinématique : ' + codes(a['selectedCinematicIds'])
    if a['runtimeUsage'] == 'gallery-only':
        state = 'Galerie uniquement'
    elif not a['sourceReady']:
        state = 'Fichier présent, raccord/manifeste à terminer'
    notes = ' '.join(dict.fromkeys(a['fidelityNotes']))
    lines.append(f"| [{aid}](../assets/{aid}.png) · [provenance](../art-source/{aid}.json) | {a['width']} × {a['height']} {a['mode']} | {state} | {cell(notes)} |")
lines += ['', '## Les 26 séquences', '',
    'Les raccords complets, étapes indexées à zéro et alias des 246 concepts sont dans le JSON compagnon. Le tableau montre les ajouts sélectionnés depuis le précédent instantané et le travail qui reste.', '',
    '| Séquence | Chapitres et cinématiques | Ajouts sélectionnés | État et limites |', '|---|---|---|---|']
for sc in scenes:
    links = codes(sc['chapterIds'])
    if sc['cinematicIds']:
        links = (links + '; ' if sc['chapterIds'] else '') + 'cinématique : ' + codes(sc['cinematicIds'])
    if sc['reviewLocationIds']:
        links += '; revue : ' + codes(sc['reviewLocationIds'])
    lines.append(f"| {sc['sequenceNumber']:02}. {cell(sc['titleFr'])} | {links} | {codes(sc['newlySelectedAssetIds'])} | **{sc['implementationExtent']}** — {cell(sc['remainingWorkFr'])} |")
lines += ['', '## Concepts : évolution sans pourcentage de complétion', '',
    'Les 246 identifiants sont des concepts, composants et états, avec recoupements entre scènes. Une image peut servir plusieurs concepts et un concept peut demander plusieurs images. Les catégories ci-dessous ne s’additionnent donc pas en un taux de fidélité.', '',
    '| Relation | Avant | Maintenant |', '|---|---:|---:|']
for relation, definition in coverage['relationLegendFr'].items():
    lines.append(f"| {short[relation]} | {baseline['summary']['candidateRelationCounts'].get(relation, 0)} | {summary['candidateRelationCounts'].get(relation, 0)} |")
lines += ['', '### Correspondances mises à jour', '',
    '| Concept | Fichiers associés | Relation / limites |', '|---|---|---|']
for c in candidates:
    if c['changedSinceBaseline']:
        lines.append(f"| `{c['candidateId']}` | {codes(c['aliasAssetIds'])} | {short[c['relation']]} — {cell(c['remainingWorkFr'])} |")
lines += ['', '### Ressources hors des alias originels', '',
    codes(coverage['newAssetsOutsideOriginalCandidateAliases']) + '.', '',
    'Les ressources sans alias exact restent listées séparément : les jumelles ne clôturent pas les photographies, le rack du duel ne clôture pas les piquets du piège collectif, un fût ne clôture pas un jerrican, et un fond après explosion ne réalise pas l’onde de choc animée.', '',
    '## Générations sans fichier', '',
    'Le registre [GENERATION_BLOCKS_CONTINUATION_20261205.json](GENERATION_BLOCKS_CONTINUATION_20261205.json) conserve les demandes de cette continuation qui n’ont produit aucun fichier. `claymore-prop` reste absent ; il n’est pas assimilé à un autre accessoire.', '',
    '- `dutch-improvised-bow` : demande bloquée par le générateur, aucun PNG produit. Le candidat `improvised_bow` reste ouvert.',
    '- `hunter-biomask-detached` : sortie bloquée par le générateur, aucun PNG produit. Le fichier distinct `hunter-biomask-existing-v62` reprend ensuite un masque déjà présent dans le dépôt, avec origine et hash conservés ; ce réemploi fixe ne constitue pas une réussite de la génération bloquée.', '',
    'Ces tentatives historiques et celles du registre courant ne sont pas comptées comme des images produites. Les ressources absentes restent à compléter.', '',
    '## Limites', '', *['- ' + s for s in limitations], '',
    '## Empreintes du code inspecté', '', '| Source | SHA-256 |', '|---|---|',
    *[f"| `{p}` | `{after[p]}` |" for p in SOURCES], '',
    '### Audits historiques préservés', '', '| Document | SHA-256 inchangé |', '|---|---|',
    *[f"| [{x['path']}]({x['path']}) | `{x['sha256']}` |" for x in historical], '',
    '## Données détaillées', '',
    '- [Continuation : inventaire, 26 séquences, 246 concepts et toutes les étapes](SCENE_COVERAGE_CONTINUATION_20261205.json).',
    '- [Audit des références et séquences du film](FILM_SCENE_AUDIT_20261205.md).',
    '- [Complément de références visuelles, URLs et empreintes](VISUAL_REFERENCE_ADDENDUM_20261205.md).',
    '- [Couverture historique du premier lot de 55 PNG](SCENE_COVERAGE_20261205.md).', '',
    'Reproduction depuis la racine du dépôt : `python3 dlc/predator-1987/tools/build-continuation-coverage.py` (Python/Pillow et Node disponibles).', '',
    'Ce rapport ne modifie aucun fichier de gameplay, manifeste, PNG ou sauvegarde.', '',
]
out_json = DOCS / 'SCENE_COVERAGE_CONTINUATION_20261205.json'
out_md = DOCS / 'SCENE_COVERAGE_CONTINUATION_20261205.md'
out_json.write_text(json.dumps(coverage, indent=2, ensure_ascii=False) + '\n')
out_md.write_text('\n'.join(lines))
print(json.dumps({'files': [out_md.name, out_json.name], 'summary': summary}, indent=2, ensure_ascii=False))
