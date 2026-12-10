"use client";
import {useEffect,useId,useRef,useState} from 'react';
import type {ControlBindings,ControlActionId} from './systems/controlBindings';
import {matchingControlActions} from './systems/controlBindings';
import {MobilityHeldControls,MobilityPadGate,type MobilityControl} from './systems/mobility/controls';
import {controlActionShortcut} from './controlBindingLabels';
import {mobilityDefinition} from './systems/mobility/catalogue';
import {vehicleLiveryForV20} from './systems/mobility/vehicleLiveryV20';
import {ownedChassisV21} from './systems/mobility/chassisV21';
import {shipHullPaintMatrix} from './systems/shipAppearance';
import {towPoseV24,TOW_RIG_V24} from './systems/mobility/towRigV24';
import {COURSE_STEP,COURSE_MAX_TICKS,mobilityCourseLayout,mobilityYardNpcs,parkedAtDepot,type MobilityInput} from './systems/mobility/course';
import {MobilityDriveController,type MobilityWriter} from './systems/mobility/controller';
import type {MobilityLedger} from './systems/mobility/ledger';
import type {GameSfxId} from './sound';
import type {SceneAudioPort} from './systems/sceneAudio';
import {createMobilityAudio} from './systems/mobility/audio';
import {BADLANDS_COASTAL_SKIFF_V1} from './systems/mobility/badlandsCoastalSkiffV1';
import styles from './MobilityGarage.module.css';
const actionControls:Partial<Record<ControlActionId,MobilityControl>>={
 'hunt.moveUp':'forward','hunt.moveDown':'reverse','hunt.moveLeft':'left','hunt.moveRight':'right',
 'hunt.jump':'brake','hunt.aim':'boost','hunt.interact':'interact',
};
interface Props {state:MobilityLedger;bindings:ControlBindings;suspended:boolean;onCommand:MobilityWriter;onSound?:(id:GameSfxId)=>void;createSceneAudio?:()=>SceneAudioPort|null}
export default function MobilityDrivingYard(props:Props){
 const [controller]=useState(()=>new MobilityDriveController(props.state));
 const [course,setCourse]=useState(controller.predicted),[paused,setPaused]=useState(true),[notice,setNotice]=useState(controller.message),[recovery,setRecovery]=useState(false),[padNeutral,setPadNeutral]=useState(false);
 const latest=useRef(props),pauseRef=useRef(true),held=useRef(new MobilityHeldControls()),padGate=useRef(new MobilityPadGate()),neutralRef=useRef(false),canvasRef=useRef<SVGSVGElement|null>(null);
 const active=props.state.active!;
 const model=mobilityDefinition(active.modelId)!;
 const activeOwnedChassis=active.loaned?null:ownedChassisV21(props.state,active.modelId,active.chassisIdV21);
 const vehiclePaint=activeOwnedChassis?vehicleLiveryForV20(activeOwnedChassis):null;
 const vehiclePaintFilterId="vehicle-livery-v20-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const delivery=active.route==='forge-delivery';
 const dunes=active.route==='dunes-crossing';
 const coast=active.route===BADLANDS_COASTAL_SKIFF_V1.route;
 const wreck=active.route==='wreck-recovery';
 const derelictHaul=active.route==='derelict-haul';
 const towVisual=derelictHaul&&course.cargoKg>0?
   towPoseV24(course.x,course.y,course.heading,
     course.towV24?.heading??course.heading):null;
 const convoy=active.route==='trophy-convoy';
 const layout=mobilityCourseLayout(active.route);
 const sceneAudio=useRef<ReturnType<typeof createMobilityAudio>|null>(null);
 useEffect(()=>{latest.current=props;},[props]);
 const clear=()=>{held.current.clear();padGate.current.reset();neutralRef.current=false;setPadNeutral(false);};
 const flush=()=>{const ok=controller.flush(latest.current.onCommand);setCourse({...controller.predicted});setNotice(controller.message);if(!ok){pauseRef.current=true;setPaused(true);}return ok;};
 const pause=()=>{pauseRef.current=true;setPaused(true);sceneAudio.current?.stop();clear();if(flush())setNotice('Conduite en pause · dernières commandes enregistrées.');};
 useEffect(()=>{
  let frame=0,last=0,accumulator=0,lastPaint=0;
  const flushNow=()=>{const ok=controller.flush(latest.current.onCommand);if(!ok){pauseRef.current=true;setPaused(true);sceneAudio.current?.stop();setNotice(controller.message);}setCourse({...controller.predicted});return ok;};
  const halt=()=>{pauseRef.current=true;setPaused(true);sceneAudio.current?.stop();held.current.clear();padGate.current.reset();neutralRef.current=false;setPadNeutral(false);accumulator=0;if(flushNow())setNotice('Conduite en pause · dernières commandes enregistrées.');};
  const key=(event:KeyboardEvent,down:boolean)=>{
   const source=`key:${event.code || event.key}`;
   // Release even over editable controls or while suspended; otherwise keys stick.
   if(!down){held.current.release(source);return;}
   if(event.defaultPrevented || latest.current.suspended)return;
   const target=event.target as HTMLElement|null;
   if(target?.closest('input,textarea,select,[contenteditable="true"]'))return;
   const actions=matchingControlActions('hunt',event,latest.current.bindings);
   if(actions.includes('hunt.pause')){if(!event.repeat){event.preventDefault();halt();}return;}
   const controls=actions.map(a=>actionControls[a]).filter((c):c is MobilityControl=>Boolean(c));
   if(controls.length&&!pauseRef.current){event.preventDefault();held.current.press(source,controls);}

  };
  const down=(e:KeyboardEvent)=>key(e,true),up=(e:KeyboardEvent)=>key(e,false);
  const visibility=()=>{if(document.hidden)halt();};
  const unload=(e:BeforeUnloadEvent)=>{halt();if(controller.pending.length){e.preventDefault();e.returnValue='';}};
  const draw=(now:number)=>{
   frame=requestAnimationFrame(draw);
   const elapsed=last?Math.min((now-last)/1000,.1):0;last=now;
   if(latest.current.suspended||document.hidden||!document.hasFocus()){
    if(!pauseRef.current)halt();return;
   }
   if(pauseRef.current||controller.blocked){accumulator=0;return;}
   const current=latest.current.state;
   if(current.ownerCreatedAt!==controller.confirmed.ownerCreatedAt||current.revision>controller.confirmed.revision){halt();setNotice('Registre actualisé ailleurs : relis la sortie sauvegardée avant de reprendre.');controller.blocked=true;return;}
   let pads:(Gamepad|null)[]=[];try{pads=Array.from(navigator.getGamepads?.()??[]);}catch{/* Unavailable input cannot keep a drive command alive. */}
   const sample=padGate.current.sample(pads);
   if(neutralRef.current!==sample.waitingForNeutral){neutralRef.current=sample.waitingForNeutral;setPadNeutral(neutralRef.current);}
   if(sample.pauseRequested){halt();setNotice('Manette interrompue ou pause demandée : sortie enregistrée.');return;}
   const input:MobilityInput=held.current.resolve(sample.input);
   accumulator+=elapsed;
   let steps=0;
   while(accumulator>=COURSE_STEP&&steps++<6){
    const before=controller.predicted;
    if(!controller.step(input))break;
    const after=controller.predicted;
    if (sceneAudio.current) sceneAudio.current.drive(before,after,input);
    else {
     if(after.impacts>before.impacts)latest.current.onSound?.('hit');
     if(after.checkpoint>before.checkpoint||after.cargoDelivered!==before.cargoDelivered)latest.current.onSound?.('objective');
    }
    accumulator-=COURSE_STEP;
    if(controller.pending.length===30&&!flushNow())break;
    if(after.tick>=COURSE_MAX_TICKS){halt();setNotice('Limite de sortie atteinte : remiser ou demander le retour de sécurité.');break;}
   }
   if(now-lastPaint>50){lastPaint=now;setCourse({...controller.predicted});}
  };
  document.addEventListener('keydown',down,true);document.addEventListener('keyup',up);window.addEventListener('blur',halt);
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',halt);window.addEventListener('beforeunload',unload);
  frame=requestAnimationFrame(draw);
  return()=>{cancelAnimationFrame(frame);sceneAudio.current?.dispose();sceneAudio.current=null;document.removeEventListener('keydown',down,true);document.removeEventListener('keyup',up);window.removeEventListener('blur',halt);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',halt);window.removeEventListener('beforeunload',unload);};
 },[controller]);
 const finish=(type:'return'|'recover')=>{
  pause();if(!flush())return;
  const state=controller.confirmed;if(!state.active)return;
  const result=props.onCommand({type,runId:state.active.id,ownerCreatedAt:state.ownerCreatedAt,expectedRevision:state.revision});
  setNotice(result.message);setRecovery(false);
 };
 const resume=()=>{
  if(props.suspended||!flush()||controller.predicted.tick>=COURSE_MAX_TICKS)return;
  if(!sceneAudio.current){
   const port=props.createSceneAudio?.();
   if(port)sceneAudio.current=createMobilityAudio(port,model.id);
  }
  sceneAudio.current?.unlock();
  clear();pauseRef.current=false;setPaused(false);setNotice('Conduite active · l’usure et la charge sont sauvegardées.');canvasRef.current?.focus();};
 const control=(label:string,control:MobilityControl)=>
  <button key={label} type="button" disabled={props.suspended||paused||controller.blocked} aria-label={label}
   onPointerDown={e=>{if(paused||pauseRef.current||props.suspended||controller.blocked)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);held.current.press(`pointer:${e.pointerId}`,[control]);}}
   onPointerUp={e=>held.current.release(`pointer:${e.pointerId}`)}
   onPointerCancel={e=>held.current.release(`pointer:${e.pointerId}`)}
   onLostPointerCapture={e=>held.current.release(`pointer:${e.pointerId}`)}>{label}</button>;
 const npcs=mobilityYardNpcs(course.npcTicks,course);
 return <section className={styles.yard} data-mobility-yard data-run-id={active.id} data-route={active.route??'yard'} data-x={course.x.toFixed(4)} data-y={course.y.toFixed(4)} data-heading={course.heading.toFixed(5)} data-speed={course.speed.toFixed(3)} data-tick={course.tick} data-loaned={active.loaned} data-paused={paused} data-checkpoint={course.checkpoint} data-cargo={course.cargoKg}>
  <div className={styles.heading}><div><small>{layout.name.toLocaleUpperCase('fr-FR')} · SORTIE ENREGISTRÉE</small><h3>{coast?'Skiff côtier · ta moto de clan':model.name}{derelictHaul?' · escorte de carcasse autorisée':convoy?(active.loaned?' · confié par le clan':' · châssis personnel'):active.loaned?' · engin d’apprentissage':''}</h3></div><strong>{paused?'EN PAUSE':'EN CONDUITE'}</strong></div>
  <div className={styles.metrics}>
   <span>État <b>{course.condition.toFixed(1)} %</b></span><span>Énergie <b>{course.energy.toFixed(1)} %</b></span>
   <span>Chaleur <b>{course.heat.toFixed(0)} %{course.overheated?' · boost coupé':''}</b></span><span>Charge <b>{course.cargoKg} kg</b></span>
   <span>Balises <b>{course.checkpoint}/3</b></span><span>Retour cargo <b>{course.cargoDelivered?'effectué':'à faire'}</b></span>
   {derelictHaul&&course.towV24&&<span data-articulated-trailer-integrity-v24>
     Attelage <b>{course.towV24.integrity.toFixed(1)} %</b>
   </span>}
  </div>
  {derelictHaul&&course.towV24&&course.towV24.integrity<TOW_RIG_V24.minimumIntegrity&&
    <p role="alert" data-tow-too-damaged-v24>
      Attelage trop endommagé : le clan ne recevra pas cette carcasse comme rapportée intacte.
      Rentre au sas ; un nouveau départ nécessitera une préparation du porteur.
    </p>}
  <svg ref={canvasRef} viewBox="0 0 1000 620" role="img" tabIndex={0} aria-label={layout.name+', sas au sud-ouest, trois balises numérotées et carré de chargement'} className={styles.track}
    data-owned-vehicle-livery-v20={vehiclePaint?.body??'original'}
    data-physical-chassis-v21={active.chassisIdV21??'historical'}>
   {vehiclePaint?.body&&<defs><filter id={vehiclePaintFilterId} colorInterpolationFilters="sRGB">
     <feColorMatrix type="matrix" values={shipHullPaintMatrix(vehiclePaint.body)}/>
   </filter></defs>}
   <rect x="0" y="0" width="1000" height="620" rx="18" fill={derelictHaul?'#2d2925':wreck?'#272b27':dunes?'#2c2019':'#171b1d'}/>
   {coast&&<image href={BADLANDS_COASTAL_SKIFF_V1.backdropPath} width="1000" height="620" preserveAspectRatio="xMidYMid slice" opacity=".48" data-badlands-skiff-coast-backdrop-v1/>}
   <path d={layout.track} fill="none" stroke={dunes||coast?'#5e4735':'#394247'} strokeWidth="110" opacity={coast?'.82':'1'}/>
   <path d={layout.track} fill="none" stroke={dunes||coast?'#c8a06d':'#76818a'} strokeWidth="2" strokeDasharray="10 14"/>
   <rect x={layout.mud.x} y={layout.mud.y} width={layout.mud.w} height={layout.mud.h} fill={dunes||coast?'#927045':'#514633'} opacity=".85"/>
   <text x={coast?290:dunes?288:wreck?365:640} y="570" fill="#d2b27b">{coast?'SALINES · SOL MEUBLE':derelictHaul?'RAVIN DES ANCIENS · TRANSPORT LOURD':wreck?'RAVIN · SOL MEUBLE ET VESTIGES':dunes?'SABLE · CORRIGE LA DÉRIVE':'CENDRES · ADHÉRENCE RÉDUITE'}</text>
   {layout.obstacles.map((o,i)=><rect key={i} x={o.x} y={o.y} width={o.w} height={o.h} rx="12" fill={dunes||coast?'#48332a':'#29292a'} stroke="#a17d42" strokeWidth="4"/>)}
   <text x="395" y="305" fill="#c8b17e">{coast?'STRATES · ÉBOULIS':derelictHaul?'ANCIENNE VOIE · ACCÈS FERMÉ':wreck?'RAVIN · ÉBOULIS':dunes?'ROCHE · PASSAGE FERMÉ':'ATELIERS · ACCÈS INTERDIT'}</text>
   <circle cx="140" cy="490" r="50" fill="#254d45" stroke="#8ed9bd" strokeWidth="3"/><text x="82" y="586" fill="#b3e6cf">{coast?'RELAIS CÔTIER':'SAS DU HANGAR'}</text>
   {layout.checkpoints.map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r="38" fill="none" stroke={i<course.checkpoint?'#83d1ae':'#dfbd78'} strokeWidth="4"/><text x={p.x-6} y={p.y+7} fill="#fff" fontSize="24">{i+1}</text></g>)}
   {wreck&&!course.cargoDelivered&&course.cargoKg===0&&<g data-wreck-recovery-site-v22
     transform={`translate(${layout.cargo.x} ${layout.cargo.y})`} role="img"
     aria-label="Assemblage de blindage original endommagé, non immatriculé">
     <ellipse rx="39" ry="24" fill="#0c1212" opacity=".7"/>
     <path d="M-32 10 L-22 -13 L8 -17 L29 -7 L18 14 Z" stroke="#b48d61"
       strokeWidth="4" fill="#555f5d"/>
     <path d="M-11 -19 L-4 -5 L8 -4 M-18 2 L-9 13" stroke="#c0ab85"
       strokeWidth="3" fill="none" strokeLinecap="round"/>
     <circle cx="23" cy="-12" r="6" stroke="#d4b481" strokeWidth="2" fill="#293735"/>
   </g>}
   {derelictHaul&&!course.cargoDelivered&&course.cargoKg===0&&
     <g data-derelict-hauled-v23 transform={`translate(${layout.cargo.x} ${layout.cargo.y})`}
       role="img" aria-label="Carcasse entière de transport ordinaire sans propriétaire reconnu">
       <ellipse rx="65" ry="36" fill="#121310" opacity=".8"/>
       <path d="M-58 6 L-36 -18 L29 -25 L59 -11 L48 15 L-42 21 Z"
         fill="#424946" stroke="#C1A16D" strokeWidth="4"/>
       <path d="M-35 -13 L-10 -25 L34 -17 M-24 13 L23 14 M-4 -21 L12 -8"
         stroke="#8D9290" strokeWidth="5" fill="none" strokeLinecap="round"/>
       <circle cx="-43" cy="18" r="13" fill="#222D2D" stroke="#92876A" strokeWidth="4"/>
       <circle cx="40" cy="16" r="13" fill="#222D2D" stroke="#92876A" strokeWidth="4"/>
       <text y="-44" fontSize="12" fill="#E0C89E" textAnchor="middle">CARCASSE · 150 KG</text>
     </g>}
   {!course.cargoDelivered&&course.cargoKg===0&&!wreck&&!derelictHaul&&<rect data-mobility-loading-bay x={layout.cargo.x-15} y={layout.cargo.y-18} width="30" height="32" fill="#aa7e44" stroke="#ebc789"/>}
   {npcs.map(n=><g key={n.id} data-mobility-npc={n.state} transform={`translate(${n.x} ${n.y})`}><circle r="34" fill="none" stroke={n.state==='yielding'?'#e9bc73':'#537777'}/><image href={mobilityDefinition(n.modelId)?.previewPath??''} x="-48" y="-36" width="96" height="64"/><text y="-39" textAnchor="middle" fill="#c9dbdb" fontSize="12">{n.state==='yielding'?'CÈDE LE PASSAGE':'CONVOI'}</text></g>)}
   {towVisual&&<g data-articulated-trailer-v24
     aria-label="Carcasse de 150 kg remorquée par attelage articulé et contrôlée par collisions">
     <path d={`M${towVisual.hitch.x} ${towVisual.hitch.y} L${towVisual.center.x+Math.cos(towVisual.heading)*56} ${towVisual.center.y+Math.sin(towVisual.heading)*56}`}
       stroke="#D3AC75" strokeWidth="5" strokeLinecap="round" fill="none"/>
     <g data-derelict-transported-v23
       transform={`translate(${towVisual.center.x} ${towVisual.center.y}) rotate(${towVisual.heading*180/Math.PI})`}>
       <ellipse cy="10" rx="66" ry="25" fill="#060809" opacity=".55"/>
       <rect x="-59" y="-25" width="118" height="50" rx="15"
         fill="#454F4D" stroke={course.towV24&&course.towV24.integrity<55?'#BC6A4D':'#C1A16D'}
         strokeWidth="4"/>
       <path d="M-44 -21 L-20 21 M8 -21 L35 21"
         stroke="#D4AE71" strokeWidth="4" fill="none"/>
       <rect x="-52" y="-34" width="24" height="12" rx="5" fill="#222F32" stroke="#8E9893"/>
       <rect x="28" y="-34" width="24" height="12" rx="5" fill="#222F32" stroke="#8E9893"/>
     </g>
     {course.towV24&&<text x={towVisual.center.x} y={towVisual.center.y-43}
       fill="#E0C89E" textAnchor="middle" fontSize="13">
       ATTELAGE {Math.round(course.towV24.integrity)} %
     </text>}
   </g>}
   <g transform={`translate(${course.x} ${course.y})`}><ellipse cy="12" rx="37" ry="14" fill="#000" opacity=".5"/>
    {Math.abs(course.speed)>20&&<path d={`M${-Math.cos(course.heading)*35} ${-Math.sin(course.heading)*35} l${-Math.cos(course.heading)*Math.min(55,Math.abs(course.speed)/2)} ${-Math.sin(course.heading)*Math.min(55,Math.abs(course.speed)/2)}`} stroke="#caa66c" strokeWidth="7" opacity=".35"/>}
    <image href={coast?BADLANDS_COASTAL_SKIFF_V1.previewPath:model.previewPath??''} x="-48" y="-36" width="96" height="64"
      data-badlands-skiff-native-v1={coast?true:undefined}
      filter={vehiclePaint?.body?`url(#${vehiclePaintFilterId})`:undefined}/>
    {vehiclePaint?.trim&&<path d="M-31 -24 L16 -24 L31 -10" fill="none"
      stroke={vehiclePaint.trim} strokeWidth="4" strokeLinecap="round" opacity=".8"/>}
    {vehiclePaint?.signal&&<circle cx="33" cy="-7" r="5" fill={vehiclePaint.signal}/>}
    {activeOwnedChassis&&<g data-mobility-module-overlay-v21={active.chassisIdV21??'historical'}
      aria-label="Équipements réellement installés (schéma vectoriel original)">
      {activeOwnedChassis.upgrades.armor>0&&<path d="M-39 -22 L-39 16 L-24 21 M10 -28 L29 -21 L34 12"
        stroke="#98A8B1" fill="none" strokeWidth={2+activeOwnedChassis.upgrades.armor*2} opacity=".9"/>}
      {activeOwnedChassis.upgrades.cargo>0&&<g fill="#B49A70" opacity=".85">
        <rect x="-33" y="16" width="13" height={8+activeOwnedChassis.upgrades.cargo*3} rx="3"/>
        <rect x="15" y="16" width="13" height={8+activeOwnedChassis.upgrades.cargo*3} rx="3"/>
      </g>}
      {activeOwnedChassis.upgrades.drive>0&&<circle cx="-29" cy="-4"
        r={4+activeOwnedChassis.upgrades.drive*2} fill="#65C0D4" opacity=".75"/>}
      {activeOwnedChassis.upgrades.cooling>0&&<path d="M-4 -25 L8 -25"
        stroke="#9DDAE5" strokeWidth={activeOwnedChassis.upgrades.cooling*2}
        strokeLinecap="round" opacity=".9"/>}
    </g>}
    <path d="M26 0 L42 0 M34 -6 L42 0 L34 6" fill="none" stroke="#b7ecdc" strokeWidth="3" transform={`rotate(${course.heading*180/Math.PI})`}/>
    {course.cargoKg>0&&!derelictHaul&&
       <rect x="-8" y="18" width="16" height="12" fill="#c19859"/>}
   </g>
  </svg>
  <p className={styles.hint}>{coast?'Yautja Prime · Littoral des Strates : traverse les salines, immobilise ton skiff après la deuxième balise pour charger les relevés, passe le point nord puis reviens au relais côtier pour décharger et remiser. Ton engin conserve son usure et sa réserve.':derelictHaul?'Ravin des Anciens : conduis ton porteur personnel au deuxième point de repère, attache la carcasse complète de 150 kg à l’arrêt, franchis le troisième point et reviens au sas pour décharger et remiser. Le maître des Forges doit encore l’examiner et la réimmatriculer contre des Marques.':wreck?'Ravin des épaves : suis les deux premières balises, immobilise ta moto près du vieux blindage, récupère les 25 kg, passe la troisième balise puis ramène le chargement au sas à l’arrêt. Seul un trajet réussi crée un reçu, à reforger ensuite aux Forges.':delivery?'Prends les deux premières balises à l’ouest. Charge la caisse à l’arrêt au quai nord-ouest, valide la balise est puis décharge au sas. Remise la moto pour faire consigner la livraison.':dunes?'Sur les plaques dures, le Skimmer ralentit. Sur le sable, garde le cap malgré le vent. Charge à la deuxième balise, monte à la troisième, puis rapporte la caisse au sas.':convoy?'Charge le coffre de 75 kg à l’arrêt après la deuxième balise. Franchis la troisième, rapporte le coffre au sas puis remise le porteur.':'Passe les balises dans l’ordre. À la deuxième, freine et charge la caisse. Rapporte-la au sas, à l’arrêt.'} Les convois circulent sur leur voie logistique.</p>
  <div className={styles.actions}><button onClick={paused?resume:pause} disabled={props.suspended||controller.blocked}>{paused?'Reprendre la conduite':'Pause et enregistrer'}</button>
   <button onClick={()=>finish('return')} disabled={props.suspended||!parkedAtDepot(course)||controller.blocked}>Remiser au hangar</button>
   <button onClick={()=>{pause();setRecovery(true);}} disabled={props.suspended||controller.blocked}>Retour de sécurité</button>
  </div>
  {recovery&&<div role="alert" className={styles.notice}><p>Le clan récupère l’engin sans récompense. L’usure et l’énergie consommée restent enregistrées. Un engin personnel entraîne un dû envers le clan de 20 à 120 marques ; le véhicule confié par le clan est récupéré sans frais.</p><button onClick={()=>finish('recover')} disabled={props.suspended}>Confirmer la récupération</button><button onClick={()=>setRecovery(false)}>Annuler</button></div>}
  {controller.blocked&&<div role="alert" className={styles.notice}><p>La séquence non confirmée est conservée. Aucun échange n’est autorisé pendant ce blocage.</p><button onClick={flush} disabled={props.suspended}>Réessayer la même écriture</button></div>}
  {padNeutral&&<p role="status" className={styles.notice}>Relâche le stick et les boutons de la manette avant de reprendre son contrôle.</p>}
  <p role="status" aria-live="polite">{notice}</p>
  <details><summary>Commandes clavier, tactile et manette standard</summary><p>Avancer : {controlActionShortcut('hunt.moveUp',props.bindings)} · Reculer : {controlActionShortcut('hunt.moveDown',props.bindings)} · Direction : {controlActionShortcut('hunt.moveLeft',props.bindings)} / {controlActionShortcut('hunt.moveRight',props.bindings)} · Frein : {controlActionShortcut('hunt.jump',props.bindings)} · Boost : {controlActionShortcut('hunt.aim',props.bindings)} · Charger/décharger : {controlActionShortcut('hunt.interact',props.bindings)}. Manette : stick gauche, A frein, RT boost, X chargement, Start pause. Après reconnexion ou reprise, relâcher les commandes de la manette ; sa déconnexion après utilisation met la conduite en pause. Les directions opposées au clavier ou au tactile se neutralisent. Aucun raccourci sauvegardé n’est remplacé.</p></details>
  <div className={styles.touch} aria-label="Commandes tactiles de conduite">{control('Gauche','left')}{control('Avancer','forward')}{control('Droite','right')}{control('Reculer','reverse')}{control('Freiner','brake')}{control('Boost','boost')}{control('Charger / décharger','interact')}</div>
 </section>;
}
