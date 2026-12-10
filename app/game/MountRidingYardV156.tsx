"use client";
import {useCallback,useEffect,useRef,useState,type PointerEvent} from 'react';
import type {ControlBindings,ControlActionId} from './systems/controlBindings';
import {matchingControlActions} from './systems/controlBindings';
import {MobilityHeldControls,MobilityPadGate,type MobilityControl} from './systems/mobility/controls';
import {controlActionShortcut} from './controlBindingLabels';
import {COURSE_STEP,COURSE_MAX_TICKS,MOBILITY_YARD,mobilityYardNpcs,type MobilityInput} from './systems/mobility/course';
import {emptyMobilityLevels,mobilityDefinition,mobilityStats} from './systems/mobility/catalogue';
import {
 MountRideControllerV156,mountRideArenaV156,mountRideAtDepotV156,mountRideHaltedV156,mountRidePassedV156,
 type MountRidesV156,type MountRideWriterV156,
} from './systems/mobility/mountRidingV156';
import {MOUNT_FATIGUE_REFUSAL_V153} from './systems/mobility/mountsV153';
import {mountExpeditionV153} from './systems/mobility/mountExpeditionsV153';
import {mountEscortGuideXIX,mountTerrainForIdXVIII} from './systems/mobility/mountTerrainXVIII';
import MountTerrainMapXVIII from './MountTerrainMapXVIII';
import {
 KHA_RHA_PORTRAIT_V156, WAR_KHA_RHA_ID_V156, WAR_KHA_RHA_PORTRAIT_V156,
 MOUNT_TOURNAMENT_CHARGE_GATE_V156, MOUNT_TOURNAMENT_MAX_TICKS_V156, MOUNT_TOURNAMENT_MAX_IMPACTS_V156,
} from './systems/mobility/mountTournamentV156';
import type {GameSfxId} from './sound';
import type {SceneAudioPort} from './systems/sceneAudio';
import {createMobilityAudio} from './systems/mobility/audio';
import {renderAnimalAppearance} from './animalAppearanceCanvas';
import {mountAppearanceArt} from './mountAppearanceArt';
import type {AnimalAppearance} from './systems/animalAppearance';
import type {ArmorId,GearId,HunterAppearance,WeaponId} from './types';
import type {PlayerProstheticsVisualV1} from './playerProstheticsVisualV1';
import MountedHunterPreview,{useMountedReducedMotion} from './MountedHunterPreview';
import {mountedActionDuration,mountedCompositionBounds,userHunterMountAnimation,userMountGaitFromSpeed} from './userHunterMountAnimations';
import {MountRideTransitionV156,type MountRideFinishV156} from './systems/mobility/mountRideTransitionV156';
import styles from './MobilityGarage.module.css';
const actionControls:Partial<Record<ControlActionId,MobilityControl>>={
 'hunt.moveUp':'forward','hunt.moveDown':'reverse','hunt.moveLeft':'left','hunt.moveRight':'right',
 'hunt.jump':'brake','hunt.aim':'boost',
};
interface Props {state:MountRidesV156;appearance?:AnimalAppearance;riderAppearance?:HunterAppearance;riderProstheticsVisualV1?:PlayerProstheticsVisualV1|null;riderArmorId?:ArmorId;riderGauntletVariantId?:string;riderWeaponIds?:readonly WeaponId[];riderGearIds?:readonly GearId[];bindings:ControlBindings;suspended:boolean;onCommand:MountRideWriterV156;onSound?:(id:GameSfxId)=>void;createSceneAudio?:()=>SceneAudioPort|null}
/**
 * V156 : sortie montée sur l'aire des convois. Même géométrie, mêmes balises,
 * même trafic et mêmes commandes que l'aire des machines (constantes de
 * course.ts) ; composant séparé pour ne pas toucher à la conduite des engins.
 * Le Kha’Rha historique conserve son repère. Les nouvelles montures affichent leur portrait de référence.
 */
export default function MountRidingYardV156(props:Props){
 const [controller]=useState(()=>new MountRideControllerV156(props.state));
 const [course,setCourse]=useState(controller.predicted),[paused,setPaused]=useState(true),[notice,setNotice]=useState(controller.message),[dismount,setDismount]=useState(false),[padNeutral,setPadNeutral]=useState(false);
 const latest=useRef(props),pauseRef=useRef(true),held=useRef(new MobilityHeldControls()),padGate=useRef(new MobilityPadGate()),neutralRef=useRef(false),canvasRef=useRef<SVGSVGElement|null>(null);
 const active=props.state.active!;
 const model=mobilityDefinition(active.mountId)!;
 const tournament=active.arena==='war-beasts';
 const arena=mountRideArenaV156(active.arena,active.mountId);
 const outlands=arena.id==='outlands';
 const terrain=course.terrain;
 const visualMount=!terrain&&props.riderAppearance?userHunterMountAnimation(props.appearance?.ridingVisual):null;
 const reducedMotion=useMountedReducedMotion();
 const reducedRef=useRef(reducedMotion);
 useEffect(()=>{reducedRef.current=reducedMotion;},[reducedMotion]);
 const [riderTransition]=useState(()=>new MountRideTransitionV156(Boolean(visualMount),controller.predicted.tick));
 const [rider,setRider]=useState(()=>riderTransition.snapshot);
 const [showRider,setShowRider]=useState(false);
 const visualFacing:1|-1=Math.cos(course.heading)>=0?1:-1;
 const visualBounds=visualMount?mountedCompositionBounds(visualMount,visualFacing):null;
 const visualScale=visualBounds?150/visualBounds.height:1;
 const visualGait=userMountGaitFromSpeed(course.speed,mobilityStats(active.mountId,emptyMobilityLevels(),100-course.injury,0).speed);
 // The existing 700 ms impact cooldown starts on the impact tick; the drawn
 // reaction starts at its first image while ride transitions retain priority.
 const impactElapsedMs=Math.max(0,(.7-course.hitCooldown)*1000);
 const impactDuration=visualMount?mountedActionDuration(visualMount,'hurt'):450;
 const reacting=course.hitCooldown>0&&impactElapsedMs<impactDuration;
 const visualHurt=reacting?Math.sin(Math.min(1,impactElapsedMs/impactDuration)*Math.PI):0;
 const visualAction=rider.phase==='mounting'?'mount':rider.phase==='dismounting'?'dismount':rider.phase==='grounded'?'dismount':reacting?'hurt':visualGait;
 const visualCycleMs=reducedMotion||rider.moving||rider.phase==='grounded'?0:reacting?impactElapsedMs:course.tick*COURSE_STEP*1000;
 const flight=terrain?.kind==='flight'?terrain:null;
 const burrow=terrain?.kind==='burrow'?terrain:null;
 const terrainLayout=mountTerrainForIdXVIII(active.arena);
 const guide=mountEscortGuideXIX(course);
 const terrainObjective=guide?.objective??terrainLayout?.gates[course.checkpoint]?.title;
 const altitude=flight?.height??0;
 const exit=flight?'la corniche':burrow?'le refuge':'le sas';
 const returnLabel=flight?'Quitter la selle sur la corniche':burrow?'Quitter la selle au refuge':'Mettre pied à terre au sas';
 const originalPortrait=tournament?KHA_RHA_PORTRAIT_V156:active.mountId===WAR_KHA_RHA_ID_V156
  ? WAR_KHA_RHA_PORTRAIT_V156 : mountExpeditionV153(active.mountId)?.portrait;
 const sprite=mountAppearanceArt(active.mountId);
 const {coat=null,marking='none',harness=null}=props.appearance??{};
 const painted=coat!==null||marking!=='none'||harness!==null;
 const paintKey=painted?`${sprite?.imagePath}:${coat}:${marking}:${harness}`:null;
 const [paintedPortrait,setPaintedPortrait]=useState<{key:string;url:string}|null>(null);
 const portrait=paintedPortrait&&paintedPortrait.key===paintKey?paintedPortrait.url:originalPortrait;
 useEffect(()=>{
  if(!paintKey||!sprite)return;
  const image=new Image();
  image.onload=()=>{
   const result=renderAnimalAppearance(image,{coat,marking,harness},sprite);
   if(result)setPaintedPortrait({key:paintKey,url:result.toDataURL()});
  };
  image.src=sprite.imagePath;
  return()=>{image.onload=null;};
 },[paintKey,sprite,coat,marking,harness]);
 const sceneAudio=useRef<ReturnType<typeof createMobilityAudio>|null>(null);
 useEffect(()=>{latest.current=props;},[props]);
 const clear=()=>{held.current.clear();padGate.current.reset();neutralRef.current=false;setPadNeutral(false);};
 const flush=()=>{const ok=controller.flush(latest.current.onCommand);setCourse({...controller.predicted});setNotice(controller.message);if(!ok){pauseRef.current=true;setPaused(true);}return ok;};
 const pause=()=>{pauseRef.current=true;setPaused(true);sceneAudio.current?.stop();clear();if(flush())setNotice('Chevauchée en pause · dernières foulées enregistrées.');};
 const completeFinish=useCallback(()=>{
  const state=controller.confirmed,current=latest.current.state;
  if(latest.current.suspended||controller.blocked||riderTransition.blocked)return;
  if(!state.active||current.ownerCreatedAt!==state.ownerCreatedAt||current.revision>state.revision||current.active?.id!==state.active.id){
   riderTransition.block();setRider(riderTransition.snapshot);
   pauseRef.current=true;setPaused(true);setNotice('Registre actualisé ailleurs : la descente est interrompue sans nouvelle écriture.');return;
  }
  const type=riderTransition.claimFinish();if(!type)return;
  pauseRef.current=true;setPaused(true);sceneAudio.current?.stop();
  let result;
  try{result=latest.current.onCommand({type,rideId:state.active.id,ownerCreatedAt:state.ownerCreatedAt,expectedRevision:state.revision});}
  catch{result={accepted:false,state:null,message:'Écriture indisponible. La sortie est conservée ; tu peux réessayer de descendre.'};}
  const confirmed=result.accepted&&result.state?.ownerCreatedAt===state.ownerCreatedAt&&result.state.revision===state.revision+1&&!result.state.active;
  if(!confirmed){
   riderTransition.stayMounted();
   if(result.accepted){riderTransition.block();setNotice('Accusé de retour incohérent : chevauchée arrêtée sans nouvelle tentative automatique.');}
   else setNotice(result.message);
  }else setNotice(result.message);
  setRider(riderTransition.snapshot);setDismount(false);
 },[controller,riderTransition,setRider]);
 useEffect(()=>{
  let frame=0,last=0,accumulator=0,lastPaint=0;
  const flushNow=()=>{const ok=controller.flush(latest.current.onCommand);if(!ok){pauseRef.current=true;setPaused(true);sceneAudio.current?.stop();setNotice(controller.message);}setCourse({...controller.predicted});return ok;};
  const halt=()=>{pauseRef.current=true;setPaused(true);sceneAudio.current?.stop();held.current.clear();padGate.current.reset();neutralRef.current=false;setPadNeutral(false);accumulator=0;if(flushNow())setNotice('Chevauchée en pause · dernières foulées enregistrées.');};
  const key=(event:KeyboardEvent,down:boolean)=>{
   const source=`key:${event.code || event.key}`;
   if(!down){held.current.release(source);return;}
   if(event.defaultPrevented || latest.current.suspended)return;
   const target=event.target as HTMLElement|null;
   if(target?.closest('input,textarea,select,[contenteditable="true"]'))return;
   const actions=matchingControlActions('hunt',event,latest.current.bindings);
   if(actions.includes('hunt.pause')){if(!event.repeat){event.preventDefault();halt();}return;}
   const controls=actions.map(a=>a==='hunt.interact'&&controller.predicted.terrain?.kind==='burrow'?'interact':actionControls[a])
    .filter((c):c is MobilityControl=>Boolean(c));
   if(controls.length&&!pauseRef.current&&riderTransition.canRide){event.preventDefault();held.current.press(source,controls);}
  };
  const down=(e:KeyboardEvent)=>key(e,true),up=(e:KeyboardEvent)=>key(e,false);
  const visibility=()=>{if(document.hidden)halt();};
  const unload=(e:BeforeUnloadEvent)=>{halt();if(controller.pending.length){e.preventDefault();e.returnValue='';}};
  const draw=(now:number)=>{
   frame=requestAnimationFrame(draw);
   const elapsed=last?Math.min((now-last)/1000,.1):0;last=now;
   if(latest.current.suspended||document.hidden||!document.hasFocus()){if(!pauseRef.current)halt();return;}
   if(pauseRef.current||controller.blocked||riderTransition.blocked){accumulator=0;return;}
   const current=latest.current.state;
   if(current.ownerCreatedAt!==controller.confirmed.ownerCreatedAt||current.revision>controller.confirmed.revision||current.active?.id!==controller.confirmed.active?.id){halt();riderTransition.block();setRider(riderTransition.snapshot);setNotice('Registre actualisé ailleurs : relis la chevauchée sauvegardée avant de reprendre.');return;}
   let pads:(Gamepad|null)[]=[];try{pads=Array.from(navigator.getGamepads?.()??[]);}catch{/* Entrée indisponible : aucune commande maintenue. */}
   const sample=padGate.current.sample(pads);
   if(neutralRef.current!==sample.waitingForNeutral){neutralRef.current=sample.waitingForNeutral;setPadNeutral(neutralRef.current);}
   if(sample.pauseRequested){halt();setNotice('Manette interrompue ou pause demandée : chevauchée enregistrée.');return;}
   if(!riderTransition.canRide){
    accumulator=0;held.current.clear();
    riderTransition.advance(elapsed*1000,reducedRef.current);
    setRider(riderTransition.snapshot);
    if(riderTransition.phase==='ready-to-finish')completeFinish();
    else if(riderTransition.canRide){padGate.current.reset();setNotice('En selle · la chevauchée peut commencer.');}
    return;
   }
   const resolved=held.current.resolve(sample.input);
   const input:MobilityInput={...resolved,interact:controller.predicted.terrain?.kind==='burrow'&&resolved.interact};
   accumulator+=elapsed;
   let steps=0;
   while(accumulator>=COURSE_STEP&&steps++<6){
    const before=controller.predicted;
    if(!controller.step(input))break;
    const after=controller.predicted;
    if (sceneAudio.current) sceneAudio.current.ride(before,after);
    else {
     if(after.impacts>before.impacts||after.panicked!==before.panicked)latest.current.onSound?.('hit');
     if(after.checkpoint>before.checkpoint)latest.current.onSound?.('objective');
    }
    accumulator-=COURSE_STEP;
    if(controller.pending.length===30&&!flushNow())break;
    if(after.tick>=COURSE_MAX_TICKS){halt();setNotice('Limite de sortie atteinte : revenir au sas ou mettre pied à terre.');break;}
   }
   if(now-lastPaint>50){lastPaint=now;setCourse({...controller.predicted});}
  };
  document.addEventListener('keydown',down,true);document.addEventListener('keyup',up);window.addEventListener('blur',halt);
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',halt);window.addEventListener('beforeunload',unload);
  frame=requestAnimationFrame(draw);
  return()=>{cancelAnimationFrame(frame);sceneAudio.current?.dispose();sceneAudio.current=null;document.removeEventListener('keydown',down,true);document.removeEventListener('keyup',up);window.removeEventListener('blur',halt);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',halt);window.removeEventListener('beforeunload',unload);};
 },[controller,riderTransition,completeFinish,setRider]);
 const finish=(type:MountRideFinishV156)=>{
  if(props.suspended||controller.blocked||riderTransition.blocked||riderTransition.moving||riderTransition.finish)return;
  pause();if(!flush()||!controller.confirmed.active||!riderTransition.beginFinish(type))return;
  riderTransition.advance(0,reducedMotion);setRider(riderTransition.snapshot);setDismount(false);
  if(riderTransition.phase==='ready-to-finish'){completeFinish();return;}
  pauseRef.current=false;setPaused(false);setNotice('Descente en cours · la sortie sera enregistrée une fois au sol.');canvasRef.current?.focus();
 };
 const cancelFinish=()=>{
  if(riderTransition.phase!=='dismounting')return;
  pause();riderTransition.stayMounted();setRider(riderTransition.snapshot);setNotice('Descente annulée · le cavalier reste en selle, chevauchée en pause.');
 };
 const resume=()=>{
  if(props.suspended||riderTransition.blocked||riderTransition.phase==='finished'||!flush()||(controller.predicted.tick>=COURSE_MAX_TICKS&&!riderTransition.finish))return;
  riderTransition.mount();riderTransition.advance(0,reducedMotion);setRider(riderTransition.snapshot);
  if(riderTransition.phase==='ready-to-finish'){completeFinish();return;}
  if(!sceneAudio.current){
   const port=props.createSceneAudio?.();
   if(port)sceneAudio.current=createMobilityAudio(port,model.id);
  }
  sceneAudio.current?.unlock();
  clear();pauseRef.current=false;setPaused(false);setNotice(riderTransition.moving?'Geste en cours · la chevauchée attend que le cavalier soit en selle.':'Chevauchée active · fatigue et blessures sont sauvegardées.');canvasRef.current?.focus();};
 const pressControl=(event:PointerEvent<HTMLButtonElement>,control:MobilityControl)=>{
  if(paused||pauseRef.current||props.suspended||controller.blocked||!riderTransition.canRide)return;
  event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);
  held.current.press(`pointer:${event.pointerId}`,[control]);
 };
 const releaseControl=(event:PointerEvent<HTMLButtonElement>)=>held.current.release(`pointer:${event.pointerId}`);
 const control=(label:string,c:MobilityControl)=>
  <button key={label} type="button" disabled={props.suspended||paused||controller.blocked||!riderTransition.canRide} aria-label={label}
   onPointerDown={event=>pressControl(event,c)} onPointerUp={releaseControl}
   onPointerCancel={releaseControl} onLostPointerCapture={releaseControl}>{label}</button>;
 const npcs=outlands||terrain?[]:mobilityYardNpcs(course.npcTicks,course);
 const halted=mountRideHaltedV156(course),exhausted=course.fatigue>=MOUNT_FATIGUE_REFUSAL_V153,passed=mountRidePassedV156(course,active.arena);
 const tournamentSeconds=Math.max(0,Math.ceil((MOUNT_TOURNAMENT_MAX_TICKS_V156-course.tick)*COURSE_STEP));
 return <section className={styles.yard} data-mount-ride-yard data-rider-phase={rider.phase} data-rider-seat={rider.seatAmount.toFixed(4)} data-rider-transition-pending={rider.finish??''} data-mount-ride-arena={outlands?'outlands':active.arena} data-altitude={flight?.height.toFixed(2)} data-burrowed={burrow?.underground} data-ride-id={active.id} data-x={course.x.toFixed(4)} data-y={course.y.toFixed(4)} data-heading={course.heading.toFixed(5)} data-speed={course.speed.toFixed(3)} data-tick={course.tick} data-paused={paused} data-checkpoint={course.checkpoint} data-fatigue={course.fatigue.toFixed(3)} data-injury={course.injury.toFixed(3)} data-passed={passed}>
  <div className={styles.heading}><div><small>{tournament?'TOURNOI DES BÊTES · COURSE ENREGISTRÉE':terrainLayout?terrainLayout.label.toUpperCase():outlands?'PISTE D’EXIL HORS CITÉ · SORTIE ENREGISTRÉE':'AIRE DES CONVOIS · SORTIE MONTÉE ENREGISTRÉE'}</small><h3>{model.name} · BOND {active.bond}</h3></div><strong>{paused?'EN PAUSE':rider.phase==='mounting'?'MONTE EN SELLE':rider.phase==='dismounting'?'MET PIED À TERRE':halted?'ARRÊTÉ':altitude>0?'EN VOL':burrow?.underground?'SOUS TERRE':'EN SELLE'}</strong></div>
  <div className={styles.metrics}>
   <span>Fatigue <b data-ride-fatigue>{course.fatigue.toFixed(1)} / 100{exhausted?' · au pas seulement':''}</b></span><span>Blessures <b data-ride-injury>{course.injury.toFixed(1)} / 100</b></span>
   <span>Balises <b>{course.checkpoint}/3</b></span><span>Chocs <b>{course.impacts}</b></span>
   {flight&&<span>Altitude <b>{altitude.toFixed(0)} u</b></span>}
   {burrow&&<span>Galerie <b>{burrow.underground?'Sous terre':'En surface'}</b></span>}
   {guide&&<span>Guide <b data-wyrm-guide-status>{guide.status}</b></span>}
   {burrow?.opening&&<span>Ouverture <b>{Math.ceil((burrow.opening.closesAt-course.tick)*COURSE_STEP)} s</b></span>}
   {tournament&&<span>Temps restant <b data-mount-tournament-time={tournamentSeconds}>{tournamentSeconds} s</b></span>}
  </div>
  <svg ref={canvasRef} viewBox="0 0 1000 620" role="img" tabIndex={0} aria-label={terrainLayout?terrainLayout.label:tournament?'Tournoi des Bêtes. Charge à la deuxième balise et retourne au sas.':outlands?'Piste d’exil hors cité. Franchis trois balises et reviens au refuge.':'Aire des convois en sortie montée : sas en bas à gauche, trois balises ordonnées, trafic de deux convoyeurs ; aucun feu sur cette aire'} className={styles.track}>
   {terrain?<MountTerrainMapXVIII course={course} terrain={terrain}/>:<>
   <rect x="0" y="0" width="1000" height="620" rx="18" fill={outlands?'#272019':'#171b1d'}/>
   <path d="M140 490 H820 V130 H140 Z" fill="none" stroke="#394247" strokeWidth="110"/>
   <path d="M140 490 H820 V130 H140 Z" fill="none" stroke="#76818a" strokeWidth="2" strokeDasharray="10 14"/>
   <rect {...{x:MOBILITY_YARD.mud.x,y:MOBILITY_YARD.mud.y,width:MOBILITY_YARD.mud.w,height:MOBILITY_YARD.mud.h}} fill="#514633" opacity=".85"/><text x="640" y="570" fill="#d2b27b">CENDRES · ADHÉRENCE RÉDUITE</text>
   {MOBILITY_YARD.obstacles.map((o,i)=><rect key={i} x={o.x} y={o.y} width={o.w} height={o.h} rx="12" fill="#29292a" stroke="#a17d42" strokeWidth="4"/>)}
   <text x="395" y="305" fill="#c8b17e">{outlands?'ROCHERS · PASSAGE FERMÉ':'ATELIERS · ACCÈS INTERDIT'}</text>
   <circle cx={MOBILITY_YARD.depot.x} cy={MOBILITY_YARD.depot.y} r={MOBILITY_YARD.depot.radius} fill="#254d45" stroke="#8ed9bd" strokeWidth="3"/><text x="82" y="586" fill="#b3e6cf">{outlands?'REFUGE D’EXIL':'SAS DU GARAGE'}</text>
   {MOBILITY_YARD.checkpoints.map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r="38" fill="none" stroke={i<course.checkpoint?'#83d1ae':'#dfbd78'} strokeWidth="4"/><text x={p.x-6} y={p.y+7} fill="#fff" fontSize="24">{i+1}</text>
    {tournament&&i===MOUNT_TOURNAMENT_CHARGE_GATE_V156&&<text x={p.x-25} y={p.y-46} fill="#f5d995" fontSize="17">CHARGE</text>}</g>)}
   {arena.hazards.map(h=><rect key={h.id} data-ride-hazard={h.condition} x={h.x} y={h.y} width={h.w} height={h.h} fill="#7a2c18" opacity=".6"/>)}
   {npcs.map(n=><g key={n.id} data-mobility-npc={n.state} transform={`translate(${n.x} ${n.y})`}><circle r="34" fill="none" stroke={n.state==='yielding'?'#e9bc73':'#537777'}/><image href={mobilityDefinition(n.modelId)?.previewPath??''} x="-48" y="-36" width="96" height="64"/><text y="-39" textAnchor="middle" fill="#c9dbdb" fontSize="12">{n.state==='yielding'?'CÈDE LE PASSAGE':'CONVOI'}</text></g>)}
   </>}
   {altitude>0&&<ellipse cx={course.x} cy={course.y+8} rx="30" ry="12" fill="#030b11" opacity={.55-altitude*.004}/>}
   <g transform={`translate(${course.x} ${course.y-altitude*.7})`} opacity={burrow?.underground ? .78 : 1} data-mount-silhouette={visualMount?'animated-modular':portrait?'portrait':'provisoire'} data-mount-model={active.mountId}>{altitude===0&&<ellipse cy="12" rx="37" ry="14" fill="#000" opacity=".5"/>}
    {Math.abs(course.speed)>20&&<path d={`M${-Math.cos(course.heading)*35} ${-Math.sin(course.heading)*35} l${-Math.cos(course.heading)*Math.min(55,Math.abs(course.speed)/2)} ${-Math.sin(course.heading)*Math.min(55,Math.abs(course.speed)/2)}`} stroke="#caa66c" strokeWidth="7" opacity=".35"/>}
    {visualMount&&visualBounds&&props.riderAppearance&&<foreignObject
      data-mounted-live-actor x={-visualBounds.ground.x*visualScale} y={-visualBounds.ground.y*visualScale}
      width={visualBounds.width*visualScale} height={visualBounds.height*visualScale} style={{overflow:'visible'}}>
      <MountedHunterPreview mount={visualMount} appearance={props.riderAppearance} armorId={props.riderArmorId} gauntletVariantId={props.riderGauntletVariantId} weaponIds={props.riderWeaponIds} gearIds={props.riderGearIds}
        prostheticsVisualV1={props.riderProstheticsVisualV1}
        action={visualAction} cycleMs={visualCycleMs} seatAmount={rider.seatAmount} hurtAmount={reducedMotion?0:visualHurt} facing={visualFacing}
        label={`${model.name} · habillage ${visualMount.name} · cavalier équipé`}/>
    </foreignObject>}
    {!visualMount&&portrait&&<image data-mount-portrait href={portrait} x="-43" y="-34" width="86" height="68" />}
    <g transform={`rotate(${course.heading*180/Math.PI})`}>
     {!visualMount&&!portrait&&<>
     <ellipse rx="30" ry="12" fill="#5d4a3a" stroke="#c7a978" strokeWidth="2"/>
     <ellipse cx="32" rx="11" ry="8" fill="#6e5643" stroke="#c7a978" strokeWidth="2"/>
     <path d="M-22 -4 L-12 -9 L-2 -4 L8 -9 L18 -4" fill="none" stroke="#d8c08f" strokeWidth="2"/>
     <path d="M-20 -12 L-24 -20 M-20 12 L-24 20 M18 -12 L22 -20 M18 12 L22 20" stroke="#5d4a3a" strokeWidth="5" strokeLinecap="round"/>
     <circle cx="-2" r="5" fill="#9c8a6a" stroke="#2a2420"/>
     </>}
     <path d="M44 0 L52 0 M46 -5 L52 0 L46 5" fill="none" stroke="#b7ecdc" strokeWidth="3"/>
    </g>
   </g>
  </svg>
  {visualMount&&props.riderAppearance&&<details onToggle={event=>setShowRider(event.currentTarget.open)} data-mounted-live-review>
   <summary>Voir le cavalier en selle · {visualMount.name}</summary>
   {showRider&&<div style={{maxWidth:520,margin:'0 auto'}}><MountedHunterPreview mount={visualMount}
    prostheticsVisualV1={props.riderProstheticsVisualV1}
    appearance={props.riderAppearance} armorId={props.riderArmorId} gauntletVariantId={props.riderGauntletVariantId} weaponIds={props.riderWeaponIds} gearIds={props.riderGearIds} action={visualAction} cycleMs={visualCycleMs}
    seatAmount={rider.seatAmount} hurtAmount={reducedMotion?0:visualHurt} facing={visualFacing}/></div>}
   <p className={styles.hint}>L’allure et les chocs suivent cette chevauchée. Habillage visuel choisi pour {model.name}.</p>
  </details>}
  {tournament&&<p className={styles.hint}>Lance le sprint avant d’atteindre la deuxième balise. Arrête-toi au sas avant la fin du temps avec au plus {MOUNT_TOURNAMENT_MAX_IMPACTS_V156} choc.</p>}
  {terrain?<p className={styles.hint} data-mount-terrain-objective>{terrainObjective??`Regagne ${exit} et arrête la monture.`}</p>:
   <p className={styles.hint}>Passe les trois balises dans l’ordre puis reviens au sas et arrête l’animal. Pas de caisse pour une monture (proposé). Cette aire ne comporte aucun feu, aucune zone toxique et aucune explosion : la peur du feu ne s’y déclenche pas. {visualMount?'La monture et le cavalier utilisent l’habillage animé choisi.':portrait?'Le repère de la monture reprend son portrait de référence.':'Le repère du Kha’Rha est une silhouette provisoire.'}</p>}
  {flight&&<p className={styles.hint}>Avance pour quitter l’appui. Les courants et le battement font monter. Garde de l’élan en l’air. Maintiens la descente en approchant d’un appui.</p>}
  {guide?<p className={styles.hint}>Après avoir émergé, relâche Interagir. Arrête-toi près de l’ouverture et appuie de nouveau pour appeler le guide. L’ouverture tient 12 secondes. Le guide en a besoin de 4 pour passer.</p>:
    burrow&&<p className={styles.hint}>Fouis ou émerge dans le sol meuble. La cavité devient visible quand tu l’approches sous terre. La roche dure arrête la monture.</p>}
  {burrow?.rockRefusal&&<p className={styles.hint} data-wyrm-rock-refusal>{guide?'La paroi bloque. Reviens dans la veine, entre le guide et la poche de sortie.':'Roche dure. Tourne vers la veine de sol meuble.'}</p>}
  <p className={styles.hint}>Proposé : fatigue {`+0,5`} par seconde d’effort, triplée au sprint ; dès 80 l’animal ne va plus qu’au pas. Les chocs blessent (même formule que les chocs d’engins). À 50 de blessure ou en panique, il s’arrête : mets pied à terre. Le BOND ne réduit jamais la fatigue.</p>
  <div className={styles.actions}><button onClick={paused?resume:pause} disabled={props.suspended||controller.blocked||rider.blocked||rider.phase==='finished'}>{paused?'Reprendre la chevauchée':'Pause et enregistrer'}</button>
   <button onClick={()=>finish('return')} disabled={props.suspended||!mountRideAtDepotV156(course)||controller.blocked||rider.blocked||rider.moving||Boolean(rider.finish)}>{returnLabel}</button>
   <button onClick={()=>{pause();setDismount(true);}} disabled={props.suspended||controller.blocked||rider.blocked||rider.moving||Boolean(rider.finish)}>{terrain?'Interrompre et récupérer la monture':'Descendre et ramener en main'}</button>
   {rider.phase==='dismounting'&&<button onClick={cancelFinish} disabled={props.suspended} data-mounted-cancel-dismount>Rester en selle</button>}
  </div>
  {dismount&&<div role="alert" className={styles.notice}><p>La monture et le cavalier sont ramenés vers {exit}. La sortie conserve la fatigue et les blessures. Aucun BOND ni frais.</p><button onClick={()=>finish('dismount')} disabled={props.suspended}>Confirmer</button><button onClick={()=>setDismount(false)}>Annuler</button></div>}
  {controller.blocked&&<div role="alert" className={styles.notice}><p>La séquence non confirmée est conservée.</p><button onClick={flush} disabled={props.suspended}>Réessayer la même écriture</button></div>}
  {padNeutral&&<p role="status" className={styles.notice}>Relâche le stick et les boutons de la manette avant de reprendre son contrôle.</p>}
  <p role="status" aria-live="polite">{notice}</p>
  <details><summary>Commandes clavier, tactile et manette standard</summary><p>Avancer : {controlActionShortcut('hunt.moveUp',props.bindings)} · {!flight&&<>Reculer : {controlActionShortcut('hunt.moveDown',props.bindings)} · </>}Direction : {controlActionShortcut('hunt.moveLeft',props.bindings)} / {controlActionShortcut('hunt.moveRight',props.bindings)} · {flight?'Descendre et se poser':'Arrêt'} : {controlActionShortcut('hunt.jump',props.bindings)} · {flight?'Battement':'Sprint'} : {controlActionShortcut('hunt.aim',props.bindings)}{burrow&&<> · {guide?'Fouir, émerger ou appeler le guide':'Fouir ou émerger'} · {controlActionShortcut('hunt.interact',props.bindings)}</>}. Manette : stick gauche, A {flight?'descente':'arrêt'}, RT {flight?'battement':'sprint'}{burrow?(guide?', X fouir / émerger / appeler le guide':', X fouir / émerger'):''}, Start pause.</p></details>
  <div className={styles.touch} aria-label="Commandes tactiles de chevauchée">{control('Gauche','left')}{control('Avancer','forward')}{control('Droite','right')}{!flight&&control('Reculer','reverse')}{control(flight?'Descendre / se poser':'Arrêt','brake')}{control(flight?'Battre des ailes':'Sprint','boost')}{burrow&&control(guide?'Fouir / émerger / signaler':'Fouir / émerger','interact')}</div>
 </section>;
}
