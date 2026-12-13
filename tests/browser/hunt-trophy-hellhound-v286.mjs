import {qaHuntTrophyConservationNativeV285 as native} from '../../app/game/HuntCanvas';
import {defaultSave} from '../../app/game/save';
import {MISSION_BY_ID} from '../../app/game/data';
import {enemyV7ForId} from '../../app/game/enemyRosterV7';
import {startHuntRiteV77} from '../../app/game/systems/ritesOfHuntV77';
import {anatomyFootprintV282} from '../../app/game/systems/anatomyProfilesV282';
import {selectHuntTrophyVictoryV282} from '../../app/game/systems/huntTrophyVictoryV282';
import {resolveHuntFieldWorkPoseV282} from '../../app/game/systems/huntFieldworkPresentationV282';
import {huntCorpseSourceWorkPointV284,huntCorpseSourceWorkSocketV284} from '../../app/game/systems/huntCorpseSourceWorkPointsV284';
import {huntTrophySpriteArtV284,queueHuntTrophySpriteArtV284} from '../../app/game/systems/huntTrophySpriteArtV284';
import {HUNT_FIELD_TOOL_LENGTH_V112} from '../../app/game/systems/huntFieldPresentationV112';

const requireThat=(value,message)=>{if(!value)throw Error(message);};
const plain=value=>value==null?null:JSON.parse(JSON.stringify(value));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const missingTooth=claim=>JSON.stringify(claim?.excludedPartIds)==='["tooth"]'
  &&Array.isArray(claim?.resourceIds)&&!claim.resourceIds.includes('selected-tooth');

/** A separate controlled native encounter: the tooth is genuinely harvested
 * first, its own victory ends through stepGame, then the partial jaw follows.
 * No specimen, anatomy claim, stage or victory is assigned by this fixture. */
export async function runHellHoundPartialNativeV286(){
  const speciesId='hell-hound-stalker',partId='jaw',action='harvest-jaw',childAction='harvest-tooth';
  const bodyId='qa-v286-native-hellhound-partial-jaw',dt=1/60;
  const save=defaultSave('2026-12-11T12:00:00.000Z');save.inventory.fieldToolIds=['flaying-tool'];
  const appearance={...save.appearance,bodyMorphId:'classic',headStyleId:'reference',biomaskId:null};
  const loadout={...save.loadout,weaponIds:['wristblades','plasma-caster'],gearIds:[]},mission=MISSION_BY_ID['jungle-vey'];
  const renderer=await native.createModularHunterCanvasRenderer({appearance,loadout}),bank=renderer.qaBank;
  requireThat(renderer.missingAssets.length===0,'All native hunter textures must load');
  const source=new Image();source.src=enemyV7ForId(speciesId).sheetPath;await source.decode();bank.enemyV7[speciesId]=source;
  const loads=[];queueHuntTrophySpriteArtV284(bank.huntTrophyArtV284,(url,assign)=>{
    const image=new Image();image.src=url;loads.push(image.decode().then(()=>assign(image)));
  },false);await Promise.all(loads);
  const art=huntTrophySpriteArtV284(speciesId,partId,{stage:'raw',excludedPartIds:['tooth']});
  const intactArt=huntTrophySpriteArtV284(speciesId,partId,{stage:'raw'});
  const held=art&&bank.huntTrophyArtV284[art.id],intactHeld=intactArt&&bank.huntTrophyArtV284[intactArt.id];
  requireThat(art&&held&&intactArt&&intactHeld,'Both raw jaw registrations must load through the native shared bank');
  requireThat(JSON.stringify(art.excludedPartIds)==='["tooth"]'&&art.id!==intactArt.id&&art.sha256!==intactArt.sha256,
    'The partial PNG must have its own exact toothless footprint and source bytes');
  requireThat(new URL(held.currentSrc||held.src).pathname===art.imageSrc
    &&held.naturalWidth===art.imageWidth&&held.naturalHeight===art.imageHeight,
  'The native bank must hold the exact registered partial PNG');
  let game,seed;
  for(seed=0;seed<160;seed++){
    game=native.makeGameState(mission,loadout,save.inventory,'hunter',appearance,false,false,seed,save.exploration);
    if(selectHuntTrophyVictoryV282(`${game.huntRites.runId}:${bodyId}:${partId}`)==='present')break;
  }
  requireThat(seed<160,'The native receipt selector must allow this presentation');
  const sourceId=`${game.huntRites.runId}:${bodyId}`;
  const geometry=()=>JSON.stringify({floorY:game.world.floorY,platforms:game.world.platforms,covers:game.world.covers,
    hazards:game.world.hazards,climbables:game.world.climbables});
  const world=geometry(),player=game.player,floor=game.world.floorY;
  const support=native.carcassSupportsForWorldV112(game.world).find(entry=>entry.id==='carcass-socket:j-tree-center');
  requireThat(support,'Use the authored jungle support location');
  Object.assign(player,{x:support.x-45-player.width/2,y:floor-player.height,previousY:floor-player.height,
    grounded:true,climbing:false,velocityX:0,velocityY:0,facing:1,health:player.maxHealth,maskOn:false});
  const enemy=native.makeEnemy(bodyId,speciesId,mission.id,support.x-15,game.world.width,80,10,0,1,1);
  Object.assign(enemy,{x:player.x+player.width/2+30-enemy.width/2,y:floor-enemy.height,health:80,maxHealth:80,scanned:true});
  game.enemies=[enemy];game.elapsed=1;game.phase='tracking';
  game.insertion.patrolIds=[];game.insertion.alertedIds=[];game.insertion.companions=[];
  native.damageEnemy(game,mission,enemy,80,'melee');
  const input={pressed:new Set(),keyboardHeld:new Set(),touchHeld:new Set(),gamepadHeld:new Set(),
    previousGamepadButtons:[],activeGamepadIndex:null,gamepadNeedsNeutral:true,gamepadDialogActions:[],pointerScreen:null};
  let ticks=0;const tick=(delta=dt)=>{native.stepGame(game,mission,loadout,save.inventory,appearance,'hunter',input,delta,()=>{});ticks++;};
  tick(0);const initialX=player.x,admissions=[];
  function begin(nextAction){
    let started;
    for(const [offset,facing] of [[0,1],[8,1],[16,1],[24,1],[32,1],[40,1],[48,1],[56,-1],[64,-1],[72,-1]]){
      player.x=initialX+offset;player.facing=facing;
      started=startHuntRiteV77(game.huntRites,bodyId,nextAction,native.riteContextV77(game),{methodV281:'careful'});
      admissions.push({action:nextAction,offset,facing,accepted:started.accepted,message:started.message});
      if(started.accepted)break;
    }
    requireThat(started.accepted,started.message);
    game.huntRites=started.state;game.riteOperationDamageStart=game.damageTaken;
    native.syncCarcassTransportV112(game);
  }
  game.goreParticles=[];game.particles=[];
  begin(childAction);
  const childStartTick=ticks;
  for(let i=0;i<1800&&game.huntRites.operation;i++)tick();
  requireThat(!game.huntRites.operation,'The real tooth operation must finish before the jaw begins');
  const child=plain(game.huntRites.specimensV112.find(entry=>entry.sourceId===sourceId&&entry.partId==='tooth'));
  requireThat(child&&child.stage==='raw'&&child.anatomyV282?.resourceIds.includes('selected-tooth'),
    'The tooth must be a real raw specimen owning its selected anatomical resource');
  const childReceiptTick=ticks,childVictoryStart=plain(native.currentFieldTrophyVictoryV282(game));
  requireThat(childVictoryStart?.specimenId===child.id,'The actual tooth receipt must own its native victory');
  let childVictoryFinalFrame=null,childVictoryCompletedNaturally=false;
  for(let i=0;i<600&&game.fieldTrophyVictoryV282;i++){
    childVictoryFinalFrame=plain(game.fieldTrophyVictoryV282);tick();
    if(!game.fieldTrophyVictoryV282)childVictoryCompletedNaturally=
      childVictoryFinalFrame.elapsed+dt>=childVictoryFinalFrame.duration-1e-8;
  }
  requireThat(childVictoryCompletedNaturally&&!game.fieldTrophyVictoryV282,
    'The tooth victory must reach its authored duration naturally, without replacement or forced cancellation');
  const childEvidence={specimen:child,startTick:childStartTick,receiptTick:childReceiptTick,
    victoryStart:childVictoryStart,victoryFinalFrame:childVictoryFinalFrame,victoryCompletedNaturally:childVictoryCompletedNaturally,
    victoryEndTick:ticks,receiptCount:game.huntRites.completedEventIds.filter(id=>id===`${childAction}:${bodyId}`).length};
  const beforeJaw=anatomyFootprintV282(speciesId,partId,game.huntRites.specimensV112.filter(entry=>entry.sourceId===sourceId));
  requireThat(missingTooth(beforeJaw),'The real tooth ledger must close the jaw footprint before its operation starts');
  begin(action);
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=440;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  context.fillStyle='#09110f';context.fillRect(0,0,1200,440);context.fillStyle='#efe7d4';context.font='700 19px system-ui';
  context.fillText('V286 · HELL-HOUND · MÂCHOIRE SANS CROC · COUPE → TENUE → VICTOIRE',18,30);
  context.fillStyle='#b7c1af';context.font='12px system-ui';
  context.fillText('Croc prélevé et conservé séparément · victoire du croc achevée · stepGame et rig natifs · contact (187, 121)',18,53);
  const ledger=()=>JSON.stringify({elapsed:game.elapsed,rites:game.huntRites,victory:game.fieldTrophyVictoryV282});
  const samples=[];
  function sample(label,index){
    const before=ledger(),frame=native.solvePlayerRigFrame(game,player,undefined,undefined,appearance,false,true);
    const rawWork=native.currentHuntFieldWorkV112(game);
    const work=rawWork?resolveHuntFieldWorkPoseV282(native.fieldVictoryRigInputV282(game,rawWork.facing),rawWork).work:null;
    const victory=native.currentFieldTrophyVictoryV282(game),corpse=game.huntRites.corpses.find(entry=>entry.id===bodyId);
    const expectedSocket=huntCorpseSourceWorkSocketV284({speciesId,partId,corpse,width:enemy.width,height:enemy.height});
    const item=game.huntRites.specimensV112.find(entry=>entry.sourceId===sourceId&&entry.partId===partId);
    const claim=item?.anatomyV282??anatomyFootprintV282(speciesId,partId,
      game.huntRites.specimensV112.filter(entry=>entry.sourceId===sourceId));
    const selectedArt=huntTrophySpriteArtV284(speciesId,partId,{stage:item?.stage??'raw',excludedPartIds:claim?.excludedPartIds});
    const x=12+index*396,y=74,draws=[];
    const observed=new Proxy(context,{get(receiver,key){const value=Reflect.get(receiver,key,receiver);
      if(key==='drawImage')return(...args)=>{draws.push(args[0]);return Reflect.apply(value,receiver,args);};
      return typeof value==='function'?value.bind(receiver):value;
    },set(receiver,key,value){return Reflect.set(receiver,key,value,receiver);}});
    context.save();context.beginPath();context.rect(x,y,384,350);context.clip();context.fillStyle='#15231d';context.fillRect(x,y,384,350);
    context.fillStyle='#eee3c5';context.font='700 13px system-ui';context.fillText(label,x+12,y+23);
    context.translate(x+162,y+326);context.scale(1.48,1.48);context.translate(-player.x-player.width/2,-player.y-player.height);
    native.drawHuntRiteCorpsesV77(observed,game,bank,'rear');native.drawHunterLayered(observed,game,loadout,appearance,bank,1,false);
    native.drawHuntRiteCorpsesV77(observed,game,bank,'front');context.restore();
    const piece=document.createElement('canvas');piece.width=180;piece.height=180;
    const pc=piece.getContext('2d',{willReadFrequently:true}),piecePaints=[];
    const proxy=new Proxy(pc,{get(receiver,key){const value=Reflect.get(receiver,key,receiver);
      if(key==='drawImage')return(...args)=>{piecePaints.push({image:args[0],matrix:receiver.getTransform()});return Reflect.apply(value,receiver,args);};
      return typeof value==='function'?value.bind(receiver):value;
    },set(receiver,key,value){return Reflect.set(receiver,key,value,receiver);}});
    pc.translate(90-frame.anchors.handGrip.x,70-frame.anchors.handGrip.y);
    const detached=!!victory||!!work&&work.progress>=work.releaseProgress;
    const painted=detached?(victory?native.drawFieldVictoryTrophyV282(proxy,game,bank,frame)
      :native.drawHarvestedSkullInHandV270(proxy,game,bank,frame,work)):false;
    const own=piecePaints.filter(draw=>draw.image===held),pixels=pc.getImageData(0,0,180,180).data;
    let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])visible++;
    const retainedChild=game.huntRites.specimensV112.find(entry=>entry.id===child.id);
    const result={label,ticks,seed,enemySize:{width:enemy.width,height:enemy.height},hand:plain(frame.anchors.handGrip),
      work:plain(work),victory:plain(victory),expectedSocket,incisionError:work?gap(work.incisionPoint,expectedSocket):null,
      toolDistance:work?gap(frame.anchors.handGrip,work.workPoint):null,gripError:work?gap(frame.anchors.handGrip,work.frontGripTargetV281):null,
      nativeHunterPaints:draws.filter(image=>Object.values(bank.hunterBodyParts).includes(image)).length,
      nativeSourcePaints:draws.filter(image=>image===source).length,generatedScenePaints:draws.filter(image=>image===held).length,
      intactJawScenePaints:draws.filter(image=>image===intactHeld).length,
      detached,painted,heldPngPaints:own.length,intactJawHeldPaints:piecePaints.filter(draw=>draw.image===intactHeld).length,
      visibleHeldPixels:visible,pivotErrors:own.map(({matrix:m})=>Math.hypot(
        m.a*art.pivot.x+m.c*art.pivot.y+m.e-90,m.b*art.pivot.x+m.d*art.pivot.y+m.f-70)),
      anatomyClaim:plain(claim),selectedArtId:selectedArt?.id??null,selectedArtExclusions:plain(selectedArt?.excludedPartIds),
      specimen:plain(item),receiptCount:game.huntRites.completedEventIds.filter(id=>id===`${action}:${bodyId}`).length,
      matchingItems:game.huntRites.specimensV112.filter(entry=>entry.id===item?.id).length,
      retainedChild:plain(retainedChild),childUnchanged:JSON.stringify(retainedChild)===JSON.stringify(child),
      childReceiptCount:game.huntRites.completedEventIds.filter(id=>id===`${childAction}:${bodyId}`).length,
      renderUnchanged:ledger()===before,worldUnchanged:geometry()===world};
    samples.push(result);return result;
  }
  for(const [index,progress] of [.23,.91].entries()){
    for(let i=0;i<1800&&game.huntRites.operation&&(native.currentHuntFieldWorkV112(game)?.progress??0)<progress-1e-8;i++)tick();
    requireThat(game.huntRites.operation,'The real jaw operation remains active at the sample');
    sample(index?'TENUE · EMPREINTE PARTIELLE':'COUPE · CROC DÉJÀ PRÉLEVÉ',index);
  }
  for(let i=0;i<1800&&game.huntRites.operation;i++)tick();
  requireThat(game.fieldTrophyVictoryV282?.variant==='present','The accepted jaw receipt must trigger its selected native victory');
  for(let i=0;i<600&&game.fieldTrophyVictoryV282?.elapsed<.95-1e-8;i++)tick();sample('VICTOIRE · MÊME PRISE',2);
  const before=JSON.stringify(game.huntRites.specimensV112);for(let i=0;i<6;i++)tick();
  const duplicateJaw=startHuntRiteV77(game.huntRites,bodyId,action,native.riteContextV77(game),{methodV281:'careful'});
  const duplicateTooth=startHuntRiteV77(game.huntRites,bodyId,childAction,native.riteContextV77(game),{methodV281:'careful'});
  const point=huntCorpseSourceWorkPointV284(speciesId,partId);
  const checks=[
    {name:'The real tooth is harvested first and its own native victory reaches its authored duration',
      passed:childEvidence.receiptCount===1&&childEvidence.victoryCompletedNaturally&&childEvidence.victoryEndTick>childEvidence.receiptTick},
    {name:'The partial jaw retains the registered source contact (187,121) through the actual corpse transform',
      passed:point.x===187&&point.y===121&&samples.slice(0,2).every(entry=>entry.incisionError<1e-8)},
    {name:'Native roster dimensions, modular hunter and original corpse render without changing world or ledger',
      passed:samples.every(entry=>entry.enemySize.width===108&&entry.enemySize.height===78&&entry.nativeHunterPaints>=14
        &&entry.nativeSourcePaints>=1&&entry.renderUnchanged&&entry.worldUnchanged)},
    {name:'Cut has no detached PNG; held and victory use the exact partial PNG at the solved hand pivot',
      passed:samples[0].toolDistance<=HUNT_FIELD_TOOL_LENGTH_V112-.1+1e-6&&samples[0].generatedScenePaints===0
        &&samples[1].gripError<1e-4&&samples.slice(1).every(entry=>entry.generatedScenePaints>=1&&entry.painted
          &&entry.heldPngPaints>=1&&entry.visibleHeldPixels>0&&entry.pivotErrors.every(error=>error<.001))},
    {name:'Every jaw sample owns exactly the toothless footprint and never draws an intact jaw PNG',
      passed:samples.every(entry=>missingTooth(entry.anatomyClaim)&&entry.selectedArtId===art.id
        &&JSON.stringify(entry.selectedArtExclusions)==='["tooth"]'&&entry.intactJawScenePaints===0&&entry.intactJawHeldPaints===0)},
    {name:'The separately harvested tooth stays identical and distinct throughout the jaw work and victory',
      passed:samples.every(entry=>entry.childUnchanged&&entry.childReceiptCount===1&&entry.retainedChild.id===child.id)
        &&samples[2].specimen.id!==child.id&&samples[2].specimen.sourceId===child.sourceId},
    {name:'One actual raw partial jaw owns victory and neither physical child nor parent can be harvested twice',
      passed:samples[2].receiptCount===1&&samples[2].matchingItems===1&&samples[2].specimen.stage==='raw'
        &&samples[2].victory.specimenId===samples[2].specimen.id&&!duplicateJaw.accepted&&!duplicateTooth.accepted
        &&game.huntRites.completedEventIds.length===2&&JSON.stringify(game.huntRites.specimensV112)===before},
  ];
  requireThat(checks.every(check=>check.passed),JSON.stringify(checks.filter(check=>!check.passed)));
  return {png:canvas.toDataURL('image/png'),width:1200,height:440,speciesId,partId,sourceContact:point,
    rawImageSrc:art.imageSrc,rawImageSha256:art.sha256,excludedPartIds:['tooth'],intactImageSrc:intactArt.imageSrc,
    admissions,childEvidence,samples,checks,
    scope:'Separate controlled field encounter using real rites, stepGame, rig and draws. The partial-parent PNG and ledger are checked; the flattened death cell has no independently measured tooth mask.'};
}
