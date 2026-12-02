"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { HuntPersistencePayload } from "./HuntCanvas";
import type { GameSfxId, GameMusicContext } from "./sound";
import type { MissionResult } from "./types";
import { warHeroActionMissionV116, type WarHeroActionCommandV116 } from "./systems/clanWarHeroActionV116";
import type { WarHeroRunV116 } from "./systems/clanWarHeroContractV116";
import styles from "./ClanWarHeroActionV116.module.css";
type NativeRuntimeV116=typeof import("./HuntCanvas");
export interface WarHeroCommandReplyV116 { accepted:boolean;message:string }
interface Props {
  run:WarHeroRunV116;targetName:string;enabled:boolean;
  onCommand:(command:WarHeroActionCommandV116)=>Promise<WarHeroCommandReplyV116>;
  onSound?:(sound:GameSfxId)=>void;onMusicContext?:(context:GameMusicContext|null)=>void;
  onTerminalPendingChange?:(pending:boolean)=>void;
}
export default function ClanWarHeroActionV116({run,targetName,enabled,onCommand,onSound,onMusicContext,onTerminalPendingChange}:Props){
  const [feedback,setFeedback]=useState("");
  const [busy,setBusy]=useState(false);
  const resumed=async()=>{
    if(!enabled||busy)return;
    setBusy(true);
    try{const response=await onCommand({type:"resume",operationId:run.operationId,runId:run.runId,expectedSequence:run.sequence});
      setFeedback(response.message);}catch{setFeedback("Reprise non confirmée. Le point enregistré reste conservé.");}
    finally{setBusy(false);}
  };
  return <section className={styles.panel} aria-labelledby="war-hero-v116-title" data-war-hero-run={run.runId}
    data-war-hero-operation={run.operationId} data-war-hero-sequence={run.sequence} data-war-hero-suspended={run.suspended}>
    <header className={styles.header}>
      <div><h3 id="war-hero-v116-title">Raid du relais de forge</h3>
        <p>{run.hunter.hunterName} · {targetName} · {run.hunter.clanId??"Détachement de la session"}</p></div>
      <span>Action en 2D · {run.hunter.difficulty}</span>
    </header>
    <p className={styles.notice}>Relever les trois traces, récupérer les trois balises, neutraliser le poste et rejoindre
      l’extraction. L’apparence et l’équipement du chasseur sont importés pour cette partie ; le résultat reste dans la guerre.</p>
    {!enabled&&<p role="status">Action en pause : le terrain conserve le chasseur, sa position et ses ressources.</p>}
    {run.suspended?<div className={styles.suspended}>
        <p>Dernier point confirmé : {Math.floor(run.elapsed)} s. Le combattant demeure affecté au même raid.</p>
        <button type="button" disabled={busy||!enabled} onClick={()=>void resumed()}>Reprendre le raid sauvegardé</button>
      </div>:<RunningWarHeroV116 key={run.runId} initialRun={run} targetName={targetName} enabled={enabled} onCommand={onCommand} onSound={onSound} onMusicContext={onMusicContext} onTerminalPendingChange={onTerminalPendingChange}/>}
    {feedback&&<p role="status">{feedback}</p>}
  </section>;
}
function RunningWarHeroV116({initialRun,targetName,enabled,onCommand,onSound,onMusicContext,onTerminalPendingChange}:{
  initialRun:WarHeroRunV116;targetName:string;enabled:boolean;onCommand:Props["onCommand"];onSound:Props["onSound"];onMusicContext:Props["onMusicContext"];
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
        onInvalidateHunt={death} onFinish={finish} onAbort={finish} onSound={onSound} onMusicContext={onMusicContext}
        onResumeFailure={()=>{terminal.current=true;setHalted(true);setFeedback("Le moteur refuse cette reprise. Le point reste conservé ; clos le raid par un repli depuis le commandement.");}}/>
    {feedback&&<p className={styles.feedback} role="status">{feedback}</p>}
  </div>;
}
