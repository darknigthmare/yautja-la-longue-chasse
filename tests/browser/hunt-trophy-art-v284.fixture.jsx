// Native exports and qaBank are exposed only in the driver's in-memory bundle.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { qaHuntTrophyArtV284 as native } from '../../app/game/HuntCanvas';
import { ConservationSpecimenV271 } from '../../app/game/ConservationSpecimenV271';
import { defaultSave } from '../../app/game/save';
import { MISSION_BY_ID } from '../../app/game/data';
import { enemyV7ForId } from '../../app/game/enemyRosterV7';
import { startHuntRiteV77 } from '../../app/game/systems/ritesOfHuntV77';
import { anatomyPartV112 } from '../../app/game/systems/anatomyHarvestV112';
import { anatomyFootprintV282 } from '../../app/game/systems/anatomyProfilesV282';
import { selectHuntTrophyVictoryV282 } from '../../app/game/systems/huntTrophyVictoryV282';
import { resolveHuntFieldWorkPoseV282 } from '../../app/game/systems/huntFieldworkPresentationV282';
import { HUNT_FIELD_TOOL_LENGTH_V112 } from '../../app/game/systems/huntFieldPresentationV112';
import { HUNT_TROPHY_SPRITE_ART_V284, huntTrophySpriteArtV284,
  queueHuntTrophySpriteArtV284 } from '../../app/game/systems/huntTrophySpriteArtV284';

const requireThat=(condition,message)=>{if(!condition)throw new Error(message);};
const plain=value=>value==null?null:JSON.parse(JSON.stringify(value));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const save=defaultSave('2026-12-11T12:00:00.000Z');
save.inventory.fieldToolIds=['flaying-tool'];
const appearance={...save.appearance,bodyMorphId:'classic',headStyleId:'reference',biomaskId:null};
const loadout={...save.loadout,weaponIds:['wristblades','plasma-caster'],gearIds:[]};
const mission=MISSION_BY_ID['jungle-vey'];
const renderer=await native.createModularHunterCanvasRenderer({appearance,loadout});
const bank=renderer.qaBank;
const speciesIds=['bad-blood-duelist','xeno-drone','weyland-synth'];
await Promise.all([
  ['flayedHumanV270','/game/rituals/v270/flayed-human.png'],
  ['humanSkullV270','/game/rituals/v270/human-skull.png'],
  ['spine','/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp'],
  ...speciesIds.map(species=>[species,enemyV7ForId(species).sheetPath]),
].map(async([name,path])=>{
  const image=new Image();image.src=path;await image.decode();
  if(name==='spine')bank.hunterTrophies['trophy-spine']=image;
  else if(speciesIds.includes(name))bank.enemyV7[name]=image;
  else bank[name]=image;
}));
const queueRequests=[],queueFailures=[],loads=[];
queueHuntTrophySpriteArtV284(bank.huntTrophyArtV284,(url,assign)=>{
  queueRequests.push(url);
  const image=new Image();image.src=url;
  loads.push(image.decode().then(()=>assign(image),()=>{queueFailures.push(url);assign(null);}));
},false);
await Promise.all(loads);
let reducedQueueRequests=0;
queueHuntTrophySpriteArtV284({},()=>{reducedQueueRequests++;},true);
const verifiedArt={...bank.huntTrophyArtV284};
const canvas=document.createElement('canvas');canvas.id='trophy-art-native-v284';
canvas.style.width='min(100%,1200px)';canvas.style.height='auto';
document.getElementById('root').append(canvas);
const context=canvas.getContext('2d',{willReadFrequently:true});
const workshopHost=document.createElement('section');workshopHost.id='trophy-art-workshop-v284';
workshopHost.style.display='none';document.getElementById('root').append(workshopHost);
const workshopRoot=createRoot(workshopHost);
const scenarios=[
  {id:'badblood-mandible',species:'bad-blood-duelist',action:'harvest-mandible',method:'careful',victory:'present',title:'BAD BLOOD · MANDIBULE GAUCHE'},
  {id:'drone-inner-jaw',species:'xeno-drone',action:'harvest-jaw',method:'quick',victory:'raise',title:'DRONE · MÂCHOIRE INTERNE'},
  {id:'synth-optic',species:'weyland-synth',action:'harvest-eye',method:'careful',victory:'inspect',title:'SYNTHÉTIQUE · OPTIQUE GAUCHE'},
  {id:'synth-coupler',species:'weyland-synth',action:'harvest-component',method:'quick',victory:'present',title:'SYNTHÉTIQUE · COUPLEUR SECONDAIRE'},
];
const sheetPlans=[
  {file:'01-raw-badblood-drone-native.png',kind:'harvest',page:0},
  {file:'02-raw-synthetic-native.png',kind:'harvest',page:1},
  {file:'03-missing-art-reduced-gore-native.png',kind:'fallback'},
  {file:'04-paused-native-loop.png',kind:'pause'},
];
const geometry=game=>JSON.stringify({floorY:game.world.floorY,platforms:game.world.platforms,
  covers:game.world.covers,hazards:game.world.hazards,climbables:game.world.climbables});
const ledger=game=>JSON.stringify({elapsed:game.elapsed,rites:game.huntRites,victory:game.fieldTrophyVictoryV282});
const neutralInput=()=>({pressed:new Set(),keyboardHeld:new Set(),touchHeld:new Set(),gamepadHeld:new Set(),
  previousGamepadButtons:[],activeGamepadIndex:null,gamepadNeedsNeutral:true,gamepadDialogActions:[],pointerScreen:null});

function prepare(scenario){
  const bodyId='qa-v284-'+scenario.id,partId=anatomyPartV112(scenario.species,scenario.action)?.partId;
  requireThat(partId,'The action must be admitted by the production anatomy catalogue');
  let game,seed;
  for(seed=0;seed<160;seed++){
    game=native.makeGameState(mission,loadout,save.inventory,'hunter',appearance,false,false,seed,save.exploration);
    if(selectHuntTrophyVictoryV282(`${game.huntRites.runId}:${bodyId}:${partId}`)===scenario.victory)break;
  }
  requireThat(seed<160,'The native receipt selector must expose the requested occasional victory');
  const authoredGeometry=geometry(game),player=game.player,floor=game.world.floorY;
  const support=native.carcassSupportsForWorldV112(game.world).find(entry=>entry.id==='carcass-socket:j-tree-center');
  requireThat(support,'Use the authored jungle ground and trunk position');
  Object.assign(player,{x:support.x-45-player.width/2,y:floor-player.height,previousY:floor-player.height,
    grounded:true,climbing:false,velocityX:0,velocityY:0,facing:1,health:player.maxHealth,maskOn:false});
  const enemy=native.makeEnemy(bodyId,scenario.species,mission.id,support.x-15,game.world.width,80,10,0,1,1);
  Object.assign(enemy,{x:player.x+player.width/2+30-enemy.width/2,y:floor-enemy.height,health:80,maxHealth:80,scanned:true});
  game.enemies=[enemy];game.elapsed=1;game.phase='tracking';
  game.insertion.patrolIds=[];game.insertion.alertedIds=[];game.insertion.companions=[];
  native.damageEnemy(game,mission,enemy,80,'melee');
  const f={scenario,game,player,enemy,seed,partId,authoredGeometry,history:[],nativeSteps:0,input:neutralInput(),
    tick(delta=1/60){
      native.stepGame(game,mission,loadout,save.inventory,appearance,'hunter',f.input,delta,()=>{});f.nativeSteps++;
    }};
  // The new measured face/torso sockets are not the old generic corpse point.
  // Place the controlled actor on the same authored ground, then let the real
  // admission decide which nearby stance can reach this specific small part.
  f.tick(0);
  const approachX=player.x;
  let result;
  for(const [offset,facing] of [[0,1],[8,1],[16,1],[24,1],[32,1],[40,1],[48,1],[56,-1],[64,-1],[72,-1],[-8,1],[-16,1]]){
    player.x=approachX+offset;player.facing=facing;
    result=startHuntRiteV77(game.huntRites,bodyId,scenario.action,native.riteContextV77(game),{methodV281:scenario.method});
    f.history.push({action:scenario.action,accepted:result.accepted,message:result.message,at:game.elapsed,approachOffset:offset,facing});
    if(result.accepted)break;
  }
  requireThat(result.accepted,`${scenario.id}: ${result.message}`);
  game.huntRites=result.state;game.riteOperationDamageStart=game.damageTaken;native.syncCarcassTransportV112(game);
  f.startedAt=game.elapsed;game.goreParticles=[];game.particles=[];
  return f;
}
function finishOperation(f){
  for(let i=0;i<1800&&f.game.huntRites.operation;i++)f.tick();
  requireThat(!f.game.huntRites.operation,`${f.scenario.id}: admitted operation did not complete through stepGame`);
}
function advanceWork(f,progress){
  for(let i=0;i<1800&&f.game.huntRites.operation;i++){
    if(native.currentHuntFieldWorkV112(f.game)?.progress>=progress-1e-8)return;
    f.tick();
  }
  throw new Error(`${f.scenario.id}: operation ended before sample ${progress}`);
}
function advanceVictory(f){
  finishOperation(f);
  requireThat(f.game.fieldTrophyVictoryV282?.variant===f.scenario.victory,'The accepted real receipt must own its native victory');
  for(let i=0;i<600&&f.game.fieldTrophyVictoryV282?.elapsed<.95-1e-8;i++)f.tick();
  requireThat(native.currentFieldTrophyVictoryV282(f.game),'A carried specimen must still own the victory');
}
function observe(target,draws){
  return new Proxy(target,{get(receiver,key){
    const value=Reflect.get(receiver,key,receiver);
    if(key==='drawImage')return(...args)=>{draws.push({image:args[0],matrix:receiver.getTransform(),arguments:args.slice(1)});return Reflect.apply(value,receiver,args);};
    return typeof value==='function'?value.bind(receiver):value;
  },set(receiver,key,value){return Reflect.set(receiver,key,value,receiver);}});
}
function digest(target,box){
  const bytes=target.getImageData(box.x,box.y,box.width,box.height).data;
  let hash=2166136261;for(const byte of bytes)hash=Math.imul(hash^byte,16777619)>>>0;
  return hash.toString(16).padStart(8,'0');
}
function trophyProbe(f,frame,work,victory){
  if(!(victory||work&&work.progress>=work.releaseProgress))return null;
  const target=document.createElement('canvas');target.width=180;target.height=180;
  const ctx=target.getContext('2d',{willReadFrequently:true}),draws=[],observed=observe(ctx,draws);
  ctx.translate(90-frame.anchors.handGrip.x,70-frame.anchors.handGrip.y);
  const before=ledger(f.game);
  const drawn=victory?native.drawFieldVictoryTrophyV282(observed,f.game,bank,frame)
    :native.drawHarvestedSkullInHandV270(observed,f.game,bank,frame,work);
  requireThat(ledger(f.game)===before,'The held-object renderer must leave the ledger unchanged');
  const registration=huntTrophySpriteArtV284(f.scenario.species,f.partId,{stage:'raw'});
  const real=verifiedArt[registration.id],painted=draws.filter(draw=>draw.image===real);
  let nonTransparentPixels=0;
  const pixels=ctx.getImageData(0,0,target.width,target.height).data;
  for(let i=3;i<pixels.length;i+=4)if(pixels[i])nonTransparentPixels++;
  return {drawn,registrationId:registration.id,imageSrc:registration.imageSrc,generatedPaints:painted.length,
    wrongGeneratedPaints:draws.filter(draw=>Object.values(verifiedArt).includes(draw.image)&&draw.image!==real).length,
    nonTransparentPixels,pivotErrors:painted.map(({matrix:m})=>Math.hypot(
      m.a*registration.pivot.x+m.c*registration.pivot.y+m.e-90,
      m.b*registration.pivot.x+m.d*registration.pivot.y+m.f-70)),
    observedSourcePaths:draws.map(draw=>draw.image.currentSrc||draw.image.src||'canvas'),
    digest:digest(ctx,{x:0,y:0,width:target.width,height:target.height})};
}
function drawScene(target,f,box){
  const {game,player,enemy}=f,before=ledger(game),draws=[],observed=observe(target,draws);
  const frame=native.solvePlayerRigFrame(game,player,undefined,undefined,appearance,game.reducedMotionV270,true);
  const originalWork=native.currentHuntFieldWorkV112(game);
  const work=originalWork?resolveHuntFieldWorkPoseV282(native.fieldVictoryRigInputV282(game,originalWork.facing),originalWork).work:null;
  const victory=native.currentFieldTrophyVictoryV282(game);
  target.save();target.beginPath();target.rect(box.x,box.y,box.width,box.height);target.clip();
  target.fillStyle='#15231d';target.fillRect(box.x,box.y,box.width,box.height);
  target.translate(box.x+box.width*.42,box.y+box.height-6);target.scale(1.48,1.48);
  target.translate(-player.x-player.width/2,-player.y-player.height);
  target.strokeStyle='#4d6651';target.lineWidth=.55;target.beginPath();
  target.moveTo(player.x-90,game.world.floorY);target.lineTo(player.x+player.width+105,game.world.floorY);target.stroke();
  native.drawHuntRiteCorpsesV77(observed,game,bank,'rear');
  native.drawHunterLayered(observed,game,loadout,appearance,bank,1,game.reducedMotionV270);
  native.drawHuntRiteCorpsesV77(observed,game,bank,'front');target.restore();
  const matching=game.huntRites.specimensV112.filter(item=>item.sourceId===`${game.huntRites.runId}:${enemy.id}`&&item.partId===f.partId);
  return {id:f.scenario.id,species:f.scenario.species,action:f.scenario.action,partId:f.partId,seed:f.seed,
    nativeSteps:f.nativeSteps,sceneSeconds:game.elapsed-f.startedAt,paused:game.paused,reducedGore:game.reducedGore,
    artAvailability:f.artAvailability??'loaded',enemySize:{width:enemy.width,height:enemy.height},
    hand:plain(frame.anchors.handGrip),gripError:work?gap(frame.anchors.handGrip,work.frontGripTargetV281):null,
    toolContactDistance:work?gap(frame.anchors.handGrip,work.workPoint):null,work:plain(work),victory:plain(victory),
    trophyProbe:trophyProbe(f,frame,work,victory),specimen:plain(matching[0]),matchingSpecimens:matching.length,
    receiptCount:game.huntRites.completedEventIds.filter(id=>id===`${f.scenario.action}:${enemy.id}`).length,
    nativeBodyPaints:draws.filter(draw=>Object.values(bank.hunterBodyParts).includes(draw.image)).length,
    generatedScenePaints:draws.filter(draw=>Object.values(verifiedArt).includes(draw.image)).length,
    renderUnchanged:ledger(game)===before,worldUnchanged:geometry(game)===f.authoredGeometry,
    history:plain(f.history),digest:digest(target,box)};
}
function beginSheet(title,rows=2){
  workshopHost.style.display='none';canvas.style.display='block';canvas.width=1200;canvas.height=76+rows*346;
  context.fillStyle='#09110f';context.fillRect(0,0,canvas.width,canvas.height);
  context.fillStyle='#efe7d4';context.font='700 21px system-ui';context.fillText(title,18,30);
  context.fillStyle='#b7c1af';context.font='12px system-ui';
  context.fillText('Chromium · admission, stepGame, rig et rendu natifs · PNG générés en brouillon artistique · scène locale contrôlée',18,53);
}
function cell(f,row,col,label){
  const x=12+col*396,y=72+row*346,width=384,height=334;
  context.fillStyle='#15231d';context.fillRect(x,y,width,height);
  context.fillStyle='#eee3c5';context.font='700 12px system-ui';context.fillText(f.scenario.title,x+10,y+20);
  context.fillStyle='#b7c1af';context.font='11px system-ui';context.fillText(label,x+10,y+37);
  const sample=drawScene(context,f,{x:x+3,y:y+45,width:width-6,height:height-79});sample.label=label;
  context.fillStyle='#c7d1bc';context.font='11px system-ui';
  context.fillText(`${sample.sceneSeconds.toFixed(2)} s · ${sample.work?.phaseV281??sample.victory?.variant??'corps'} · ${f.nativeSteps} pas réels`,x+10,y+height-14);
  return sample;
}
function harvestRow(scenario,row,samples,checks){
  const f=prepare(scenario);advanceWork(f,.23);samples.push(cell(f,row,0,'COUPE'));
  advanceWork(f,.91);samples.push(cell(f,row,1,'TENUE'));advanceVictory(f);samples.push(cell(f,row,2,'VICTOIRE'));
  const before=JSON.stringify(f.game.huntRites.specimensV112),events=JSON.stringify(f.game.huntRites.completedEventIds);
  for(let i=0;i<6;i++)f.tick();
  const denied=startHuntRiteV77(f.game.huntRites,f.enemy.id,scenario.action,native.riteContextV77(f.game),{methodV281:scenario.method});
  checks.push({name:`${scenario.id}: one accepted specimen and receipt; repeated native steps and duplicate action cannot duplicate it`,
    passed:before===JSON.stringify(f.game.huntRites.specimensV112)&&events===JSON.stringify(f.game.huntRites.completedEventIds)&&!denied.accepted});
}
function pausePixels(f){
  f.game.paused=true;
  const offscreen=document.createElement('canvas');offscreen.width=378;offscreen.height=255;
  const ctx=offscreen.getContext('2d',{willReadFrequently:true}),box={x:0,y:0,width:378,height:255};
  drawScene(ctx,f,box);
  const beforeSample=drawScene(ctx,f,box),before=ledger(f.game);
  for(let i=0;i<6;i++)f.tick();
  const afterSample=drawScene(ctx,f,box);
  return {name:`${f.scenario.id}: six real paused steps freeze ledger and Canvas pixels`,
    passed:ledger(f.game)===before&&beforeSample.digest===afterSample.digest,
    beforeDigest:beforeSample.digest,afterDigest:afterSample.digest,nativeSteps:6};
}
function sheet(index){
  const plan=sheetPlans[index],samples=[],checks=[];requireThat(plan,'Unknown evidence sheet');
  if(plan.kind==='harvest'){
    beginSheet(`V284 · PNG BRUT → TENUE → VICTOIRE · ${plan.page+1}/2`);
    scenarios.slice(plan.page*2,plan.page*2+2).forEach((scenario,row)=>harvestRow(scenario,row,samples,checks));
  }else if(plan.kind==='fallback'){
    beginSheet('V284 · PNG ABSENT ET GORE RÉDUIT · MÊME PRÉLÈVEMENT',4);
    scenarios.forEach((scenario,row)=>{
      const f=prepare({...scenario,id:scenario.id+'-fallback'});advanceWork(f,.91);
      const entry=huntTrophySpriteArtV284(scenario.species,f.partId,{stage:'raw'}),verified=verifiedArt[entry.id],before=ledger(f.game);
      try{
        samples.push(cell(f,row,0,'PNG CHARGÉ'));
        bank.huntTrophyArtV284[entry.id]=null;f.artAvailability='missing';samples.push(cell(f,row,1,'PNG ABSENT · SECOURS'));
        bank.huntTrophyArtV284[entry.id]=verified;f.artAvailability='loaded';f.game.reducedGore=true;
        samples.push(cell(f,row,2,'GORE RÉDUIT · SECOURS'));
      }finally{bank.huntTrophyArtV284[entry.id]=verified;f.game.reducedGore=false;}
      checks.push({name:`${scenario.id}: missing image and reduced gore preserve the same gameplay ledger`,passed:ledger(f.game)===before});
    });
  }else{
    beginSheet('V284 · PAUSE DE LA BOUCLE NATIVE · TENUE ET VICTOIRE');
    [scenarios[0],scenarios[2]].forEach((scenario,row)=>{
      const f=prepare({...scenario,id:scenario.id+'-pause'});
      if(row===0)advanceWork(f,.91);else advanceVictory(f);
      f.game.paused=true;samples.push(cell(f,row,0,'PAUSE'));
      checks.push(pausePixels(f));samples.push(cell(f,row,1,'APRÈS 6 PAS EN PAUSE'));
      f.game.paused=false;for(let i=0;i<6;i++)f.tick();samples.push(cell(f,row,2,'REPRISE · +0,10 S'));
    });
  }
  requireThat(checks.every(check=>check.passed),JSON.stringify(checks.filter(check=>!check.passed)));
  return {png:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height,kind:plan.kind,samples,checks};
}

let workshopCards=[];
const childFor=entry=>entry.partId==='head'&&entry.speciesId==='weyland-synth'?'eye'
  :['mandible','jaw'].includes(entry.partId)?'tooth':null;
function workshop(mode,entryId){
  const entries=HUNT_TROPHY_SPRITE_ART_V284;
  let cards;
  if(mode==='failure'||mode==='recovery'){
    const entry=entries.find(candidate=>candidate.id===entryId);requireThat(entry,'A real registered identity is required');
    cards=[{key:'identity-transition',entry,stage:entry.stages[0]}];
  }else cards=entries.flatMap(entry=>(mode==='all'?entry.stages:[entry.stages[0]])
    .map(stage=>({key:`${entry.id}/${stage}`,entry,stage})))
    .filter(card=>mode!=='missing-children'||childFor(card.entry));
  workshopCards=cards.map(card=>{
    const child=mode==='missing-children'?childFor(card.entry):null;
    const claim=child?anatomyFootprintV282(card.entry.speciesId,card.entry.partId,[{speciesId:card.entry.speciesId,partId:child}]):undefined;
    requireThat(!child||claim?.excludedPartIds.includes(child),'Missing children come from the production resource footprint');
    return {...card,claim,child,reducedGore:mode==='reduced-gore'};
  });
  canvas.style.display='none';workshopHost.style.display='block';
  flushSync(()=>workshopRoot.render(<>
    <header className="qa-workshop-heading"><h1>V284 · Atelier de conservation · {mode}</h1>
      <p>Composant ConservationSpecimenV271 de production · états de présentation contrôlés · créations en brouillon artistique</p></header>
    <div className="qa-workshop-grid">{workshopCards.map(card=><article key={card.key} className="qa-workshop-card"
      data-qa-card={card.key} data-species={card.entry.speciesId} data-part={card.entry.partId} data-stage={card.stage}>
      <h2>{card.entry.speciesId} · {card.entry.partId}</h2><p>{card.stage}{card.child?` · ${card.child} déjà absent`:''}</p>
      <ConservationSpecimenV271 item={{speciesId:card.entry.speciesId,partId:card.entry.partId,stage:card.stage,anatomyV282:card.claim}}
        reducedGore={card.reducedGore} reducedMotion/>
    </article>)}</div>
  </>));
  return {mode,cards:workshopCards.map(card=>({key:card.key,entryId:card.entry.id,expectedHref:card.entry.imageSrc,
    speciesId:card.entry.speciesId,partId:card.entry.partId,stage:card.stage,child:card.child,reducedGore:card.reducedGore}))};
}
function workshopSnapshot(){
  return [...workshopHost.querySelectorAll('[data-qa-card]')].map(card=>{
    const fallback=card.querySelector('[data-anatomy-fallback-v284]');
    return {key:card.dataset.qaCard,speciesId:card.dataset.species,partId:card.dataset.part,stage:card.dataset.stage,
      imageHrefs:[...card.querySelectorAll('image')].map(image=>image.getAttribute('href')),
      registeredHref:card.querySelector('[data-anatomy-sprite-v284]')?.getAttribute('data-anatomy-sprite-v284')??null,
      loaded:!!card.querySelector('[data-anatomy-sprite-loaded-v284="true"]'),
      fallbackVisible:!!fallback&&getComputedStyle(fallback).display!=='none',
      fallbackPrimitives:fallback?.querySelectorAll('path,ellipse').length??0,
      missingLabel:card.querySelector('[data-specimen-missing-v282]')?.textContent??null,
      mountedFrame:!!card.querySelector('[data-conservation-mounted]')};
  });
}
function manifest(){
  return {missing:renderer.missingAssets,bodyParts:Object.values(bank.hunterBodyParts).filter(Boolean).length,
    toolLength:HUNT_FIELD_TOOL_LENGTH_V112,sheets:sheetPlans,queueRequests,queueFailures,reducedQueueRequests,
    registrations:HUNT_TROPHY_SPRITE_ART_V284.map(entry=>({...entry,loadedSize:verifiedArt[entry.id]
      ?{width:verifiedArt[entry.id].naturalWidth,height:verifiedArt[entry.id].naturalHeight}:null}))};
}
window.huntTrophyArtV284={ready:true,manifest,sheet,workshop,workshopSnapshot};
