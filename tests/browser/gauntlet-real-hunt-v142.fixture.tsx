import React,{useMemo,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import HuntCanvas,{type HuntPersistencePayload} from "../../app/game/HuntCanvas";
import {MISSION_BY_ID} from "../../app/game/data";
import { defaultSave, loadSaveWithStatus, reconcileSaveWrite, writeSaveWithStatus } from "../../app/game/save";
import { commitHunterCustomizationV146 } from "../../app/game/systems/hunterCustomizationPersistenceV146";
import HunterPieceForgeV146 from "../../app/game/HunterPieceForgeV146";
import HunterRigPreview from "../../app/game/HunterRigPreview";
import HomeworldModularHunter from "../../app/game/HomeworldModularHunter";
import type { HunterAppearance } from "../../app/game/types";
import {
 ACTIVE_HUNT_SAVE_VERSION,ACTIVE_HUNT_RUNTIME_REVISION,
 loadActiveHuntSave,writeActiveHuntSave,claimActiveHuntSave,type JsonObject,
} from "../../app/game/systems/activeHuntSave";
import {
 captureHuntGauntletV142,resumeHuntGauntletV142,
} from "../../app/game/systems/huntGauntletIdentityV142";

/** Real production HuntCanvas, real V1 sidecar and a seeded QA campaign.
 * Deliberately NOT the full GameClient navigation/quest-gating flow. */
const OWNER="2026-10-31T15:45:00.000Z",PREF="v142-qa-next-hunt";
const mission=MISSION_BY_ID["jungle-vey"];
if(!mission)throw Error("Missing real jungle mission");
interface V142Session {runId:string;startedAt:string;sequence:number;configuration:JsonObject|null;}
interface V142Resume {snapshot:JsonObject;retryCheckpoint:JsonObject|null;locked:string;}
const audit:{events:Array<Record<string,unknown>>;errors:string[]}={events:[],errors:[]};
declare global {
  interface Window { __huntGauntletV142Audit:typeof audit; }
}
window.__huntGauntletV142Audit=audit;
function Fixture(){
  const [forgeRun] = useState(() => new URLSearchParams(window.location.search).has("forge"));
  const [save,setSave] = useState(()=>{
    if (forgeRun) {
      const stored = loadSaveWithStatus();
      if (stored.loaded) return stored.save;
    }
    const next=defaultSave(OWNER);
    if (forgeRun) next.appearance.dreadStyleId = "ringed";
    if (!forgeRun) next.profile.rankId="elite"; // Exactly enough for Wolf/Feral, no study receipts.
    return next;
  });
  const [draft,setDraft] = useState<HunterAppearance | null>(null);
  const [stage,setStage]=useState(()=>{
    return loadActiveHuntSave().save?"suspended":forgeRun?"forge":"mission";
  });
  const [selected,setSelected]=useState(()=>localStorage.getItem(PREF)||(forgeRun?"jungle-hunter":"wolf"));
  const [resume,setResume]=useState<V142Resume|null>(null);
  const [runNumber,setRunNumber]=useState(0);
  const [error,setError]=useState("");
  const [initialSessionIdentity]=useState(()=>{
    const startedAt=new Date();
    return {
      runId:"qa-v142-original-"+startedAt.getTime().toString(36),
      startedAt:startedAt.toISOString(),
    };
  });
  const session=useRef<V142Session>({
    ...initialSessionIdentity,sequence:0,
    configuration:null,
  });
  function persist(payload:HuntPersistencePayload){
    const state=session.current;
    const initial:JsonObject=state.configuration??{
      inventory:save.inventory as unknown as JsonObject,
      loadout:save.loadout as unknown as JsonObject,
      appearance:save.appearance as unknown as JsonObject,
      gauntletVariantId:captureHuntGauntletV142(selected,save.profile.rankId,[]),
      visualOptions:{screenShake:false,reducedGore:true,highContrastVision:false},
      elapsedSeconds:0,
    };
    const configuration:JsonObject={
      ...initial,
      elapsedSeconds:Math.max(0,payload.elapsed),
    };
    state.configuration=configuration;
    const sidecar={
      version:ACTIVE_HUNT_SAVE_VERSION,runtimeRevision:ACTIVE_HUNT_RUNTIME_REVISION,
      ownerSaveCreatedAt:save.createdAt,missionId:mission.id,
      difficultyId:save.settings.difficultyId,encounterRun:0,
      runId:state.runId,sequence:state.sequence+1,
      startedAt:state.startedAt,savedAt:new Date().toISOString(),
      configuration,
      snapshot:payload.snapshot,retryCheckpoint:payload.retryCheckpoint,
    };
    const write=writeActiveHuntSave(sidecar);
    if(write.persisted){state.sequence++;audit.events.push({type:"persist",sequence:state.sequence,gauntletId:configuration.gauntletVariantId});}
    else {setError("Persist fail: "+write.failure);audit.errors.push(write.failure??"unknown");}
    return write.save;
  }
  const suspend=(payload:HuntPersistencePayload)=>{
    const sidecar=persist(payload);
    if(!sidecar)return;
    audit.events.push({type:"suspend",gauntletId:sidecar.configuration.gauntletVariantId,sequence:sidecar.sequence});
    setStage("suspended");
  };
  const resumeHunt=()=>{
    const prior=loadActiveHuntSave().save;
    if(!prior){setError("Saved hunt unavailable");return;}
    const current=selected;
    const locked=resumeHuntGauntletV142(
      prior.configuration,current,save.profile.rankId,save.gauntletV134?.claimedStudies??[],
    );
    const claimed=claimActiveHuntSave(prior,"qa-v142-resume-"+Date.now().toString(36));
    if(!claimed.persisted||!claimed.save){setError("Claim failed: "+claimed.failure);return;}
    session.current={
      runId:claimed.save.runId,
      startedAt:claimed.save.startedAt,
      sequence:claimed.save.sequence,
      configuration:claimed.save.configuration,
    };
    setResume({snapshot:claimed.save.snapshot,retryCheckpoint:claimed.save.retryCheckpoint,locked});
    audit.events.push({type:"resume",savedId:prior.configuration.gauntletVariantId,
      currentlyEquipped:current,locked,previousSequence:prior.sequence});
    setRunNumber(n=>n+1);
    setStage("mission");
  };
  const equipFeral=()=>{
    localStorage.setItem(PREF,"feral");setSelected("feral");
    audit.events.push({type:"other-preference",model:"feral"});
  };
  const currentVisualId=resume?.locked??captureHuntGauntletV142(selected,save.profile.rankId,[]);
  return <main data-testid="real-hunt-v142-fixture" data-stage={stage}
      data-equipped={selected} data-canvas-variant={currentVisualId}
      style={{maxWidth:1200,margin:"auto",padding:14,background:"#0f2025",color:"#d9fae9"}}>
    <h1>V142 · véritable moteur de chasse + sauvegarde V1</h1>
    <p>Chasse jungle réelle montée sur une campagne d&apos;essai isolée. Pas de validation de toute la navigation du jeu.</p>
    <nav style={{display:"flex",gap:10,flexWrap:"wrap"}}>
      <button type="button" onClick={equipFeral}>Équiper Feral pour la prochaine chasse</button>
      {stage==="suspended"&&<button type="button" onClick={resumeHunt}>Reprendre la mission suspendue</button>}
    </nav>
    {error&&<p role="alert">{error}</p>}
    <p role="status">État : {stage} · gauntlet cosmétique {currentVisualId}</p>
    {stage==="forge" && <>
      <HunterPieceForgeV146 save={save} onPreview={setDraft} onCommit={change=>{
        const commit = commitHunterCustomizationV146({
          current: save, expectedOwnerCreatedAt: OWNER, apply: change,
          write: writeSaveWithStatus, reconcile: reconcileSaveWrite,
        });
        if (!commit.ok) return false;
        setSave(commit.save);
        return true;
      }} />
      <div id="portrait" style={{position:"relative", height:380}}>
        <HunterRigPreview appearance={draft??save.appearance} armorId={save.loadout.armorId}
          weaponIds={save.loadout.weaponIds} gauntletVariantId={selected} gauntletOpen size={256} />
      </div>
      <div id="worn" style={{position:"relative", height:380}}>
        <HomeworldModularHunter morphId={save.appearance.bodyMorphId} dreadStyleId={save.appearance.dreadStyleId}
          appearance={save.appearance} gauntletVariantId={selected} showArmor />
      </div>
      <button type="button" onClick={()=>{setDraft(null);setStage("mission");}}>Partir en chasse</button>
    </>}
    {stage==="mission"&&<HuntCanvas
      key={runNumber}
      mission={mission}
      encounterRun={0}
      loadout={save.loadout}
      inventory={save.inventory}
      difficulty={save.settings.difficultyId}
      appearance={save.appearance}
      gauntletVariantId={currentVisualId}
      reducedGore={true} screenShake={false} highContrastVision={false}
      resumeSnapshot={resume?.snapshot??null}
      resumeRetryCheckpoint={resume?.retryCheckpoint??null}
      onPersistHunt={persist}
      onSuspendHunt={suspend}
      onFinish={()=>{audit.events.push({type:"finished"});setStage("completed");}}
      onAbort={()=>{audit.events.push({type:"aborted"});setStage("completed");}}
      onResumeFailure={()=>{audit.errors.push("resume-failed");setError("Resume rejected");}}
    />}
  </main>;
}
const mount=document.getElementById("root");
if(!mount)throw Error("Missing React root");
createRoot(mount).render(<Fixture/>);
