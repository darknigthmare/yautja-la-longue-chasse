"use client";
import type { YautjaVocalFactory } from "./systems/yautjaVocalAudio";

import { useEffect, useMemo, useRef, useState } from "react";
import ClanWarCommandOverlay from "./ClanWarCommandOverlay";
import { ARMOR_BY_ID, DIFFICULTY_BY_ID, GEAR_BY_ID, WEAPON_BY_ID } from "./data";
import { controlActionShortcut } from "./controlBindingLabels";
import { controlBindingsForContext } from "./systems/controlBindings";
import { HUNT_GAMEPAD_LABELS_V112 } from "./systems/huntAccessibilityV112";
import type { HuntPersistencePayload } from "./HuntCanvas";
import type { GameSfxId, GameMusicContext } from "./sound";
import type { MissionResult } from "./types";
import { warHeroActionMissionV116, type WarHeroActionCommandV116 } from "./systems/clanWarHeroActionV116";
import type { WarHeroRunV116 } from "./systems/clanWarHeroContractV116";
import styles from "./ClanWarHeroActionV116.module.css";
type NativeRuntimeV116=typeof import("./HuntCanvas");
const RAID_GAMEPAD_ACTIONS_V116=[
  ["jump","Sauter"],["melee","Attaque de mêlée"],["weapon","Utiliser l’arme"],["weaponNext","Arme suivante"],
  ["scan","Scanner"],["cloak","Camouflage"],["heal","Medicomp"],["interact","Interagir"],
  ["gearOne","Équipement 1"],["gearTwo","Équipement 2"],["aim","Viser"],["pause","Pause"],
] as const;
export interface WarHeroCommandReplyV116 { accepted:boolean;message:string }
interface Props {
  run:WarHeroRunV116;targetName:string;enabled:boolean;
  onCommand:(command:WarHeroActionCommandV116)=>Promise<WarHeroCommandReplyV116>;
  createYautjaVocalAudio?:YautjaVocalFactory;
  onSound?:(sound:GameSfxId)=>void;onMusicContext?:(context:GameMusicContext|null)=>void;
  onTerminalPendingChange?:(pending:boolean)=>void;
}
export default function ClanWarHeroActionV116({run,targetName,enabled,onCommand,createYautjaVocalAudio,onSound,onMusicContext,onTerminalPendingChange}:Props){
  const [feedback,setFeedback]=useState("");
  const [busy,setBusy]=useState(false);
  const [dossier,setDossier]=useState<"mandat"|"equipement"|"commandes"|null>(null);
  const mission=useMemo(()=>warHeroActionMissionV116(targetName),[targetName]);
  const controls=useMemo(()=>controlBindingsForContext("hunt",run.hunter.controlBindings),[run.hunter.controlBindings]);
  const saved=run.checkpoint?.snapshot.checkpoint;
  const objectiveIds=mission.objectives.map(objective=>objective.id);
  // This is a read-only view of the last acknowledged archive, never live
  // telemetry or an alternative to the native resume/terminal validation.
  const savedObjectives=saved&&typeof saved==="object"&&!Array.isArray(saved)?saved.completedObjectives:null;
  const completed=Array.isArray(savedObjectives)&&savedObjectives.every(id=>typeof id==="string"&&objectiveIds.includes(id))&&
    new Set(savedObjectives).size===savedObjectives.length?new Set(savedObjectives as string[]):null;
  const savedPhase=saved&&typeof saved==="object"&&!Array.isArray(saved)?saved.phase:null;
  const phaseLabel=savedPhase==="tracking"?"Reconnaissance":savedPhase==="target"?"Contact":
    savedPhase==="trophy"?"Récupération":savedPhase==="extraction"?"Extraction":run.checkpoint?"Point enregistré":"Insertion";
  const required=mission.objectives.filter(objective=>objective.required);
  const confirmed=completed?required.filter(objective=>completed.has(objective.id)).length:0;
  const resumed=async()=>{
    if(!enabled||busy)return;
    setBusy(true);
    try{const response=await onCommand({type:"resume",operationId:run.operationId,runId:run.runId,expectedSequence:run.sequence});
      setFeedback(response.message);}catch{setFeedback("Reprise non confirmée. Le point enregistré reste conservé.");}
    finally{setBusy(false);}
  };
  return <section className={styles.panel} aria-labelledby="war-hero-v116-title" data-war-hero-run={run.runId}
    data-war-hero-operation={run.operationId} data-war-hero-sequence={run.sequence} data-war-hero-suspended={run.suspended}
    data-war-hero-dossier={dossier??"closed"}>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>MANDAT DU CLAN · ACTION DIRECTE</p><h3 id="war-hero-v116-title">Raid du relais de forge</h3>
        <p className={styles.identity}>{run.hunter.hunterName} · {targetName}</p></div>
      <div className={styles.headerActions}><span className={styles.difficulty}>{DIFFICULTY_BY_ID[run.hunter.difficulty].name}</span>
        <button type="button" className={styles.dossierButton} disabled={!enabled} aria-haspopup="dialog"
          onClick={()=>setDossier("mandat")}>Consulter le mandat</button></div>
    </header>
    <div className={styles.telemetry} aria-label="Dernier état confirmé du raid">
      <span><small>Point durable</small><strong>{run.checkpoint?Math.floor(run.elapsed)+" s":"Non établi"}</strong></span>
      <span><small>Phase enregistrée</small><strong>{phaseLabel}</strong></span>
      <span><small>Objectifs enregistrés</small><strong>{run.checkpoint&&!completed?"Indisponibles":confirmed+" / "+required.length}</strong></span>
    </div>
    {!enabled&&<p className={styles.notice} role="status">Action en pause : le terrain conserve le chasseur, sa position et ses ressources.</p>}
    {run.suspended?<div className={styles.suspended}>
        <div><p className={styles.eyebrow}>LIAISON CONSERVÉE</p><h4>Raid suspendu</h4>
          <p>Dernier point confirmé : {Math.floor(run.elapsed)} s. Le combattant demeure affecté au même raid.</p></div>
        <button type="button" disabled={busy||!enabled} onClick={()=>void resumed()}>Reprendre le raid sauvegardé</button>
      </div>:<RunningWarHeroV116 createYautjaVocalAudio={createYautjaVocalAudio} key={run.runId} initialRun={run} targetName={targetName} enabled={enabled&&dossier===null} onCommand={onCommand} onSound={onSound} onMusicContext={onMusicContext} onTerminalPendingChange={onTerminalPendingChange}/>}
    {feedback&&<p className={styles.feedback} role="status">{feedback}</p>}
    <ClanWarCommandOverlay open={dossier!==null} onClose={()=>setDossier(null)} title="Mandat du relais de forge"
      eyebrow="CONSEIL DU CLAN · DOSSIER D’ACTION" kind="dialog">
      <div className={styles.dossier} data-war-hero-dossier-content>
        <nav className={styles.dossierNav} aria-label="Rubriques du mandat">
          {([["mandat","Objectifs"],["equipement","Équipement"],["commandes","Commandes"]] as const).map(([id,label])=>
            <button type="button" key={id} aria-pressed={dossier===id} onClick={()=>setDossier(id)}>{label}</button>)}
        </nav>
        {dossier==="mandat"&&<section className={styles.dossierSection} aria-labelledby="war-hero-v116-objectives">
          <div className={styles.dossierLead}><p className={styles.eyebrow}>THÉÂTRE D’EXERCICE · {targetName}</p>
            <h4 id="war-hero-v116-objectives">Neutraliser le relais, revenir vivant</h4>
            <p>Un seul combattant est engagé : {run.hunter.hunterName}. Les traces, balises, garde et sortie se traitent sur le terrain.</p></div>
          <ol className={styles.objectives}>
            {mission.objectives.map((objective,index)=><li key={objective.id} data-war-hero-objective={objective.id}
              data-confirmed={completed?.has(objective.id)??false}>
              <span className={styles.objectiveIndex} aria-hidden="true">{String(index+1).padStart(2,"0")}</span>
              <div><h5>{objective.label}</h5><p>{objective.description}</p></div>
              <span className={styles.objectiveState}>{completed?.has(objective.id)?"Confirmé":run.checkpoint&&!completed?"Non lu":"À accomplir"}</span>
            </li>)}
          </ol>
          <p className={styles.warning}>Après le duel, interrompre les trois consoles de purge avant la fin des 45 secondes. Préserver ensuite un accès à l’extraction.</p>
          <p className={styles.scope}>Les états ci-dessus viennent du dernier point durable, pas de la simulation en direct. Ce mandat est un exercice original sur le terrain volcanique du jeu ; ses résultats restent dans la seule session de guerre.</p>
        </section>}
        {dossier==="equipement"&&<section className={styles.dossierSection} aria-labelledby="war-hero-v116-kit">
          <div className={styles.dossierLead}><p className={styles.eyebrow}>COMBATTANT AFFECTÉ · {run.hunter.clanId??"DÉTACHEMENT"}</p>
            <h4 id="war-hero-v116-kit">{run.hunter.hunterName}</h4><p>Équipement acquis importé au départ du raid. Les réserves actuellement consommées restent visibles sur le terrain.</p></div>
          <dl className={styles.kit}>
            <div><dt>Armure</dt><dd>{ARMOR_BY_ID[run.hunter.loadout.armorId].name}<small>Amélioration {run.hunter.inventory.armorUpgrades[run.hunter.loadout.armorId]} / 2</small></dd></div>
            {run.hunter.loadout.weaponIds.map((id,index)=><div key={index}><dt>Arme {index+1}</dt>
              <dd>{WEAPON_BY_ID[id].name}<small>{WEAPON_BY_ID[id].role} · Amélioration {run.hunter.inventory.weaponUpgrades[id]} / 2</small></dd></div>)}
            {run.hunter.loadout.gearIds.map((id,index)=><div key={index}><dt>Équipement {index+1}</dt>
              <dd>{GEAR_BY_ID[id].name}<small>{GEAR_BY_ID[id].role} · Amélioration {run.hunter.inventory.gearUpgrades[id]} / 2</small></dd></div>)}
          </dl>
          <p className={styles.scope}>L’apparence, les réglages et les améliorations importés restent ceux de ce mandat. Consulter ce dossier ne remplace aucune arme et n’écrit pas dans la campagne.</p>
        </section>}
        {dossier==="commandes"&&<section className={styles.dossierSection} aria-labelledby="war-hero-v116-controls">
          <div className={styles.dossierLead}><p className={styles.eyebrow}>PROFIL DE COMMANDES IMPORTÉ</p>
            <h4 id="war-hero-v116-controls">Maîtriser le terrain</h4><p>Les raccourcis sont ceux du chasseur engagé. Les commandes tactiles du terrain restent disponibles sur mobile.</p></div>
          <h5 className={styles.commandHeading}>Clavier</h5>
          <dl className={styles.controls}>{controls.map(control=><div key={control.actionId}>
            <dt>{control.label}<small>{control.actionId==="hunt.aim"&&run.hunter.huntAccessibility.aimInput==="toggle"?"Appuyer pour basculer":
              control.actionId==="hunt.moveUp"&&run.hunter.huntAccessibility.gripInput==="toggle"?"Appuyer pour basculer la prise":
              control.behavior==="hold"?"Maintenir":"Appuyer"}</small></dt>
            <dd>{controlActionShortcut(control.actionId,run.hunter.controlBindings)}</dd>
          </div>)}</dl>
          <h5 className={styles.commandHeading}>Manette</h5>
          <dl className={styles.controls}>{RAID_GAMEPAD_ACTIONS_V116.map(([id,label])=><div key={id}>
            <dt>{label}</dt><dd>{HUNT_GAMEPAD_LABELS_V112[run.hunter.huntAccessibility.gamepadButtons[id]]}</dd>
          </div>)}</dl>
          <p className={styles.scope}>Visée : {run.hunter.huntAccessibility.aimInput==="toggle"?"bascule par appui":"maintenir"}.
            {" "}Prise en hauteur : {run.hunter.huntAccessibility.gripInput==="toggle"?"bascule par appui":"maintenir"}.
            {" "}Les sticks et commandes tactiles conservent le fonctionnement du terrain.</p>
        </section>}
        <footer className={styles.dossierFooter}>
          <p>La consultation gèle le même terrain. Après fermeture, reprendre l’action depuis la pause du terrain.</p>
          <button type="button" onClick={()=>setDossier(null)}>Retour au terrain</button>
        </footer>
      </div>
    </ClanWarCommandOverlay>
  </section>;
}
function RunningWarHeroV116({initialRun,targetName,enabled,onCommand,createYautjaVocalAudio,onSound,onMusicContext,onTerminalPendingChange}:{
  initialRun:WarHeroRunV116;targetName:string;enabled:boolean;onCommand:Props["onCommand"];onSound:Props["onSound"];onMusicContext:Props["onMusicContext"];
  createYautjaVocalAudio?:YautjaVocalFactory;
  onTerminalPendingChange:Props["onTerminalPendingChange"];
}){
  // Persisted checkpoints may re-render the parent; they never restart a live canvas.
  const [frozen]=useState(()=>({run:initialRun,mission:warHeroActionMissionV116(targetName)}));
  const [runtime,setRuntime]=useState<NativeRuntimeV116|null>(null);
  const [halted,setHalted]=useState(false);
  const [feedback,setFeedback]=useState("");
  const alive=useRef(true),terminal=useRef(false),suspending=useRef(false),failed=useRef(false);
  const sequence=useRef(initialRun.sequence),queue=useRef(Promise.resolve());
  const commandRef=useRef(onCommand),terminalPendingRef=useRef(onTerminalPendingChange);
  useEffect(()=>{commandRef.current=onCommand;terminalPendingRef.current=onTerminalPendingChange;},[onCommand,onTerminalPendingChange]);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  const native=frozen.run.checkpoint;
  useEffect(()=>{
    let live=true;
    void import("./HuntCanvas").then(module=>{if(live)setRuntime(module);}).catch(()=>{
      if(live){setHalted(true);setFeedback("Le moteur d’action ne peut pas être chargé. Le mandat et son point durable restent conservés.");}
    });
    return()=>{live=false;};
  },[]);
  useEffect(()=>()=>{onMusicContext?.(null);},[onMusicContext]);
  const compatible=useMemo(()=>!!runtime&&(!native||runtime.isRestorableHuntArchive(native.snapshot,native.retryCheckpoint)),[runtime,native]);
  const send=(body:
    | {type:"checkpoint";payload:HuntPersistencePayload;suspended:boolean;now:number}
    | {type:"finish";result:MissionResult}|{type:"death"}|{type:"withdraw"})=>{
    const endsRun=body.type!=="checkpoint";
    // A terminal event has already happened in the native simulation. A previous
    // checkpoint may suspend/unmount this canvas while its durable reply waits.
    // Keep ownership until this already-observed event has drained through the queue.
    if(endsRun)terminalPendingRef.current?.(true);
    queue.current=queue.current.then(async()=>{
      if(failed.current){if(endsRun)terminalPendingRef.current?.(false);return;}
      const response=await commandRef.current({...body,operationId:frozen.run.operationId,
        runId:frozen.run.runId,expectedSequence:sequence.current});
      if(response.accepted){
        // Protocol state outlives the React view. Only presentation is fenced by alive.
        if(body.type==="checkpoint")sequence.current++;
        if(body.type==="checkpoint"&&body.suspended&&alive.current)setHalted(true);
      }else{
        failed.current=true;terminal.current=true;
        if(alive.current)setHalted(true);
      }
      if(endsRun)terminalPendingRef.current?.(false);
      if(alive.current)setFeedback(response.message);
    }).catch(()=>{
      failed.current=true;terminal.current=true;
      if(endsRun)terminalPendingRef.current?.(false);
      if(alive.current){setHalted(true);setFeedback("Écriture du raid non confirmée. Le dernier point durable reste conservé.");}
    });
  };
  const checkpoint=(payload:HuntPersistencePayload,suspended:boolean)=>{
    if(terminal.current||suspending.current)return;
    if(!runtime?.isRestorableHuntArchive(payload.snapshot,payload.retryCheckpoint)){
      terminal.current=true;setHalted(true);setFeedback("Le point natif est incompatible ; aucune remise à zéro ni réussite n’est appliquée.");return;
    }
    if(suspended)suspending.current=true;
    send({type:"checkpoint",payload,suspended,now:Date.now()});
  };
  const finish=(result:MissionResult)=>{
    if(terminal.current||suspending.current)return;
    terminal.current=true;
    send({type:"finish",result});
  };
  const death=()=>{
    if(terminal.current||suspending.current)return;
    terminal.current=true;send({type:"death"});
  };
  const withdraw=()=>{
    if(terminal.current||!enabled)return;
    terminal.current=true;send({type:"withdraw"});
  };
  if((runtime&&!compatible)||halted)return <div className={styles.suspended}>
    <p role="status">{feedback||"Le point de reprise natif n’est pas compatible. Il est conservé sans créer une nouvelle rencontre."}</p>
    {!compatible&&<button type="button" disabled={!enabled} onClick={withdraw}>Clore ce raid par un repli</button>}
  </div>;
  if(!runtime)return <p role="status">Chargement du terrain d’action et des ressources natives…</p>;
  const NativeHunt=runtime.default;
  const hunter=frozen.run.hunter;
  return <div className={styles.field} data-war-native-hunt-v116={frozen.run.templateMissionId} inert={!enabled}>
      <NativeHunt mission={frozen.mission} externallyPaused={!enabled} encounterRun={frozen.run.encounterRun} insertionRunId={frozen.run.runId}
        loadout={hunter.loadout} inventory={hunter.inventory} appearance={hunter.appearance}
        heavyWearV146={hunter.heavyWear} gauntletVariantId={hunter.gauntletVariantId??undefined}
        difficulty={hunter.difficulty} controlBindings={hunter.controlBindings} huntAccessibility={hunter.huntAccessibility}
        reducedGore={hunter.reducedGore} screenShake={hunter.screenShake} highContrastVision={hunter.highContrastVision}
        resumeSnapshot={native?.snapshot??null} resumeRetryCheckpoint={native?.retryCheckpoint??null}
        onPersistHunt={payload=>checkpoint(payload,false)} onSuspendHunt={payload=>checkpoint(payload,true)}
        createYautjaVocalAudio={createYautjaVocalAudio} onInvalidateHunt={death} onFinish={finish} onAbort={finish} onSound={onSound} onMusicContext={onMusicContext}
        onResumeFailure={()=>{terminal.current=true;setHalted(true);setFeedback("Le moteur refuse cette reprise. Le point reste conservé ; clos le raid par un repli depuis le commandement.");}}/>
    {feedback&&<p className={styles.feedback} role="status">{feedback}</p>}
  </div>;
}
