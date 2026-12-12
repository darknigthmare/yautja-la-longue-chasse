import {qaHuntTrophyConservationNativeV288 as native} from '../../app/game/HuntCanvas';
import {defaultSave} from '../../app/game/save';
import {MISSION_BY_ID} from '../../app/game/data';
import {enemyV7ForId} from '../../app/game/enemyRosterV7';
import {startHuntRiteV77} from '../../app/game/systems/ritesOfHuntV77';
import {anatomyFootprintV282} from '../../app/game/systems/anatomyProfilesV282';
import {selectHuntTrophyVictoryV282} from '../../app/game/systems/huntTrophyVictoryV282';
import {resolveHuntFieldWorkPoseV282} from '../../app/game/systems/huntFieldworkPresentationV282';
import {huntTrophySpriteArtV284,queueHuntTrophySpriteArtV284,HUNT_TROPHY_SPRITE_ART_V284} from '../../app/game/systems/huntTrophySpriteArtV284';
import {HUNT_TROPHY_TOOTH_REFERENCES_V288} from '../../app/game/systems/huntTrophySpriteDataV288';
import {HUNT_FIELD_TOOL_LENGTH_V112} from '../../app/game/systems/huntFieldPresentationV112';
import {huntCorpseSourceWorkPointV284} from '../../app/game/systems/huntCorpseSourceWorkPointsV284';
import {huntCorpseSourceRegistrationV282,resolveHuntCorpseSourceMaskV282} from '../../app/game/systems/huntCorpseSourceMasksV282';
import {describeSuspendedCorpseV270} from '../../app/game/systems/huntRitualPresentationV270';
import {resolveHuntSuspendedSourceV283,projectHuntSuspendedSourcePointV283} from '../../app/game/systems/huntSuspendedSourceV283';
import {runTrophyClipPixelsNativeV288} from './hunt-trophy-clips-native-v288.mjs';

const requireThat=(value,message)=>{if(!value)throw Error(message);};
const plain=value=>value==null?null:JSON.parse(JSON.stringify(value));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const matrixPoint=(m,p)=>({x:m.a*p.x+m.c*p.y+m.e,y:m.b*p.x+m.d*p.y+m.f});

/** These scenes start with controlled actors. Damage, work, release, receipt,
 * victory and rendering use production functions and advance through stepGame.
 * No fabricated specimen or assigned victory supplies the artwork test. */
export async function runToothTrophiesNativeV288(){
  const cases=[
    {speciesId:'bad-blood-duelist',parentPartId:'mandible',label:'BAD BLOOD'},
    {speciesId:'xeno-drone',parentPartId:'jaw',label:'XENO DRONE'},
    {speciesId:'hell-hound-stalker',parentPartId:'jaw',label:'HELL-HOUND'},
  ];
  const save=defaultSave('2026-12-11T12:00:00.000Z');save.inventory.fieldToolIds=['flaying-tool'];
  const appearance={...save.appearance,bodyMorphId:'classic',headStyleId:'reference',biomaskId:null};
  const loadout={...save.loadout,weaponIds:['wristblades','plasma-caster'],gearIds:[]},mission=MISSION_BY_ID['jungle-vey'];
  const renderer=await native.createModularHunterCanvasRenderer({appearance,loadout}),bank=renderer.qaBank;
  requireThat(renderer.missingAssets.length===0,'All native hunter textures must load');
  const loads=[];queueHuntTrophySpriteArtV284(bank.huntTrophyArtV284,(url,assign)=>{
    const image=new Image();image.src=url;loads.push(image.decode().then(()=>assign(image)));
  },false);await Promise.all(loads);
  const background=new Image();background.src=native.backgroundPath(mission);await background.decode();bank.background=background;
  // Exact paths from HuntCanvas's existing environmentAssets queue. Loading
  // these lets renderGame display the authored jungle surfaces and supports,
  // instead of the empty bank's geometric texture fallbacks.
  const environmentPaths={treeTrunk:'/game/props/v4/tree-trunk.png',
    vineLadder:'/game/assets/v2/environments/jungle/climbables/vine-ladder.webp',
    platformRoot:'/game/props/v4/root-platform.png',platformStone:'/game/props/v4/ruin-platform.png',
    platformCrown:'/game/props/v4/crown-platform.png',platformExpedition:'/game/props/v4/expedition-platform.png',
    foregroundFerns:'/game/props/v4/foreground-ferns.png'};
  await Promise.all(Object.entries(environmentPaths).map(async([key,path])=>{
    const image=new Image();image.src=path;await image.decode();bank[key]=image;
  }));
  const sheets=['ground','suspended'].map(mode=>{
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1320;
    const context=canvas.getContext('2d',{willReadFrequently:true});
    context.fillStyle='#09110f';context.fillRect(0,0,canvas.width,canvas.height);
    return {mode,canvas,context};
  });
  const encounters=[],ingameCaptures=[];
  const scenarios=['ground','suspended'].flatMap(mode=>cases.map((entry,row)=>({...entry,mode,row})));
  for(const entry of scenarios){
    const {speciesId,parentPartId,label,mode,row}=entry,partId='tooth',action='harvest-tooth',dt=1/60;
    const {context}=sheets.find(sheet=>sheet.mode===mode);
    const bodyId='qa-v288-native-'+mode+'-'+speciesId+'-selected-tooth';
    const source=new Image();source.src=enemyV7ForId(speciesId).sheetPath;await source.decode();bank.enemyV7[speciesId]=source;
    const art=huntTrophySpriteArtV284(speciesId,partId,{stage:'raw'}),held=art&&bank.huntTrophyArtV284[art.id];
    const calibration=HUNT_TROPHY_TOOTH_REFERENCES_V288.find(value=>value.spriteId===art?.id);
    const parent=HUNT_TROPHY_SPRITE_ART_V284.find(value=>value.id===calibration?.parentSpriteId);
    requireThat(art&&held&&calibration&&parent,'The raw selected tooth and its measured parent reference must exist');
    const parentAngle=Math.PI/2-Math.atan2(parent.tip.y-parent.pivot.y,parent.tip.x-parent.pivot.x);
    const parentPixelToWorld=parent.referenceHeightAtSize62/(Math.abs(Math.sin(parentAngle))*parent.alphaBounds.width
      +Math.abs(Math.cos(parentAngle))*parent.alphaBounds.height);
    const expectedCrownWorldSpan=gap(calibration.sourcePivot,calibration.sourceTip)*parentPixelToWorld;
    let game,seed;
    for(seed=0;seed<160;seed++){
      game=native.makeGameState(mission,loadout,save.inventory,'hunter',appearance,false,false,seed,save.exploration);
      if(selectHuntTrophyVictoryV282(`${game.huntRites.runId}:${bodyId}:${partId}`)==='present')break;
    }
    requireThat(seed<160,'The real receipt selector must allow this presentation');
    const sourceId=`${game.huntRites.runId}:${bodyId}`;
    const geometry=()=>JSON.stringify({floorY:game.world.floorY,platforms:game.world.platforms,covers:game.world.covers,
      hazards:game.world.hazards,climbables:game.world.climbables});
    const world=geometry(),player=game.player,floor=game.world.floorY;
    const support=native.carcassSupportsForWorldV112(game.world).find(value=>value.id==='carcass-socket:j-tree-center');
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
    tick(0);const initialX=player.x,admissions=[],transport=[];
    const farLedger=JSON.stringify(game.huntRites);
    player.x=initialX-220;
    const outOfRange=startHuntRiteV77(game.huntRites,bodyId,action,native.riteContextV77(game),{methodV281:'careful'});
    requireThat(!outOfRange.accepted&&JSON.stringify(game.huntRites)===farLedger,'An unreachable tooth cannot start or mutate the ledger');
    player.x=initialX;
    if(mode==='suspended'){
      for(const carryAction of ['carry','hang']){
        const result=startHuntRiteV77(game.huntRites,bodyId,carryAction,native.riteContextV77(game),
          carryAction==='hang'?{supportId:support.id}:{});
        transport.push({action:carryAction,accepted:result.accepted,message:result.message});
        requireThat(result.accepted,`${speciesId} ${carryAction}: ${result.message}`);
        game.huntRites=result.state;game.riteOperationDamageStart=game.damageTaken;native.syncCarcassTransportV112(game);
        for(let i=0;i<1800&&game.huntRites.operation;i++)tick();
        requireThat(!game.huntRites.operation,'The real transport operation must finish');
      }
      const body=game.huntRites.corpses.find(value=>value.id===bodyId);
      requireThat(body.supportId===support.id&&!body.flayed&&!game.huntRites.carryingCorpseId,
        'The real hang receipt owns the unchanged, unflayed source body');
    }
    let started;
    const offsets=[0,8,16,24,32,40,48,56,64,72,80,88,96,-8,-16,-24,-32,-40,-48,-56,-64,-72,-80,-88,-96];
    for(const [offset,facing] of offsets.flatMap(offset=>[[offset,1],[offset,-1]])){
      player.x=initialX+offset;player.facing=facing;
      started=startHuntRiteV77(game.huntRites,bodyId,action,native.riteContextV77(game),{methodV281:'careful'});
      admissions.push({offset,facing,accepted:started.accepted,message:started.message});if(started.accepted)break;
    }
    requireThat(started.accepted,started.message);
    game.huntRites=started.state;game.riteOperationDamageStart=game.damageTaken;native.syncCarcassTransportV112(game);
    game.goreParticles=[];game.particles=[];
    const yOffset=row*440;
    context.fillStyle='#efe7d4';context.font='700 18px system-ui';
    context.fillText('V288 · '+label+' · '+(mode==='ground'?'AU SOL':'SUSPENDU')+' · COUPE → TENUE → VICTOIRE',18,yOffset+28);
    context.fillStyle='#b7c1af';context.font='12px system-ui';
    context.fillText('Même couronne que la référence · taille physique conservée · scène ×1,48 pour lecture · aucun masque de dent du cadavre revendiqué',18,yOffset+50);
    const ledger=()=>JSON.stringify({elapsed:game.elapsed,rites:game.huntRites,victory:game.fieldTrophyVictoryV282});
    const samples=[];
    function sample(title,column){
      const before=ledger(),frame=native.solvePlayerRigFrame(game,player,undefined,undefined,appearance,false,true);
      const rawWork=native.currentHuntFieldWorkV112(game);
      const work=rawWork?resolveHuntFieldWorkPoseV282(native.fieldVictoryRigInputV282(game,rawWork.facing),rawWork).work:null;
      const victory=native.currentFieldTrophyVictoryV282(game);
      const corpse=game.huntRites.corpses.find(value=>value.id===bodyId);
      const contact=huntCorpseSourceWorkPointV284(speciesId,partId),registration=huntCorpseSourceRegistrationV282(speciesId);
      let projectedContact=null;
      if(work){
        if(mode==='suspended'){
          const pose=describeSuspendedCorpseV270({corpse,width:enemy.width,height:enemy.height,elapsed:game.elapsed,reducedMotion:false});
          // Both samples occur after the native 12% settling phase. The measured
          // tooth belongs to the source frame, never to a humanoid placeholder.
          const sourceFrame=resolveHuntSuspendedSourceV283({speciesId,width:enemy.width,height:enemy.height,pose:{...pose,limbSway:0}});
          projectedContact=projectHuntSuspendedSourcePointV283(sourceFrame,contact);
        }else{
          const sourceFrame=resolveHuntCorpseSourceMaskV282({speciesId,corpse,width:enemy.width,height:enemy.height,
            imageSrc:registration.imageSrc,imageWidth:registration.imageWidth,imageHeight:registration.imageHeight});
          projectedContact={x:sourceFrame.origin.x+contact.x*sourceFrame.scale,y:sourceFrame.origin.y+contact.y*sourceFrame.scale};
        }
      }
      const item=game.huntRites.specimensV112.find(value=>value.sourceId===sourceId&&value.partId===partId);
      const x=12+column*396,y=yOffset+72,draws=[];
      const observer=(receiver,record)=>new Proxy(receiver,{get(target,key){const value=Reflect.get(target,key,target);
        if(key==='drawImage')return(...args)=>{record.push({image:args[0],matrix:target.getTransform()});return Reflect.apply(value,target,args);};
        return typeof value==='function'?value.bind(target):value;
      },set(target,key,value){return Reflect.set(target,key,value,target);}});
      const observed=observer(context,draws);
      context.save();context.beginPath();context.rect(x,y,384,350);context.clip();context.fillStyle='#15231d';context.fillRect(x,y,384,350);
      context.fillStyle='#eee3c5';context.font='700 13px system-ui';context.fillText(title,x+12,y+23);
      context.translate(x+162,y+326);context.scale(1.48,1.48);context.translate(-player.x-player.width/2,-player.y-player.height);
      native.drawHuntRiteCorpsesV77(observed,game,bank,'rear');native.drawHunterLayered(observed,game,loadout,appearance,bank,1,false);
      native.drawHuntRiteCorpsesV77(observed,game,bank,'front');context.restore();
      const piece=document.createElement('canvas');piece.width=180;piece.height=180;
      const pc=piece.getContext('2d',{willReadFrequently:true}),piecePaints=[],proxy=observer(pc,piecePaints);
      pc.translate(90-frame.anchors.handGrip.x,70-frame.anchors.handGrip.y);
      const detached=!!victory||!!work&&work.progress>=work.releaseProgress;
      const painted=detached?(victory?native.drawFieldVictoryTrophyV282(proxy,game,bank,frame)
        :native.drawHarvestedSkullInHandV270(proxy,game,bank,frame,work)):false;
      const own=piecePaints.filter(draw=>draw.image===held),pixels=pc.getImageData(0,0,180,180).data;
      let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i])visible++;
      const otherSprites=Object.values(bank.huntTrophyArtV284).filter(image=>image&&image!==held);
      const result={title,ticks,seed,hand:plain(frame.anchors.handGrip),work:plain(work),victory:plain(victory),
        enemySize:{width:enemy.width,height:enemy.height},
        toolDistance:work?gap(frame.anchors.handGrip,work.workPoint):null,gripError:work?gap(frame.anchors.handGrip,work.frontGripTargetV281):null,
        sourceContact:plain(contact),projectedContact,contactError:work?gap(projectedContact,work.incisionPoint):null,
        corpse:plain(corpse),
        nativeHunterPaints:draws.filter(draw=>Object.values(bank.hunterBodyParts).includes(draw.image)).length,
        nativeSourcePaints:draws.filter(draw=>draw.image===source).length,generatedScenePaints:draws.filter(draw=>draw.image===held).length,
        otherGeneratedScenePaints:draws.filter(draw=>otherSprites.includes(draw.image)).length,
        detached,painted,heldPngPaints:own.length,otherHeldPngPaints:piecePaints.filter(draw=>otherSprites.includes(draw.image)).length,
        visibleHeldPixels:visible,expectedCrownWorldSpan,
        measuredCrownWorldSpans:own.map(({matrix:m})=>gap(matrixPoint(m,art.pivot),matrixPoint(m,art.tip))),
        pivotErrors:own.map(({matrix:m})=>gap(matrixPoint(m,art.pivot),{x:90,y:70})),
        specimen:plain(item),receiptCount:game.huntRites.completedEventIds.filter(id=>id===`${action}:${bodyId}`).length,
        matchingItems:game.huntRites.specimensV112.filter(value=>value.id===item?.id).length,
        renderUnchanged:ledger()===before,worldUnchanged:geometry()===world};
      if(column===0||column===2&&speciesId==='bad-blood-duelist'){
        const scene=document.createElement('canvas');scene.width=native.VIEW_WIDTH;scene.height=native.VIEW_HEIGHT;
        native.renderGame(scene.getContext('2d'),game,mission,loadout,appearance,bank,0,1,false);
        const stage=column===0?'cut':'victory';
        ingameCaptures.push({file:`ingame-${mode}-${speciesId}-${stage}.png`,mode,speciesId,stage,
          width:scene.width,height:scene.height,png:scene.toDataURL('image/png'),
          backgroundPath:native.backgroundPath(mission),environmentPaths,ledgerUnchanged:ledger()===before,worldUnchanged:geometry()===world,
          scope:'Production renderGame at native resolution in a controlled encounter, with actual mission background, jungle supports/platforms/ferns, hunter textures and source corpse. The full campaign route and React HUD are not exercised; this fixture does not preload every unrelated game asset.'});
        requireThat(ledger()===before&&geometry()===world,'The full native render must not change receipts or world geometry');
      }
      samples.push(result);return result;
    }
    for(const [column,progress] of [.23,.91].entries()){
      for(let i=0;i<1800&&game.huntRites.operation&&(native.currentHuntFieldWorkV112(game)?.progress??0)<progress-1e-8;i++)tick();
      requireThat(game.huntRites.operation,'The real tooth operation remains active at the sample');
      sample(column?'TENUE · COURONNE DÉTACHÉE':'COUPE · AVANT DÉTACHEMENT',column);
    }
    for(let i=0;i<1800&&game.huntRites.operation;i++)tick();
    requireThat(game.fieldTrophyVictoryV282?.variant==='present','The actual tooth receipt owns its native victory');
    for(let i=0;i<600&&game.fieldTrophyVictoryV282?.elapsed<.95-1e-8;i++)tick();sample('VICTOIRE · MÊME DENT',2);
    const before=JSON.stringify(game.huntRites.specimensV112);for(let i=0;i<6;i++)tick();
    const duplicate=startHuntRiteV77(game.huntRites,bodyId,action,native.riteContextV77(game),{methodV281:'careful'});
    const remainingParent=anatomyFootprintV282(speciesId,parentPartId,game.huntRites.specimensV112.filter(item=>item.sourceId===sourceId));
    const checks=[
      {name:'Native hunter and original corpse render without changing world or ledger',passed:samples.every(value=>
        value.nativeHunterPaints>=14&&value.nativeSourcePaints>=1&&value.renderUnchanged&&value.worldUnchanged)},
      {name:'The detached tooth appears only after release and follows the solved hand through victory',passed:
        samples[0].generatedScenePaints===0&&samples[0].heldPngPaints===0&&samples.slice(1).every(value=>
          value.generatedScenePaints>=1&&value.painted&&value.heldPngPaints===1&&value.pivotErrors.every(error=>error<.001)
          &&(value.visibleHeldPixels>0||speciesId==='xeno-drone'&&expectedCrownWorldSpan<1))},
      {name:'Measured native canvas matrices retain the visible source-crown span, including the subpixel drone tooth',passed:
        samples.slice(1).every(value=>value.measuredCrownWorldSpans.length===1
          &&value.measuredCrownWorldSpans.every(span=>Math.abs(span-expectedCrownWorldSpan)<1e-5))},
      {name:'The registered tooth view is used without substituting a complete jaw or another species',passed:samples.every(value=>
        value.otherGeneratedScenePaints===0&&value.otherHeldPngPaints===0)&&samples[0].toolDistance<=HUNT_FIELD_TOOL_LENGTH_V112-.1+1e-6
        &&samples[1].gripError<1e-4},
      {name:'The real tooth exclusively owns selected-tooth; the remaining jaw excludes the same child',passed:
        JSON.stringify(samples[2].specimen?.anatomyV282.resourceIds)==='["selected-tooth"]'
        &&JSON.stringify(remainingParent?.excludedPartIds)==='["tooth"]'&&!remainingParent.resourceIds.includes('selected-tooth')},
      {name:'One actual raw tooth owns victory and a repeated harvest creates no second item or receipt',passed:
        samples[2].receiptCount===1&&samples[2].matchingItems===1&&samples[2].specimen.stage==='raw'
        &&samples[2].victory.specimenId===samples[2].specimen.id&&!duplicate.accepted
        &&game.huntRites.completedEventIds.length===(mode==='suspended'?2:1)&&JSON.stringify(game.huntRites.specimensV112)===before},
      {name:'The cutting contact follows the measured mouth pixel through the actual corpse transform',passed:
        samples.slice(0,2).every(value=>value.contactError<1e-6&&!!value.corpse.supportId===(mode==='suspended'))},
      {name:'Out-of-range admission is refused and suspension, when used, comes from native carry and hang rites',passed:
        !outOfRange.accepted&&(mode==='ground'?transport.length===0:transport.length===2&&transport.every(value=>value.accepted)
          &&samples.every(value=>value.corpse.supportId===support.id&&!value.corpse.flayed))},
    ];
    requireThat(checks.every(check=>check.passed),speciesId+': '+JSON.stringify(checks.filter(check=>!check.passed)));
    encounters.push({mode,speciesId,partId,parentPartId,rawImageSrc:art.imageSrc,rawImageSha256:art.sha256,
      sourceClip:plain(art.sourceClip),calibration:plain(calibration),expectedCrownWorldSpan,remainingParent:plain(remainingParent),
      outOfRange:{accepted:outOfRange.accepted,message:outOfRange.message},transport,admissions,samples,checks});
  }
  const sourceClipChecks=await runTrophyClipPixelsNativeV288();
  return {sheets:sheets.map(({mode,canvas})=>({mode,png:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height})),encounters,
    ingameCaptures,sourceClipChecks,
    scope:'Six controlled encounters, three ground and three suspended, using native carry/hang/harvest rites, stepGame, rig and draws. Source-reference size and visible mouth contact are measured. A subpixel crown may be hidden at native field scale; the UI has a larger inspection preview. No independently measured mask removes the tiny tooth from the flattened corpse cell.'};
}
