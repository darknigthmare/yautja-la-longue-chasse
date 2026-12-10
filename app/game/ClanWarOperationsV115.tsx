"use client";
import type { YautjaVocalFactory } from "./systems/yautjaVocalAudio";
// FIELD_PROPS_20261103

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { GAUNTLET_PALETTES_V132,gauntletByIdV132 } from "./systems/clanWarGauntletCatalogV132";
import { planWarRouteV6, type WarRulesV6 } from "./systems/clanWarBibleV6";
import { warMissionTerrainV116,warTerrainCellBlockedV116, type WarMissionTerrainV116 } from "./systems/clanWarMissionTerrainV116";
import { warSourceRtsScenarioV119, warRtsScriptedEligibilityV119,
  type WarSourceRtsScenarioIdV119,
} from "./systems/clanWarRtsScenariosV119";
import {
  WAR_OPERATIONS_STORAGE_V115, beginWarOperationV115, commandRtsV115, commandStealthV115,
  createWarOperationsV115, issueWarRtsRealtimeOrderV115,
  holdWarRtsAlternatingV119,
  upgradeWarAssaultApV117, issueWarAssaultSpecialV117, toggleWarAssaultCloakV115,
  queueWarRecruitmentV115,
  queueWarTreatmentV116, cancelWarTreatmentV116,
  leaveWarOperationV115, readWarOperationsV115, stepWarRtsRealtimeV115, toggleWarRtsRealtimeV115,
  settleWarDueEventsV151, settleWarOuterOpsV115, recallWarOuterMissionV116, stepAssaultV115, warAssaultWaveProfileV140,
  warMissionEligibleV115, warOuterSecondsRemainingV115,
  type WarMissionModeV115, type OuterFocusV115, type WarOperationsStateV115,
  type WarOperationsUpdateV115, type WarRtsV115, type WarAssaultStepV115,
} from "./systems/clanWarOperationsV115";
import type {WarMissionReportV115} from "./systems/clanWarOperationsV115";
import {reinforceWarAssaultLineV135,redirectWarOuterOpsV135} from "./systems/clanWarParallelModesV135";
import {orderWarAssaultHoldV136,supplyWarOuterMissionV136} from "./systems/clanWarParallelModesV136";
import {withdrawWarAssaultSquadV137,orderWarOuterReconHaltV137} from "./systems/clanWarParallelModesV137";
import {fallbackWarAssaultV139} from "./systems/clanWarParallelModesV139";
import {planWarAssaultWavesV140,planWarOuterIncidentsV140} from "./systems/clanWarOpenBacklogV140";
import {
 commandWarAssaultSurgeV138,requestWarOuterSignalV138,
 warStealthGuardVisibleV138,warStealthSoundBearingV138,
} from "./systems/clanWarParallelModesV138";
import {warOuterWeightedProgressV141} from "./systems/clanWarOuterWeightedProgressV141";
import {warOuterRouteChoicesV142} from "./systems/clanWarOuterChoicesV142";
import {issueWarAssaultFocusV142} from "./systems/clanWarFocusV142";
import { assaultSightReadout, ClanWarAssaultSignal } from "./ClanWarAssaultSignal";
import {WAR_ASSAULT_CLOAK_CAPACITY_V115, warAssaultCanSeeActorV141} from "./systems/clanWarAssaultContactV141";
import {commandWarAssaultBraceV143} from "./systems/clanWarBraceV143";
import {commandWarAssaultRegroupV144} from "./systems/clanWarRegroupV144";
import {commandWarAssaultInterposeV145} from "./systems/clanWarInterposeV145";
import {warOuterTravelLedgerV145} from "./systems/clanWarTravelLedgerV145";
import {buildWarCouncilAuditV146} from "./systems/clanWarCouncilAuditV146";
import {commandWarOuterRerouteV144} from "./systems/clanWarOuterRerouteV144";
import {commandWarOuterPaceV144} from "./systems/clanWarOuterPaceV144";
import {inspectWarOuterPassageV144} from "./systems/clanWarOuterInspectionV144";
import {commandWarStealthAlertReinforcementV144,setStealthReinforcementMode} from "./systems/clanWarStealthReinforcementV144";
import {regroupWarAssaultV144} from "./systems/clanWarAssaultRegroupV144";
import {commandWarAssaultBaseScreenV144} from "./systems/clanWarBaseScreenV144";
import {commandWarStealthDashV143} from "./systems/clanWarStealthDashV143";
import {commandWarOuterIncidentV143,warOuterIncidentV143} from "./systems/clanWarOuterIncidentV143";
import {planWarStealthStepV142,commandWarStealthStepV142} from "./systems/clanWarStealthPathV142";
import {auditWarOperationsDebriefsV144} from "./systems/clanWarDebriefV144";
import {buildWarCouncilAuditV147} from "./systems/clanWarCouncilReviewV147";
import ClanWarFieldSprite from "./ClanWarFieldSprite";
import ClanWarConsoleArt from "./ClanWarConsoleArt";
import ClanWarRtsGroupOrders from "./ClanWarRtsGroupOrders";
import {issueWarRtsGroupOrder} from "./systems/clanWarRtsGroupOrders";
import ClanWarOuterBriefingV115 from "./ClanWarOuterBriefingV115";
import ClanWarUnitSprite from "./ClanWarUnitSprite";
import ClanWarAssaultStageV234 from "./ClanWarAssaultStageV234";
import ClanWarAssaultCommandDockV235 from "./ClanWarAssaultCommandDockV235";
import { commandWarAssaultOrderV236 } from "./systems/clanWarAssaultTerrainV236";
import {WAR_ASSAULT_SCENARIOS_V238,warAssaultScenarioV238,warAssaultLayoutV238,warAssaultActorPointV238,warAssaultTargetableV238} from "./systems/clanWarAssaultMapsV238";
import {warAssaultScenarioIssueV238,warAssaultRecoveryLayoutV238} from "./systems/clanWarAssaultMissionsV238";
import { warAssaultReadinessV237 } from "./systems/clanWarAssaultReadinessV237";
import { WAR_ASSAULT_TICK_MS_V235, warAssaultBriefV235 } from "./systems/clanWarAssaultTacticsV235";
import ClanWarRts25dV234 from "./ClanWarRts25dV234";
import {clanWarUnitSpriteSource} from "./systems/clanWarUnitSprites";
import {fieldKeyboardAction,fieldKeyboardTargetBlocked,fieldShortcutAttributes,fieldShortcutKeys,fieldShortcutLabel,type FieldAction} from "./systems/clanWarFieldControls";
import ClanWarFieldShortcuts,{useClanWarFieldShortcuts} from "./ClanWarFieldShortcuts";
import { createWarFencePortV94 } from "./systems/clanWarFenceV94";
import { readWarOperationsArchive, writeWarOperationsArchive, repairWarOperationsArchive,
  adoptWarOperationsLegacyArchive, snapshotWarOperationsLegacyArchive, exportWarOperationsLegacyArchive,
  type WarOperationsArchiveBaseline, type WarOperationsLegacySnapshot } from "./systems/clanWarOperationsArchive";
import type { RecordedSceneAudioPort } from "./systems/sceneAudio";
import ClanWarCommandOverlay from "./ClanWarCommandOverlay";
import ClanWarHeroActionV116, {type WarHeroCommandReplyV116} from "./ClanWarHeroActionV116";
import {beginWarHeroActionV116,commandWarHeroActionV116,warHeroActionIssueV116,
  type WarHeroActionCommandV116} from "./systems/clanWarHeroActionV116";
import type {WarHeroHunterV116} from "./systems/clanWarHeroContractV116";
import type {GameSfxId,GameMusicContext} from "./sound";
import styles from "./ClanWarOperationsV115.module.css";
import type { SaveGame } from "./types";
import { clanWarRealtimeChoiceForModeV1, clanWarRealtimeSeedV1, settleWarOperationRealtimeV115, type ClanWarRealtimeResultV1 } from "./systems/clanWarRealtimeChoiceV1";
import { CLAN_WAR_OUTER_REALTIME_DATA_V115, clanWarOuterRealtimeChoiceV115, settleWarOuterRealtimeV115 } from "./systems/clanWarOuterRealtimeV115";
import { ClanWarRealtimeButtonV1, ClanWarRealtimeStageV1, type ClanWarRealtimeRunRequestV1 } from "./ClanWarRealtimeChoiceV1";

const modeLabels: Record<WarMissionModeV115, string> = {
  assault: "Assaut latéral · déploiement AP", outer: "Mandats délégués · rapport différé",
  stealth: "Infiltration et sabotage", rts: "Bataille totale · commandement RTS",
};
const modeBriefings: Record<WarMissionModeV115, string> = {
  assault: "Manœuvrer entre les terrasses, réaliser le contrat et ramener vos formations.",
  outer: "Confier une route à un détachement et suivre son retour au clan.",
  stealth: "Approcher sans bruit, neutraliser le relais et rejoindre l’extraction.",
  rts: "Commander en 2,5D : déplacements libres, formations et objectifs tactiques.",
};
const focusLabels: Record<OuterFocusV115, string> = {
  recon: "Reconnaissance", intercept: "Interception", escort: "Protection de passage",
};
const formatTime = (seconds:number) => String(Math.floor(seconds / 60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
type Props={rules:WarRulesV6;active?:boolean;
  /** Battle campaigns (clanWarConquestV1): preselected mode and a callback for each new mission report. */
  initialMode?:WarMissionModeV115;onOutcome?:(report:WarMissionReportV115)=>void;persist?:boolean;initialScenarioId?:WarSourceRtsScenarioIdV119|null;gauntletId?:string;holographic?:boolean;createSceneAudio?:()=>RecordedSceneAudioPort|null;createYautjaVocalAudio?:YautjaVocalFactory;heroHunter?:WarHeroHunterV116|null;
  /** Campaign save: lets the hunter lead an assault/infiltration mandate in person (real-time choice). Absent → command only. */
  fieldSave?:SaveGame|null;
  /** Show the real-time choice on the active mission (default true). Conquest already offered it before launch. */
  offerRealtime?:boolean;onHeroSound?:(sound:GameSfxId)=>void;onHeroMusicContext?:(context:GameMusicContext|null)=>void;onHeroInputOwnerChange?:(owns:boolean)=>void;onHeroExitReadyChange?:(ready:boolean)=>void};

const tacticalDirections = [
  { action: "up", label: "haut", dx: 0, dy: -1 },
  { action: "right", label: "droite", dx: 1, dy: 0 },
  { action: "down", label: "bas", dx: 0, dy: 1 },
  { action: "left", label: "gauche", dx: -1, dy: 0 },
] as const;

function selectedRtsActor(rts: WarRtsV115 | undefined, preferredTeamId: string) {
  const live = rts?.actors.filter(actor => actor.side === "ally" && actor.hp > 0);
  return live?.find(actor => actor.teamId === preferredTeamId) ?? live?.[0];
}

function describeStealthNeighbors(
  terrain: WarMissionTerrainV116,
  actor: { x: number; y: number; gridPowered?: boolean },
): string {
  return tacticalDirections.map(({ label, dx, dy }) => {
    const x = actor.x + dx, y = actor.y + dy;
    let tile = "passage";
    if (x < 0 || y < 0 || x >= terrain.width || y >= terrain.height) tile = "limite de la carte";
    else if (x === terrain.poweredDoor.x && y === terrain.poweredDoor.y) {
      tile = actor.gridPowered === false ? "porte fermée" : "porte franchissable";
    } else if (warTerrainCellBlockedV116(terrain, x, y)) tile = "obstacle";
    else if (terrain.cover.includes(x + "," + y)) tile = "couvert";
    return label + " " + tile;
  }).join(", ");
}

export default function ClanWarOperationsV115({rules,initialMode,onOutcome,active=true,persist=false,initialScenarioId=null,gauntletId="jungle-hunter",holographic=false,createSceneAudio,createYautjaVocalAudio,fieldSave=null,offerRealtime=true,heroHunter=null,onHeroSound,onHeroMusicContext,onHeroInputOwnerChange,onHeroExitReadyChange}:Props) {
  const sourcePilotSiteId=(initialScenarioId==="W3-RTS05"||initialScenarioId==="W3-RTS06")?"W3-K13":
    (initialScenarioId==="W3-RTS03"||initialScenarioId==="W3-RTS04")?"W3-K07":"W3-K02";
  const [world,setWorld]=useState<WarOperationsStateV115>(()=>createWarOperationsV115(rules));
  const worldRef=useRef(world);
  const fieldRoot=useRef<HTMLElement>(null);
  const stealthMapId = useId();
  const rtsMapId = useId();
  const fieldShortcuts = useClanWarFieldShortcuts();
  const listenAudio=useRef<RecordedSceneAudioPort|null>(null);
  const listenAudible=useRef(false);
  const councilAudit=useMemo(()=>buildWarCouncilAuditV146(world,null,rules),[world,rules]);
  const knownArchiveBytesRef=useRef<string|null>(null);
  const archiveBaselineRef=useRef<WarOperationsArchiveBaseline|null>(null);
  const archiveFence=useMemo(()=>createWarFencePortV94(),[]);
  const [archiveRepair,setArchiveRepair]=useState(false);
  const [legacyReview,setLegacyReview]=useState<{snapshot:WarOperationsLegacySnapshot;available:boolean;reason:string}|null>(null);
  const writingV115Ref=useRef(false);
  const writeSettledV115Ref=useRef<Promise<void>>(Promise.resolve());
  const mountedV115Ref=useRef(false);
  const activeV115Ref=useRef(active);
  useEffect(()=>{activeV115Ref.current=active;},[active]);
  useEffect(()=>{mountedV115Ref.current=true;return()=>{mountedV115Ref.current=false;};},[]);
  const [commandPanel,setCommandPanel]=useState<"briefing"|"recruitment"|"medical"|"reports"|"archive"|"outer"|null>(null);
  const [modernRtsOpen,setModernRtsOpen]=useState(false);
  const [assaultPaused,setAssaultPaused]=useState(false);
  const [assaultSelection,setAssaultSelection]=useState("");
  const [assaultScenario,setAssaultScenario]=useState<string>("CW120-A-OR-004");
  const [assaultRecoveryLayout,setAssaultRecoveryLayout]=useState("");
  const [assaultRecoveryTeamIds,setAssaultRecoveryTeamIds]=useState<string[]>([]);
  const [assaultStep,setAssaultStep]=useState<WarAssaultStepV115|null>(null);
  const [fieldVisible,setFieldVisible]=useState(true);
  useEffect(()=>{
    const update=()=>setFieldVisible(!document.hidden);
    update();document.addEventListener("visibilitychange",update);
    return()=>document.removeEventListener("visibilitychange",update);
  },[]);
  const [briefingStep,setBriefingStep]=useState<"mode"|"target"|"teams">("mode");
  const [outerDossierId,setOuterDossierId]=useState("");
  const [hydrated,setHydrated]=useState(false),[blocked,setBlocked]=useState(false);
  const [heroTerminalPendingV116,setHeroTerminalPendingV116]=useState(false);
  function heroTerminalPendingChangeV116(pending:boolean){
    setHeroTerminalPendingV116(pending);
    // Fence a direct host exit in the same event that observed native death/finish.
    if(pending)onHeroExitReadyChange?.(false);
  }
  const [storageIssue,setStorageIssue]=useState(""),[message,setMessage]=useState("Choisissez votre théâtre, vos équipes, puis le type d'opération.");
  const [mode,setMode]=useState<WarMissionModeV115>(initialMode??(initialScenarioId?"rts":"assault")),[focus,setFocus]=useState<OuterFocusV115>("recon");
  const [nativeAction,setNativeAction]=useState(false);
  // Real-time run of the active mission (launch-time choice, never stored); the grid field is frozen while it plays.
  const [realtimeRun,setRealtimeRun]=useState<{missionId:string;request:ClanWarRealtimeRunRequestV1;outerId?:string;ledAt?:number}|null>(null);
  const [targetId,setTargetId]=useState(initialScenarioId?
    rules.territories.find(item=>item.id===sourcePilotSiteId)?.id??rules.territories[1]?.id??"":
    rules.territories[1]?.id??"");
  const [selectedIds,setSelectedIds]=useState<string[]>([]);
  const [outerRouteChoice,setOuterRouteChoice]=useState("");
  const [rtsSelectedId,setRtsSelectedId]=useState("");
  const [rtsScenarioId,setRtsScenarioId]=useState<"free"|WarSourceRtsScenarioIdV119>(initialScenarioId??"free");
  const [recruitUnitId,setRecruitUnitId]=useState(rules.units.find(unit=>unit.id==="W3-U14")?.id??rules.units[8]?.id??rules.units[0]?.id??"");
  const [careMemberId,setCareMemberId]=useState("");
  const [careMedicTeamId,setCareMedicTeamId]=useState("");
  const [now,setNow]=useState(0);
  // Battle campaigns: report each mission concluded after hydration, exactly once.
  const reportedIdsRef=useRef<Set<string>|null>(null);
  const onOutcomeRef=useRef(onOutcome);
  useEffect(()=>{onOutcomeRef.current=onOutcome;},[onOutcome]);
  useEffect(()=>{
    if(!hydrated)return;
    if(!reportedIdsRef.current){reportedIdsRef.current=new Set(world.reports.map(item=>item.id));return;}
    for(const report of world.reports){
      if(reportedIdsRef.current.has(report.id))continue;
      reportedIdsRef.current.add(report.id);onOutcomeRef.current?.(report);
    }
  },[hydrated,world.reports]);
  const defaultSource=rules.metadata.sha256;

  useEffect(()=>{
    // Loading an external browser archive is an asynchronous subscription
    // event, never a cascading synchronous render during effect setup.
    let cancelled=false;
    const ticket=window.setTimeout(async()=>{
      let current=createWarOperationsV115(rules),lock=false,issue="";
      archiveBaselineRef.current=null;
      setLegacyReview(null);
      if(persist) {
        try {
          const loaded=await readWarOperationsArchive(window.localStorage,rules,archiveFence);
          if(cancelled)return;
          if(loaded.status==="ready"||loaded.status==="recovery"){
            archiveBaselineRef.current=loaded.baseline;
            knownArchiveBytesRef.current=loaded.baseline.raw;
            if(loaded.state)current=loaded.state;
            if(loaded.status==="recovery"){
              lock=true;issue="Écriture V115 interrompue : intention durable retrouvée. Confirmez sa reprise avant de poursuivre l’exercice.";
            }
            setArchiveRepair(loaded.status==="recovery");
          }else if(loaded.status==="legacy-available"||loaded.status==="legacy-blocked"){
            archiveBaselineRef.current=loaded.baseline;knownArchiveBytesRef.current=null;
            if(loaded.state)current=loaded.state;
            lock=true;issue=loaded.reason;setArchiveRepair(false);
            setLegacyReview({snapshot:loaded.legacy,available:loaded.status==="legacy-available",reason:loaded.reason});
          }else{
            lock=true;setArchiveRepair(false);
            issue=loaded.status==="conflict"?"Archive V115 et registre transactionnel en conflit : octets conservés, aucune écriture. Rechargez pour relire l’archive.":
              loaded.status==="incompatible"?"Archive V115 illisible ou incompatible : octets conservés, aucune réécriture autorisée.":
              "Vérification transactionnelle V115 indisponible : archive conservée en lecture seule. Rechargez pour réessayer.";
          }
        } catch {lock=true;issue="Stockage indisponible : archive existante préservée. Les opérations sont verrouillées.";}
      }
      if(cancelled)return;
      worldRef.current=current;setWorld(current);setBlocked(lock);setStorageIssue(issue);
      // Restore the actual persisted mission rather than defaulting to Assault.
      const resumedMode:WarMissionModeV115=current.active?.mode ??
        (current.outer.length>0?"outer":initialMode??(initialScenarioId?"rts":"assault"));
      setMode(resumedMode);
      setAssaultPaused(current.active?.mode==="assault");
      setAssaultSelection(current.active?.mode==="assault"?current.active.teamIds[0]??"":"");
      setRtsSelectedId(current.active?.mode==="rts" ? current.active.teamIds[0]??"" : "");
      const activeTeams=current.teams.filter(team=>!current.assignments[team.id]&&team.members.some(member=>member.status==="fit"));
      if(initialScenarioId==="W3-RTS01"){
        const scout=activeTeams.find(team=>["W3-U01","W3-U02","W3-U05","W3-U06"].includes(team.unitId));
        const porter=activeTeams.find(team=>["W3-U17","W3-U19"].includes(team.unitId));
        setSelectedIds([...(scout?[scout.id]:[]),...(porter?[porter.id]:[])]);
      }else if(initialScenarioId==="W3-RTS02"){
        const guard=activeTeams.find(team=>team.unitId==="W3-U07");
        const support=activeTeams.find(team=>team.id!==guard?.id);
        setSelectedIds([...(guard?[guard.id]:[]),...(support?[support.id]:[])]);
      }else if(initialScenarioId==="W3-RTS03"){
        const porter=activeTeams.find(team=>team.unitId==="W3-U19");
        const artisans=activeTeams.find(team=>team.unitId==="W3-U20");
        setSelectedIds([...(porter?[porter.id]:[]),...(artisans?[artisans.id]:[])]);
      }else if(initialScenarioId==="W3-RTS04"){
        const guard=activeTeams.find(team=>team.unitId==="W3-U07");
        const scout=activeTeams.find(team=>team.id!==guard?.id);
        setSelectedIds([...(guard?[guard.id]:[]),...(scout?[scout.id]:[])]);
      }else if(initialScenarioId==="W3-RTS05"){
        const scout=activeTeams.find(team=>team.unitId==="W3-U01");
        const tracker=activeTeams.find(team=>team.unitId==="W3-U04");
        setSelectedIds([...(scout?[scout.id]:[]),...(tracker?[tracker.id]:[])]);
      }else if(initialScenarioId==="W3-RTS06"){
        const guide=activeTeams.find(team=>team.unitId==="W3-U02");
        const extraction=activeTeams.find(team=>team.unitId==="W3-U17");
        setSelectedIds([...(guide?[guide.id]:[]),...(extraction?[extraction.id]:[])]);
      }else setSelectedIds(activeTeams.slice(0,2).map(team=>team.id));
      setTargetId(current.active?.targetId ?? current.outer[0]?.targetId ??
        (initialScenarioId?rules.territories.find(item=>item.id===sourcePilotSiteId)?.id:undefined) ??
        rules.territories[1]?.id??"");
      setHydrated(true);setNow(Date.now());
    },0);
    return ()=>{cancelled=true;window.clearTimeout(ticket);};
  },[rules,persist,defaultSource,initialScenarioId,initialMode,sourcePilotSiteId,archiveFence]);

  /** V148: a stale tab must never overwrite another tab's V115 archive,
   * including through reset, or after a dropped background storage event.
   * This compares the exact locally observed bytes; it is not a remote/cloud
   * transaction and does not claim to solve simultaneous non-cooperating writes. */
  function verifyOwnV115ArchiveV148():boolean {
    if(!persist) return true;
    try {
      if(window.localStorage.getItem(WAR_OPERATIONS_STORAGE_V115)===knownArchiveBytesRef.current) return true;
      setBlocked(true);
      setStorageIssue("Front V115 modifié dans un autre onglet : aucune action ni réinitialisation. Rechargez pour consulter l’archive actuelle.");
    } catch {
      setBlocked(true);
      setStorageIssue("Stockage V115 indisponible : aucune nouvelle écriture ni réinitialisation autorisée.");
    }
    return false;
  }

  useEffect(()=>{
    if(!persist||!hydrated) return;
    let cancelled=false;
    const verifyOnReturn=()=>{
      if(cancelled||!mountedV115Ref.current||!activeV115Ref.current||document.visibilityState!=="visible")return;
      if(writingV115Ref.current){
        void writeSettledV115Ref.current.then(()=>verifyOnReturn());
        return;
      }
      try {
        if(window.localStorage.getItem(WAR_OPERATIONS_STORAGE_V115)!==knownArchiveBytesRef.current){
          setBlocked(true);
          setStorageIssue("Front V115 modifié dans un autre onglet : opérations verrouillées avant toute nouvelle action.");
        }
      } catch {
        setBlocked(true);
        setStorageIssue("Stockage V115 indisponible : aucune nouvelle écriture autorisée.");
      }
    };
    const externalChange=(event:StorageEvent)=>{
      try {if(event.storageArea!==window.localStorage)return;}catch{return;}
      if(event.key===WAR_OPERATIONS_STORAGE_V115||event.key===null)verifyOnReturn();
    };
    window.addEventListener("storage",externalChange);
    window.addEventListener("focus",verifyOnReturn);
    document.addEventListener("visibilitychange",verifyOnReturn);
    return ()=>{
      cancelled=true;
      window.removeEventListener("storage",externalChange);
      window.removeEventListener("focus",verifyOnReturn);
      document.removeEventListener("visibilitychange",verifyOnReturn);
    };
  },[persist,hydrated,active]);

  // All cooperating V115 writers, including timers and reset, use one origin-wide
  // lock. Never fall back to an unsafe read-then-write when Web Locks is absent.
  async function writeV115(operation:()=>boolean|void|Promise<boolean|void>,allowInactive=false):Promise<boolean> {
    while(writingV115Ref.current){
      if(!allowInactive){setMessage("Une écriture V115 est en cours ; réessayez.");return false;}
      // Established native callbacks retain their captured payload until the same
      // local owner has finished. Their factory still runs only inside the lock.
      await writeSettledV115Ref.current;
    }
    if(!mountedV115Ref.current||(!activeV115Ref.current&&!allowInactive))return false;
    if(persist&&typeof navigator.locks?.request!=="function"){
      setBlocked(true);
      setStorageIssue("Verrouillage sécurisé indisponible : archive V115 conservée en lecture seule.");
      return false;
    }
    let settleCurrentWrite=()=>{};
    writeSettledV115Ref.current=new Promise<void>(resolve=>{settleCurrentWrite=resolve;});
    writingV115Ref.current=true;
    try{
      if(!persist)return (await operation())!==false;
      const options:LockOptions=allowInactive?{mode:"exclusive"}:{mode:"exclusive",ifAvailable:true};
      return await navigator.locks.request(`${WAR_OPERATIONS_STORAGE_V115}.write`, options, async lock=>{
        if(!mountedV115Ref.current||(!activeV115Ref.current&&!allowInactive))return false;
        if(!lock){setMessage("Une autre écriture V115 est en cours ; réessayez.");return false;}
        return (await operation())!==false;
      });
    }catch{
      if(mountedV115Ref.current){setBlocked(true);setStorageIssue("Verrouillage V115 indisponible : archive conservée sans écriture.");}
      return false;
    }finally{writingV115Ref.current=false;settleCurrentWrite();}
  }

  async function persistWorld(next:WarOperationsStateV115):Promise<boolean> {
    if(!persist)return true;
    const baseline=archiveBaselineRef.current;
    if(!baseline){setBlocked(true);return false;}
    const result=await writeWarOperationsArchive(window.localStorage,rules,archiveFence,baseline,next);
    if(!mountedV115Ref.current)return false;
    if(result.status==="committed"){
      archiveBaselineRef.current=result.baseline;knownArchiveBytesRef.current=result.baseline.raw;
      return true;
    }
    setBlocked(true);
    if(result.status==="recovery"){
      archiveBaselineRef.current=result.baseline;
      try{
        const raw=window.localStorage.getItem(WAR_OPERATIONS_STORAGE_V115);
        if(raw===result.baseline.fence?.before||raw===result.baseline.fence?.after)knownArchiveBytesRef.current=raw;
      }catch{ /* The durable intent remains available after reload. */ }
      setArchiveRepair(true);
      setStorageIssue("Écriture V115 non confirmée : intention durable conservée. Reprenez cette écriture avant tout nouvel ordre.");
    }else{
      setArchiveRepair(false);
      setStorageIssue(result.status==="conflict"?"Front V115 modifié dans une autre session : aucune réussite annoncée. Rechargez pour relire l’archive.":
        "Archive ou registre V115 indisponible ou incompatible : aucune réussite annoncée. Octets conservés ; rechargez pour réessayer.");
    }
    return false;
  }

  function repairArchive() {
    if(!active||!hydrated||!archiveRepair)return;
    writeV115(async()=>{
      const baseline=archiveBaselineRef.current;if(!baseline)return;
      const result=await repairWarOperationsArchive(window.localStorage,rules,archiveFence,baseline);
      if(!mountedV115Ref.current)return;
      if(result.status!=="committed"){
        if(result.status==="recovery")archiveBaselineRef.current=result.baseline;
        else setArchiveRepair(false);
        setStorageIssue(result.status==="conflict"?"Une autre session a modifié l’archive : reprise refusée, octets conservés. Rechargez.":
          "Reprise non confirmée : intention conservée. Réessayez ou rechargez lorsque le stockage est disponible.");
        return;
      }
      const restored=readWarOperationsV115(result.baseline.raw!,rules);
      if(!restored)return;
      archiveBaselineRef.current=result.baseline;knownArchiveBytesRef.current=result.baseline.raw;
      worldRef.current=restored;setWorld(restored);setBlocked(false);setArchiveRepair(false);setStorageIssue("");
      setMode(restored.active?.mode??(restored.outer.length?"outer":"assault"));
      setAssaultPaused(restored.active?.mode==="assault");
      setMessage("Écriture V115 reprise et confirmée, sans rejouer l’ordre ni débiter une seconde fois.");
    });
  }

  function adoptLegacyArchive() {
    if(!active||!hydrated||!legacyReview?.available)return;
    const snapshot=legacyReview.snapshot;
    writeV115(async()=>{
      const baseline=archiveBaselineRef.current;if(!baseline)return;
      const result=await adoptWarOperationsLegacyArchive(window.localStorage,rules,archiveFence,baseline,snapshot);
      if(!mountedV115Ref.current)return;
      if(result.status!=="committed"){
        if(result.status==="recovery"){
          archiveBaselineRef.current=result.baseline;
          knownArchiveBytesRef.current=window.localStorage.getItem(WAR_OPERATIONS_STORAGE_V115);
          setLegacyReview(null);setArchiveRepair(true);
          setStorageIssue("Adoption V115 non confirmée : intention isolée conservée. Confirmez sa reprise avant tout ordre.");
        }else{
          setLegacyReview(previous=>previous?{...previous,available:false,reason:"L’archive ou son registre a changé : adoption refusée sans remplacer les versions. Exportez les sources puis rechargez pour les relire."}:null);
        }
        setBlocked(true);return;
      }
      const restored=readWarOperationsV115(result.baseline.raw!,rules);if(!restored)return;
      archiveBaselineRef.current=result.baseline;knownArchiveBytesRef.current=result.baseline.raw;
      worldRef.current=restored;setWorld(restored);setBlocked(false);setArchiveRepair(false);setLegacyReview(null);setStorageIssue("");
      setMode(restored.active?.mode??(restored.outer.length?"outer":"assault"));
      setAssaultPaused(restored.active?.mode==="assault");
      setMessage("Archive adoptée dans le registre isolé, sans rejouer de mandat ni débiter de RAV. L’ancienne version reste conservée séparément.");
    });
  }

  async function exportLegacyArchive() {
    if(!persist||!active)return;
    try{
      const snapshot=await snapshotWarOperationsLegacyArchive(window.localStorage,archiveFence);
      if(snapshot.raw===null&&snapshot.fence===null&&!snapshot.fenceFailure){
        if(mountedV115Ref.current)setMessage("Aucune ancienne archive à exporter.");return;
      }
      const bytes=exportWarOperationsLegacyArchive(snapshot),url=URL.createObjectURL(new Blob([bytes],{type:"application/json"}));
      const link=document.createElement("a");link.href=url;link.download="yautja-v115-ancienne-archive-recovery.json";link.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      if(mountedV115Ref.current)setMessage("Sources de récupération exportées séparément, sans modifier ni fusionner les exercices.");
    }catch{if(mountedV115Ref.current)setMessage("Export indisponible : les octets d’origine restent conservés. Réessayez après rétablissement du stockage.");}
  }

  const heroActiveV116=Boolean(world.active?.hero);
  useEffect(()=>{
    listenAudible.current=active&&!blocked&&commandPanel===null&&world.active?.mode==="stealth"&&!heroActiveV116;
    if(!listenAudible.current)listenAudio.current?.stop();
  },[active,blocked,commandPanel,world.active?.mode,heroActiveV116]);
  useEffect(()=>()=>{
    listenAudio.current?.dispose();
    listenAudio.current=null;
  },[createSceneAudio]);

  /** Native actions are computed from the current state inside the same V115 lock.
   * The caller may announce success only after the durable mirror and state agree. */
  async function commitHeroV116(factory:(state:WarOperationsStateV115)=>WarOperationsUpdateV115,allowInactive=false):Promise<WarHeroCommandReplyV116> {
    let reply:WarHeroCommandReplyV116={accepted:false,message:"Ordre du raid non confirmé ; le dernier point durable reste conservé."};
    if(blocked||!hydrated||(!activeV115Ref.current&&!allowInactive))return reply;
    if(!allowInactive&&writingV115Ref.current){setMessage("Une écriture V115 est en cours ; réessayez.");return reply;}
    // An established callback must not inspect our own unconfirmed mirror while
    // another local writer is between its mirror and fence confirmation.
    if(!allowInactive&&!verifyOwnV115ArchiveV148())return reply;
    const committed=await writeV115(async()=>{
      if(!verifyOwnV115ArchiveV148())return false;
      const update=factory(worldRef.current);
      reply={accepted:false,message:update.message};
      if(!update.accepted){setMessage(update.message);return false;}
      if(!await persistWorld(update.state))return false;
      worldRef.current=update.state;
      if(mountedV115Ref.current){setWorld(update.state);setMessage(update.message);}
      reply={accepted:true,message:update.message};return true;
    },allowInactive);
    return committed?reply:{accepted:false,message:reply.message};
  }
  function heroCommandV116(command:WarHeroActionCommandV116):Promise<WarHeroCommandReplyV116> {
    const establishedCallback=command.type==="checkpoint"||command.type==="finish"||command.type==="death";
    return commitHeroV116(state=>{
      const currentCommand=command.type==="checkpoint"&&!activeV115Ref.current?{...command,suspended:true}:command;
      return commandWarHeroActionV116(state,currentCommand,rules);
    },establishedCallback);
  }
  function retreatCurrentV116(){
    const current=worldRef.current.active;
    if(!current?.hero){commit(leaveWarOperationV115(worldRef.current,rules));return;}
    void commitHeroV116(state=>{
      const mission=state.active,run=mission?.hero;
      return run&&mission?commandWarHeroActionV116(state,{
        type:"withdraw",operationId:mission.id,runId:run.runId,expectedSequence:run.sequence,
      },rules):{state,accepted:false,message:"Le raid actif a changé."};
    });
  }
  function commit(update:WarOperationsUpdateV115) {
    if(!update.accepted){setMessage(update.message);return;}
    if(writingV115Ref.current){setMessage("Une écriture V115 est en cours ; réessayez.");return;}
    if(blocked||!hydrated||!active||!verifyOwnV115ArchiveV148())return;
    const openingStealth=update.state.active?.mode==="stealth"&&worldRef.current.active?.id!==update.state.active.id;
    const openingAssault=update.state.active?.mode==="assault"&&worldRef.current.active?.id!==update.state.active.id;
    if(openingStealth||(update.listenCue&&listenAudible.current)){
      listenAudio.current??=createSceneAudio?.()??null;
      listenAudio.current?.unlock();
    }
    writeV115(async()=>{
      if(!verifyOwnV115ArchiveV148())return;
      if(!await persistWorld(update.state))return;
      if(!mountedV115Ref.current)return;
      worldRef.current=update.state;setWorld(update.state);setMessage(update.message);
      if(openingAssault){setAssaultPaused(true);setAssaultSelection(update.state.active?.teamIds[0]??"");}
      if(update.assaultStep)setAssaultStep(update.assaultStep);
      else if(update.state.active?.id!==assaultStep?.field.id)setAssaultStep(null);
      if(update.listenCue&&activeV115Ref.current&&listenAudible.current&&
        document.visibilityState==="visible"&&!fieldRoot.current?.closest("[hidden], [inert]")){
        listenAudio.current?.playRecorded("footstep",update.listenCue);
      }
    });
  }
  useEffect(()=>{
    if(!active || !hydrated || blocked || !fieldVisible || assaultPaused || modernRtsOpen || commandPanel!==null || realtimeRun!==null || world.active?.mode!=="assault") return;
    const timer=window.setInterval(()=>{
      const state=worldRef.current;
      if(state.active?.mode==="assault") commit(stepAssaultV115(state,rules));
    },WAR_ASSAULT_TICK_MS_V235);
    return ()=>window.clearInterval(timer);
    // The mission ID, not the actor positions, owns this timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[active,hydrated,blocked,fieldVisible,assaultPaused,modernRtsOpen,commandPanel,realtimeRun,world.active?.id,world.active?.mode,rules,persist]);

  useEffect(()=>{
    // An Outer Ops sortie led in person stops the delegated clock until its report (not stored: a reload resumes the timer).
    if(!active || !hydrated || blocked || realtimeRun?.outerId) return;
    function check() {
      const stamp=Date.now();setNow(stamp);
      const state=worldRef.current;
      const anyDue=state.outer.some(order=>stamp>=order.dueAt)||
        (state.pendingRecruits??[]).some(order=>stamp>=order.dueAt)||
        (state.pendingTreatments??[]).some(order=>stamp>=order.dueAt);
      if(anyDue)commit(settleWarDueEventsV151(state,stamp,rules));
    }
    check();const timer=window.setInterval(check,1000);
    return ()=>window.clearInterval(timer);
    // Read clock and save only while this panel is visible; dueAt survives closing it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[active,hydrated,blocked,rules,persist,realtimeRun?.outerId]);

  useEffect(()=>{
    if(!active||!hydrated||blocked||!fieldVisible||modernRtsOpen||commandPanel!==null||realtimeRun!==null||world.active?.mode!=="rts"||!world.active.rts?.realtime) return;
    const timer=window.setInterval(()=>{
      const state=worldRef.current;
      if(state.active?.mode==="rts"&&state.active.rts?.realtime) commit(stepWarRtsRealtimeV115(state,rules));
    },1000);
    return ()=>window.clearInterval(timer);
    // The operation id owns this interval, not every actor's live position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[active,hydrated,blocked,fieldVisible,modernRtsOpen,commandPanel,realtimeRun,world.active?.id,world.active?.rts?.realtime,rules,persist]);

  const scenarioIssue=mode==="rts"&&rtsScenarioId!=="free"?
    warRtsScriptedEligibilityV119(rtsScenarioId,rules,targetId,
      selectedIds.map(id=>world.teams.find(team=>team.id===id)?.unitId??"")):null;
  const scenarioBrief=mode==="rts"&&rtsScenarioId!=="free"?warSourceRtsScenarioV119(rtsScenarioId,rules):null;
  const nativeIssue=mode==="stealth"&&nativeAction?warHeroActionIssueV116(world,rules,targetId,selectedIds,heroHunter):null;
  const assaultScenarioBrief=mode==="assault"?warAssaultScenarioV238(assaultScenario):null;
  const recoveryLayout=warAssaultRecoveryLayoutV238(world,targetId,assaultRecoveryLayout)||warAssaultRecoveryLayoutV238(world,targetId);
  const recoveryCandidates=(world.strandedFormationsV238??[]).filter(record=>record.territoryId===targetId&&record.layoutId===recoveryLayout);
  const recoveryCargo=world.strandedAssaultSitesV238?.find(site=>site.territoryId===targetId&&site.layoutId===recoveryLayout)?.cargoV241?.lots.filter(lot=>lot.phase==="waiting"||lot.phase==="carried")??[];
  const selectedRecoveryIds=assaultRecoveryTeamIds.filter(id=>recoveryCandidates.some(record=>record.actor.teamId===id));
  const recoveryPc=recoveryCandidates.filter(record=>selectedRecoveryIds.includes(record.actor.teamId!)).reduce((sum,record)=>sum+(rules.units.find(unit=>unit.id===record.actor.unitId)?.commandPoints??0),0);
  const assaultIssue=mode==="assault"&&assaultScenario!=="legacy"?warAssaultScenarioIssueV238(world,targetId,selectedIds,assaultScenario,rules,recoveryLayout??undefined,selectedRecoveryIds):null;
  const requestIssue=hydrated?
    warMissionEligibleV115(world,rules,targetId,selectedIds)??scenarioIssue??nativeIssue??assaultIssue:"Chargement de l'archive";
  const target=rules.territories.find(site=>site.id===targetId);
  const recruitUnit=rules.units.find(unit=>unit.id===recruitUnitId);
  const woundedMembers=world.teams.flatMap(team=>team.members.filter(member=>member.status==="wounded")
    .map(member=>({member,team}))).filter(item=>!world.assignments[item.team.id]);
  const freeMedics=world.teams.filter(team=>team.unitId==="W3-U18"&&!world.assignments[team.id]&&
    team.members.some(member=>member.status==="fit"));
  const carePatient=woundedMembers.find(item=>item.member.id===careMemberId);
  const careMedic=freeMedics.find(team=>team.id===careMedicTeamId);
  const careFee=rules.units.find(unit=>unit.id==="W3-U18")?.upkeepRav??0;
  const missionPc=selectedIds.reduce((pc,id)=>pc+(rules.units.find(unit=>unit.id===world.teams.find(team=>team.id===id)?.unitId)?.commandPoints??0),0);
  const routePreview=missionPc>0&&missionPc<=rules.parameters.pc_cap_1?
    planWarRouteV6(world.baseId,targetId,missionPc,[],rules):null;
  const routeOptions=mode==="outer"&&missionPc>0&&missionPc<=rules.parameters.pc_cap_1?
    warOuterRouteChoicesV142(world.baseId,targetId,missionPc,rules):[];
  const selectedOuterRoute=routeOptions.find(item=>item.id===outerRouteChoice)??
    routeOptions.find(item=>item.isPrimary);
  const councilV147=useMemo(()=>buildWarCouncilAuditV147(world,null,rules),[world,rules]);
  const current=world.active;
  const selectedOuterDossierId=world.outer.some(order=>order.id===outerDossierId)?outerDossierId:world.outer[0]?.id??"";
  const urgentOuterCount=world.outer.filter(order=>warOuterIncidentV143(order,now,rules)!==null).length;
  const heroOwnsInputV116=Boolean(current?.hero&&!current.hero.suspended&&active&&!blocked&&commandPanel===null);
  useEffect(()=>{
    onHeroInputOwnerChange?.(heroOwnsInputV116);
    return()=>onHeroInputOwnerChange?.(false);
  },[onHeroInputOwnerChange,heroOwnsInputV116]);
  const heroExitReadyV116=(!current?.hero||current.hero.suspended)&&!heroTerminalPendingV116;
  useEffect(()=>{
    onHeroExitReadyChange?.(heroExitReadyV116);
    return()=>onHeroExitReadyChange?.(true);
  },[onHeroExitReadyChange,heroExitReadyV116]);
  const tacticalPauseNotice=current&&commandPanel!==null?<p className={styles.tacticalPauseNotice}>Terrain suspendu pendant la consultation. Les détachements distants, les renforts et les soins conservent leur délai.</p>:null;
  const realtimeChoice=offerRealtime&&current&&!current.hero?clanWarRealtimeChoiceForModeV1("v115-"+current.mode):null;
  function openRealtime(){
    if(!current||!realtimeChoice||blocked||!active)return;
    const site=rules.territories.find(item=>item.id===current.targetId);
    setRealtimeRun({missionId:current.id,request:{choice:realtimeChoice,seed:clanWarRealtimeSeedV1(current.id),
      regionName:site?.name??current.targetId,enemyClanName:"adverse",biome:"temperate",save:fieldSave}});
  }
  function finishRealtime(result:ClanWarRealtimeResultV1){
    const run=realtimeRun;setRealtimeRun(null);
    if(run?.outerId){commit(settleWarOuterRealtimeV115(worldRef.current,rules,run.outerId,result,run.ledAt??Date.now()));return;}
    if(!run||worldRef.current.active?.id!==run.missionId){setMessage("Le mandat a changé pendant l’action : résultat temps réel ignoré.");return;}
    commit(settleWarOperationRealtimeV115(worldRef.current,rules,result,run.request.choice.via));
  }
  const assault=current?.mode==="assault"?current.assault:undefined;
  const assaultBrief=current?warAssaultBriefV235(current,rules):null;
  const assaultSelectedTeamId=current?.teamIds.includes(assaultSelection)?assaultSelection:current?.teamIds[0]??"";
  const completedAssault=!current&&assaultStep?.field.mode==="assault"?assaultStep.field:null;
  const completedAssaultReport=completedAssault?world.reports.find(report=>report.id===completedAssault.id):null;
  const stealth=current?.mode==="stealth"&&!current.hero?current.stealth:undefined;
  const rts=current?.mode==="rts"?current.rts:undefined;
  const rtsActor = selectedRtsActor(rts, rtsSelectedId);
  const rtsTeamId = rtsActor?.teamId ?? "";
  const shortcutText = (action: FieldAction) => fieldShortcutKeys(action, fieldShortcuts).map(fieldShortcutLabel).join(" / ");
  const movementKeys = tacticalDirections.map(({ action, label }) => label + " " + shortcutText(action)).join(", ");
  const missionTerrain=current?warMissionTerrainV116(current.targetId,rules):null;
  const guardVisible=Boolean(stealth&&missionTerrain&&warStealthGuardVisibleV138(stealth,missionTerrain));
  const secondGuardVisible=Boolean(stealth?.supportGuard&&missionTerrain&&
    warStealthGuardVisibleV138({...stealth,guardX:stealth.supportGuard.x,
      guardY:stealth.supportGuard.y},missionTerrain));
  const soundBearing=stealth?warStealthSoundBearingV138(stealth,current?.tick??0):null;
  const available=world.teams.filter(team=>!world.assignments[team.id] && team.members.some(member=>member.status==="fit"));
  const teamsById=(teamId:string)=>rules.units.find(unit=>unit.id===world.teams.find(team=>team.id===teamId)?.unitId)?.name ?? teamId;
  const equipped = gauntletByIdV132(gauntletId) ?? gauntletByIdV132("jungle-hunter");
  const signal = GAUNTLET_PALETTES_V132[equipped?.theme ?? "classic"];
  const gauntletReadout =
    mode==="outer" ? `${world.outer.length} mandat(s) distant(s) · ${world.reports.length} rapports disponibles` :
    mode==="stealth" ? `${world.intelIds.length} site(s) reconnus · ${selectedIds.length} équipes choisies` :
    mode==="rts" ? `${missionPc} PC mobilisés · ${selectedIds.length} équipes sélectionnées` :
    `${available.length} équipes libres · ${world.rav} RAV de simulation`;
  const gauntletVars = {"--gauntlet-accent":signal.accent,"--gauntlet-display":signal.display} as CSSProperties;

  function holdRtsTeam(teamId: string) {
    const state = worldRef.current;
    const field = state.active?.rts;
    const actor = field?.actors.find(unit => unit.teamId === teamId && unit.side === "ally" && unit.hp > 0);
    if (!actor) return;
    commit(field?.realtime
      ? issueWarRtsRealtimeOrderV115(state, teamId, actor.x, actor.y, "hold", rules)
      : holdWarRtsAlternatingV119(state, teamId, rules));
  }

  function orderRtsCell(teamId: string, x: number, y: number) {
    const state = worldRef.current;
    const field = state.active?.rts;
    if (!field) return;
    const enemy = field.actors.some(unit => unit.side === "rival" && unit.hp > 0 && unit.x === x && unit.y === y);
    commit(field.realtime
      ? issueWarRtsRealtimeOrderV115(state, teamId, x, y, enemy ? "attack" : "advance", rules)
      : commandRtsV115(state, teamId, x, y, rules));
  }

  async function start(atTime:number):Promise<boolean> {
    if(mode==="stealth"&&nativeAction){
      const imported=heroHunter,ids=[...selectedIds],siteId=targetId;
      const reply=await commitHeroV116(state=>beginWarHeroActionV116(state,rules,siteId,ids,imported,atTime));
      return reply.accepted;
    }
    const result=beginWarOperationV115(worldRef.current,mode,targetId,selectedIds,rules,atTime,focus,
      mode==="rts"&&rtsScenarioId!=="free"?rtsScenarioId:null,
      mode==="outer"?selectedOuterRoute?.passageIds:undefined,
      mode==="assault"&&assaultScenario!=="legacy"?assaultScenario:null,recoveryLayout??undefined,assaultScenario==="CW120-A-OR-019"?selectedRecoveryIds:undefined);
    if(result.accepted && mode==="rts") {
      setRtsSelectedId(result.state.active?.teamIds[0]??"");
      const enabled=toggleWarRtsRealtimeV115(result.state,true);
      commit(enabled.accepted?{...enabled,message:"Déploiement RTS confirmé. Le temps réel est actif : donnez vos ordres."}:result);
    } else commit(result);
    return result.accepted;
  }
  function reset() {
    if(writingV115Ref.current){setMessage("Une écriture V115 est en cours ; réessayez.");return;}
    if(!hydrated||blocked||!active||!verifyOwnV115ArchiveV148())return;
    if(!window.confirm("Remplacer uniquement les mandats d'exercice V115 ? Les archives V3, V6 et la campagne ne seront pas modifiées."))return;
    // Recheck after confirmation, then again inside the shared lock.
    if(!verifyOwnV115ArchiveV148())return;
    writeV115(async()=>{
    if(!verifyOwnV115ArchiveV148())return;
    const next=createWarOperationsV115(rules);
    if(!await persistWorld(next)||!mountedV115Ref.current)return;
    worldRef.current=next;setWorld(next);setBlocked(false);setStorageIssue("");setHydrated(true);
    setMode(initialScenarioId?"rts":"assault");
    setSelectedIds([]);setRtsSelectedId("");
    setTargetId((initialScenarioId?rules.territories.find(site=>site.id===sourcePilotSiteId)?.id:undefined)??rules.territories[1]?.id??"");
    setMessage("Exercice V115 réinitialisé explicitement.");
    });
  }

  if(!hydrated) return <section className={styles.root} role="status">Lecture des mandats V115 et de leur archive…</section>;
  if(legacyReview)return <section className={styles.root} data-testid="clan-operations-v115" data-war-campaign-write="none"
    data-war-archive-state={legacyReview.available?"legacy-available":"legacy-blocked"} aria-label="Opérations de clan, exercice V115">
    <h3>Ancienne archive V115 à examiner</h3>
    <p role="alert" className={styles.warning}>{legacyReview.reason}</p>
    {legacyReview.available&&<p>Version présentée : exercice {world.serial} · {world.rav} RAV · {world.reports.length} rapport(s)
      {world.active?` · mandat ${world.active.id} en cours`:" · aucun mandat actif"}.</p>}
    <p>Le registre isolé est utilisé par les clients actuels. Adopter conserve la version montrée ; les changements futurs d’une ancienne session restent dans son ancienne archive et ne sont pas fusionnés automatiquement.</p>
    {legacyReview.available&&<button type="button" disabled={!active} onClick={adoptLegacyArchive}>Adopter cette archive dans le registre isolé</button>}
    <button type="button" disabled={!active} onClick={()=>{void exportLegacyArchive();}}>Exporter les sources de récupération V115</button>
    <p role="status" aria-live="polite">{message}</p>
  </section>;
  if(modernRtsOpen)return <ClanWarRts25dV234 rules={rules} active={active&&!blocked} createSceneAudio={createSceneAudio}
    onClose={()=>setModernRtsOpen(false)} initialMissionId={initialScenarioId??"W3-RTS01"}/>;
  return <section ref={fieldRoot} className={styles.root} data-testid="clan-operations-v115" data-war-campaign-write="none" data-war-operation-active={Boolean(current)} tabIndex={0}
    onKeyDown={event=>{
      if(worldRef.current.active?.hero)return;
      const actor=worldRef.current.active?.stealth;
      const command=fieldKeyboardAction({key:event.key,repeat:event.repeat,
        ctrlKey:event.ctrlKey,metaKey:event.metaKey,altKey:event.altKey,
        isComposing:event.nativeEvent.isComposing,
        editing:fieldKeyboardTargetBlocked(event.target),
        mode:worldRef.current.active?.mode==="stealth"?"stealth":"other",
        blocked:blocked||!active||!actor||
          (actor.reinforcementMode===undefined&&!actor.supportGuard)},fieldShortcuts);
      if(!command)return;
      event.preventDefault();event.stopPropagation();
      commit(commandStealthV115(worldRef.current,command,rules));
    }} aria-label="Opérations de clan, exercice V115">
    <header className={styles.intro}>
      <div><span className={styles.overline}>POSTE DE COMMANDEMENT · OPÉRATIONS</span>
        <h3>{current ? rules.territories.find(site=>site.id===current.targetId)?.name??current.targetId : "Conseil des mandats"}</h3>
        <p>{current ? modeLabels[current.mode] : "Préparez votre détachement. Le conseil attend vos ordres."}</p>
      </div>
      <span className={styles.signalState} data-blocked={blocked}>{blocked?"ARCHIVE VERROUILLÉE":persist?"REGISTRE LOCAL":"EXERCICE EN MÉMOIRE"}</span>
    </header>
    <nav className={styles.commandBar} aria-label="Postes de commandement des opérations">
      <button type="button" className={styles.primaryCommand} disabled={blocked||!active} onClick={()=>{setBriefingStep("mode");setCommandPanel("briefing");}} data-war-command="briefing"><span aria-hidden="true">＋</span> Nouveau mandat</button>
      <button type="button" onClick={()=>setCommandPanel("recruitment")} data-war-command="recruitment">Renforts <span>{world.pendingRecruits?.length??0}</span></button>
      <button type="button" onClick={()=>setCommandPanel("medical")} data-war-command="medical">Triage <span>{world.teams.reduce((total,team)=>total+team.members.filter(member=>member.status==="wounded").length,0)}</span></button>
      <button type="button" onClick={()=>setCommandPanel("outer")} data-war-command="outer" data-attention={urgentOuterCount>0}>Transmissions <span>{world.outer.length}{urgentOuterCount>0?" · !":""}</span></button>
      <button type="button" onClick={()=>setCommandPanel("reports")} data-war-command="reports">Comptes rendus <span>{world.reports.length}</span></button>
      <button type="button" onClick={()=>setCommandPanel("archive")} data-war-command="archive">Archives et règles</button>
    </nav>
    <ClanWarFieldShortcuts shortcuts={fieldShortcuts} active={active&&commandPanel===null}/>
    {holographic && <aside className={styles.gauntletRibbon} style={gauntletVars}
      aria-label="Projection tactique du gauntlet équipé" data-testid="clan-operations-gauntlet-v133" data-gauntlet-model={equipped?.id ?? "jungle-hunter"} data-current-mode={mode}>
      <span className={styles.overline}>SIGNAL DU GAUNTLET · {equipped?.name ?? "Jungle Hunter"}</span>
      <p>{gauntletReadout}</p>
      <span className={styles.gauntletRibbonStatus}>{current ? `Mission ${current.id} en cours` : "Aucune mission déployée"}</span>
    </aside>}
    {storageIssue && <p role="alert" className={styles.warning}>{storageIssue}</p>}
    {archiveRepair && <button type="button" disabled={!active} onClick={repairArchive}>Reprendre l’écriture V115 interrompue</button>}
    {!assault&&<div className={styles.metrics}>
      <div>RAV de l&apos;exercice<strong>{world.rav}</strong></div>
      <div>Vacations simulées<strong>{world.clock}</strong></div>
      <div>Équipes libres<strong>{available.length}/{world.teams.length}</strong></div>
      <div>Rapports enregistrés<strong>{world.reports.length}</strong></div>
      <div>Dossiers de mission<strong>{councilAudit.total}</strong></div>
    </div>}
    <p className={styles.message} role="status" aria-live="polite">{message}</p>
    {completedAssaultReport&&completedAssault?.assault&&<section className={styles.standby} aria-label="Résultat de l’assaut" data-testid="clan-assault-result-v235">
      <div className={styles.standbyHeading}><div><span className={styles.overline}>ASSAUT TERMINÉ · {completedAssault.targetId}</span>
        <h4>{completedAssaultReport.outcome==="victory"?completedAssault.assault.mapV238?"Contrat accompli, retour constaté":"Bastion adverse neutralisé":completedAssaultReport.outcome==="retreat"?"Repli achevé":completedAssault.assault.ownBase<=0?"Votre bastion est tombé":"Mandat arrivé à son terme"}</h4></div>
        <strong>{completedAssault.tick} échanges</strong></div>
      <p>{completedAssaultReport.summary}</p>
      <p>Bastion du clan : <strong>{completedAssault.assault.ownBase}/80</strong> · Front adverse : <strong>{completedAssault.assault.rivalBase}/80</strong> · Formations extraites : <strong>{completedAssault.assault.extractedIds?.length??0}</strong> · Blessures consignées : <strong>{completedAssaultReport.woundedIds.length}</strong>.</p>
      {completedAssault.assault.supportV237&&<p>Patients ramenés : <strong>{completedAssault.assault.supportV237.patients.filter(patient=>patient.phase==="evacuated").length}</strong> · Blessés encore sur le terrain : <strong>{world.strandedPatientsV237?.length??0}</strong>. Leur identité et leur lieu sont conservés au triage.</p>}
      <button type="button" onClick={()=>setCommandPanel("reports")}>Consulter le compte rendu</button>
    </section>}
    {!current&&!!world.strandedFormationsV238?.length&&<section className={styles.standby} aria-label="Formations localisées sans retour" data-testid="clan-assault-stranded-formations-v238">
      <h4>Formations restées sur le terrain</h4><p>Leur retour n’a pas été constaté. Leurs personnes, PV, matériel et patients restent conservés ; elles ne peuvent pas être recrutées ou déployées à nouveau.</p>
      {world.strandedFormationsV238.map(record=>{const point=warAssaultActorPointV238(record.actor,record.layoutId);return <div className={styles.treatmentOrder} key={record.id}>
        <span><strong>{teamsById(record.actor.teamId!)}</strong> · {record.actor.hp} PV · {record.territoryId} · {warAssaultLayoutV238(record.layoutId)?.name}<br/>
          {record.actor.assaultPositionV238?.edgeId} · position {point.x.toFixed(1)}, hauteur {point.height.toFixed(1)}{record.carriedPatientId?` · patient ${record.carriedPatientId}`:""}</span>
        <button type="button" disabled={blocked||!active} onClick={()=>{setMode("assault");setTargetId(record.territoryId);setAssaultScenario("CW120-A-OR-019");setAssaultRecoveryLayout(record.layoutId);setAssaultRecoveryTeamIds([record.actor.teamId!]);setSelectedIds([]);setBriefingStep("teams");setCommandPanel("briefing");}}>Préparer le rendez-vous</button>
      </div>;})}
    </section>}
    {!current && <section className={styles.standby} aria-label="Choisir la prochaine opération">
      <div className={styles.standbyHeading}><div><span className={styles.overline}>SALLE DES MANDATS</span><h4>Votre prochain engagement</h4></div><span>{available.length} équipes disponibles</span></div>
      <div className={styles.modeDeck}>{(Object.keys(modeLabels) as WarMissionModeV115[]).map((key,index)=><button type="button" key={key} disabled={blocked||!active} onClick={()=>{if(key==="rts"){setModernRtsOpen(true);return;}setMode(key);setBriefingStep("target");setCommandPanel("briefing");}} data-war-mode-card={key}>
        <span className={styles.modeIndex} aria-hidden="true">0{index+1}</span>
        <svg viewBox="0 0 80 58" aria-hidden="true"><path d={key==="assault"?"M8 45h64M14 45V24h16v21m20 0V16h16v29M30 31h20M40 10v37M35 15l5-5 5 5":key==="outer"?"M8 40h17l14-23h15l17 24M9 40l6-7 6 7M65 33l6 8-8 4M39 17l4-7 5 7M20 49h36":key==="stealth"?"M8 32q32-36 64 0-32 36-64 0Zm24 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M10 50 70 8": "M10 12h20v15H10zm40 0h20v15H50zM30 40h20v14H30zM20 27v9h20m20-9v9H40v4"}/></svg>
        <strong>{modeLabels[key]}</strong><small>{modeBriefings[key]}</small><span className={styles.modeLink}>Préparer le mandat <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></span>
      </button>)}</div>
      <p className={styles.standbyFootnote}>Exercices locaux indépendants · la campagne et ses conquêtes restent séparées.</p>
      {rules.units.some(unit=>unit.id==="W3-U14")&&!world.teams.some(team=>team.unitId==="W3-U14")&&<div className={styles.cards}>
        <p>{world.teams.some(team=>team.unitId==="W3-U07")&&<>Les lanciers de seuil peuvent être affectés à l&apos;assaut. </>}Le tireur de plasma rejoint votre détachement depuis les renforts.</p>
        <button type="button" disabled={blocked||!active} onClick={()=>{setRecruitUnitId("W3-U14");setCommandPanel("recruitment");}}>Préparer le tireur de plasma</button>
      </div>}
      {(["W3-U17","W3-U18"] as const).filter(id=>!world.teams.some(team=>team.unitId===id)).map(id=>{
        const source=rules.units.find(unit=>unit.id===id);if(!source)return null;
        return <div key={id} className={styles.cards}>
          <p>{id==="W3-U17"?"L’équipe d’extraction ramène les blessés identifiés depuis leur position réelle. Prévoyez deux porteurs aptes et un passage de retour.":"Le soigneur stabilise une formation encore vivante au contact et à couvert. Son intervention consomme des RAV et peut être interrompue."}</p>
          <button type="button" disabled={blocked||!active} onClick={()=>{setRecruitUnitId(id);setCommandPanel("recruitment");}}>Préparer {source.name} · {source.recruitmentRav} RAV</button>
        </div>;
      })}
    </section>}

    {realtimeRun?.outerId&&<ClanWarRealtimeStageV1 request={realtimeRun.request} onComplete={finishRealtime} onExit={()=>setRealtimeRun(null)}/>}
    {current && <section className={styles.battle} aria-label="Mission jouable active" data-mode={current.mode}>
      <div className={styles.battleHeader}><div><span className={styles.overline}>{current.id} · {current.targetId} · action {current.tick}</span>
        <h4>{modeLabels[current.mode]}</h4></div>
        <div className={styles.realtimeChoice} data-war-realtime-offer={realtimeChoice?.via??"none"}>
          <ClanWarRealtimeButtonV1 choice={realtimeChoice} save={fieldSave} disabled={blocked||!active||realtimeRun!==null} onPick={openRealtime}/>
          <button type="button" disabled={blocked||realtimeRun!==null||assault?.supportV237?.retreatRequestedAtTick!=null} onClick={retreatCurrentV116}>{assault?.supportV237?.retreatRequestedAtTick!=null?"Retour physique en cours":"Ordonner le repli"}</button></div></div>
      <ClanWarRealtimeStageV1 request={realtimeRun&&!realtimeRun.outerId?realtimeRun.request:null} onComplete={finishRealtime} onExit={()=>setRealtimeRun(null)}/>
      {realtimeChoice&&!realtimeRun&&<p className={styles.realtimeNote}>Deux façons de jouer ce mandat : la grille ci-dessous (version d’origine) ou {realtimeChoice.via==="field"?"votre chasseur sur le terrain":"le commandement en temps réel"}. Le rapport est consigné de la même manière.</p>}
      {realtimeRun&&<p role="status" className={styles.realtimeNote} data-war-realtime-active>Mandat en cours en temps réel : la grille est suspendue jusqu’au rapport.</p>}
      {!assault&&<div className={styles.combatReadout} aria-label="État actuel du champ de bataille">
        {stealth&&<><span>Alerte <strong>{stealth.alarm}</strong></span><span>Énergie <strong>{stealth.energy}</strong></span><span>Relais <strong>{stealth.sabotaged?"Neutralisé":"Actif"}</strong></span></>}
        {rts&&<><span>Escouades <strong>{rts.actors.filter(actor=>actor.side==="ally"&&actor.hp>0).length}</strong></span><span>Tenue <strong>{rts.hold}/{rts.realtime?3:2}</strong></span><span>Commandement <strong>{rts.realtime?"Temps réel":"Alterné"}</strong></span></>}
      </div>}

      {current.hero&&<ClanWarHeroActionV116 createYautjaVocalAudio={createYautjaVocalAudio} run={current.hero}
        targetName={rules.territories.find(site=>site.id===current.targetId)?.name??current.targetId}
        enabled={active&&hydrated&&!blocked&&commandPanel===null&&realtimeRun===null&&!modernRtsOpen} onCommand={heroCommandV116}
        onSound={onHeroSound} onMusicContext={onHeroMusicContext}
        onTerminalPendingChange={heroTerminalPendingChangeV116}/>}
      {assault && assaultBrief && <div data-war-field-mode="assault">
        <ClanWarAssaultStageV234 key={current.id} arena={assault} tick={current.tick} missionId={current.id}
          title={rules.territories.find(site=>site.id===current.targetId)?.name??current.targetId}
          rules={rules} active={active&&hydrated&&!blocked&&commandPanel===null&&realtimeRun===null&&!modernRtsOpen}
          paused={assaultPaused} onPause={()=>setAssaultPaused(value=>!value)}
          onAdvance={()=>{if(assaultPaused)commit(stepAssaultV115(worldRef.current,rules));}}
          brief={assaultBrief} selectedTeamId={assaultSelectedTeamId} onSelectTeam={setAssaultSelection} teamIds={current.teamIds}
          onPositionOrder={positionId=>commit(commandWarAssaultOrderV236(worldRef.current,assaultSelectedTeamId,"position",rules,positionId))}
          lastStep={assaultStep} teamName={teamsById}>
          <ClanWarAssaultCommandDockV235 world={world} rules={rules} active={active&&hydrated&&!blocked&&commandPanel===null&&realtimeRun===null&&!modernRtsOpen}
            selectedTeamId={assaultSelectedTeamId} onSelectTeam={setAssaultSelection}
            onCommand={command=>commit(command(worldRef.current))}/>
        </ClanWarAssaultStageV234>
        <details className={styles.fieldDoctrine} data-war-assault-orders><summary>Ordres tactiques · camouflage, soutien et repli</summary>
        <ClanWarFieldSprite id={assault.ownBase<40?"barrier-damaged":"barrier-intact"}
          label="Illustration originale du bastion : aucun nouvel obstacle de collision" size={72}/>
        <p>Vagues régionales : <strong>{assault.wavesIssued??0} / {warAssaultWaveProfileV140(world.active?.targetId??world.baseId,rules).maximumWaves}</strong> · profils d&apos;unités de la Bible V6 : {(assault.rivalRosterIds??[]).join(", ")||"archive V115 à initialiser"}.</p>
        
        <section aria-label="Camouflage des détachements">
          <p className={styles.explain}>Le camouflage suspend les tirs et consomme une charge par tour. Le contact proche et les traqueurs d’odeurs peuvent repérer l’équipe. Un impact coupe le camouflage. Recharge près du bastion à l’arrêt du camouflage.</p>
          <div className={styles.cards}>
            {assault.actors.filter(actor => actor.side === "ally" && actor.hp > 0 && actor.teamId).map(actor => {
              const teamId = actor.teamId!;
              const cloak = actor.assaultCloak;
              const engaged = cloak?.active ?? false;
              const energy = cloak?.energy ?? WAR_ASSAULT_CLOAK_CAPACITY_V115;
              const seen = engaged && assault.actors.some(enemy =>
                enemy.side === "rival" && enemy.hp > 0 && (assault.mapV238?warAssaultTargetableV238(assault,enemy,actor,rules):warAssaultCanSeeActorV141(enemy, actor)) &&
                (!!assault.mapV238||!assault.actors.some(other => other.side === "ally" && other.hp > 0 && other.id !== actor.id &&
                  Math.abs(other.x - enemy.x) < Math.abs(actor.x - enemy.x))));
              const pendingFire = (assault.focusOrders?.[teamId]?.expiresAtTick ?? 0) > current.tick;
              return <div key={actor.id} data-war-assault-cloak={teamId}>
                <button type="button" aria-pressed={engaged}
                  disabled={!active || blocked || (!engaged && (energy === 0 || pendingFire))}
                  onClick={() => commit(toggleWarAssaultCloakV115(worldRef.current, teamId, rules))}>
                  Camouflage optique · {teamsById(teamId)}
                </button>
                <p>{energy}/{WAR_ASSAULT_CLOAK_CAPACITY_V115} charges · {seen ? "Repéré" : engaged ? "Dissimulé" : energy === 0 ? "Réserve vide" : "Désactivé"}</p>
              </div>;
            })}
          </div>
        </section>
        <div className={styles.cards}>
         {assault.actors.filter(u=>u.side==="ally"&&u.hp>0&&u.teamId).map(ally=>{
          const unit=rules.units.find(u=>u.id===ally.unitId);
          const range=Math.max(5,Math.min(22,(unit?.range??1)*2+3));
          const sight = assaultSightReadout(assault, ally, range, current.tick,rules);
          return <div key={"focus-"+ally.id}>
            <ClanWarAssaultSignal state={sight.state} target={sight.target} team={teamsById(ally.teamId!)} />
            {sight.eligible.map(enemy=><button type="button"
           key={enemy.id} disabled={blocked||ally.assaultCloak?.active||assault.ap<12||
             (assault.focusUsedIds??[]).includes(ally.teamId!)}
           onClick={()=>commit(issueWarAssaultFocusV142(worldRef.current,ally.teamId!,enemy.id,rules))}>
           Priorité de tir · {ally.unitId} → {enemy.unitId} (12 AP, une salve)
          </button>)}</div>;
         })}
        </div>
        
        <div className={styles.cards}>{current.teamIds.filter(id=>assault.launched.includes(id)).map(id=>{
          const actor=assault.actors.find(a=>a.teamId===id&&a.side==="ally"&&a.hp>0);
          const already=(assault.braceUsedIds??[]).includes(id);
          const activeUntil=assault.bracedUntil?.[id]??0;
          return <button type="button" key={"brace143-"+id}
           disabled={blocked||already||!actor||actor.x>40||assault.ap<14}
           onClick={()=>commit(commandWarAssaultBraceV143(worldRef.current,id,rules))}>
           {teamsById(id)} · défendre le front (14 AP){activeUntil>current.tick?" · retranché":already?" · utilisé":""}
          </button>;
        })}</div>
        
        <div className={styles.cards}>{assault.actors.filter(a=>a.side==="ally"&&a.hp>0&&a.teamId)
          .flatMap((a,index,array)=>array.slice(index+1).map(b=><button type="button"
           key={"regroup144-"+a.id+"-"+b.id}
           disabled={blocked||assault.ap<16||Math.abs(a.x-b.x)>10||
              a.x<=8||b.x<=8||a.x>55||b.x>55||
              (assault.regroupUsedIds??[]).includes(a.teamId!)||
              (assault.regroupUsedIds??[]).includes(b.teamId!)}
           onClick={()=>commit(commandWarAssaultRegroupV144(worldRef.current,
              a.teamId!,b.teamId!,rules))}>
           Replier ensemble {a.unitId} + {b.unitId} (16 AP, 1 vrai tour)
          </button>))}</div>
        
        <div className={styles.cards}>{assault.actors.filter(u=>u.side==="ally"&&u.hp>0&&u.teamId)
         .flatMap((target)=>assault.actors.filter(guard=>guard.side==="ally"&&guard.hp>0&&
            guard.teamId&&guard.id!==target.id&&guard.x<=target.x&&target.x-guard.x<=6)
           .map(guard=><button type="button" key={"interpose145-"+guard.id+"-"+target.id}
             disabled={blocked||assault.ap<10||
               (assault.interposeUsedIds??[]).includes(guard.teamId!)||
               Boolean(assault.interposeOrders?.[target.teamId!])}
             onClick={()=>commit(commandWarAssaultInterposeV145(worldRef.current,
               guard.teamId!,target.teamId!,rules))}>
             Protéger {target.unitId} par {guard.unitId} (10 AP, deux échanges)
           </button>))}</div>
        
        <div className={styles.cards}>{assault.actors.filter(a=>a.side==="ally"&&a.hp>0&&a.teamId).flatMap(support=>
          assault.actors.filter(lead=>lead.side==="ally"&&lead.hp>0&&lead.teamId&&
            lead.id!==support.id&&lead.x<=35&&
            Math.abs(lead.x-support.x)>1&&Math.abs(lead.x-support.x)<=14)
           .map(leader=><button type="button" key={"regroup144-"+support.id+"-"+leader.id}
             disabled={blocked||assault.ap<10||(assault.regroupUsedIds??[]).includes(support.teamId!)}
             onClick={()=>commit(regroupWarAssaultV144(worldRef.current,support.teamId!,leader.teamId!,rules))}>
             Regrouper {support.unitId} sur {leader.unitId} (10 AP)
           </button>)
        )}</div>
        
        <div className={styles.cards}>{current.teamIds.filter(id=>assault.launched.includes(id)).map(id=>{
          const defender=assault.actors.find(a=>a.teamId===id&&a.side==="ally"&&a.hp>0&&a.x<=18);
          const used=(assault.baseScreenUsedIds??[]).includes(id);
          return <button type="button" key={"screen144-"+id}
            disabled={blocked||!defender||used||Boolean(assault.baseScreen)||assault.ap<16}
            onClick={()=>commit(commandWarAssaultBaseScreenV144(worldRef.current,id,rules))}>
            {teamsById(id)} · écran du bastion (16 AP){used?" · utilisé":""}
          </button>;
        })}</div>
        
        <p>Points d&apos;assaut <strong>{assault.ap} AP</strong> · Cadence <strong>niveau {assault.apLevel??1}/3</strong> · Réserve maximale <strong>{100+((assault.apLevel??1)-1)*35} AP</strong> · Rempart allié <strong>{assault.ownBase}/80</strong> · Rempart adverse <strong>{assault.rivalBase}/80</strong>. Les équipes avancent et engagent automatiquement ; vous décidez du moment du déploiement.</p>
        {(assault.spawnedWaves!==undefined&&planWarAssaultWavesV140(current.targetId,rules).some(wave=>
          wave.turn>=(assault.reinforcementsSinceTick??current.tick+1)&&wave.turn<=current.tick&&
          !assault.spawnedWaves?.some(issued=>issued.id===wave.id)))&&
          <p role="status">Des renforts attendent une ouverture sur leur ligne d&apos;arrivée.</p>}
        
        <div className={styles.cards}>
          <button type="button" disabled={blocked||(assault.apLevel??1)>=3||assault.ap<((assault.apLevel??1)===1?35:55)}
            onClick={()=>commit(upgradeWarAssaultApV117(worldRef.current))}>
            {(assault.apLevel??1)>=3?"Cadence maximale atteinte":"Accélérer la coordination AP · "+((assault.apLevel??1)===1?35:55)+" AP"}
          </button>
          <p className={styles.explain}>Cette montée de cadence ne recrute personne ; elle augmente uniquement le rythme des ordres sur cette simulation.</p>
        </div>
        <div className={styles.cards}>
          {current.teamIds.filter(id=>assault.launched.includes(id)).map(id=><button type="button" key={"special-"+id}
            disabled={blocked||assault.ap<20||(assault.usedSpecials??[]).includes(id)||!assault.actors.some(actor=>actor.teamId===id&&actor.hp>0&&!actor.assaultCloak?.active)}
            onClick={()=>commit(issueWarAssaultSpecialV117(worldRef.current,id,rules))}>
            {teamsById(id)} · feu concentré (20 AP){(assault.usedSpecials??[]).includes(id)?" · utilisé":""}
          </button>)}
        </div>
        <div className={styles.cards}>{current.teamIds.filter(id=>assault.launched.includes(id)).map(id=>{
          const inPosition=assault.actors.some(actor=>actor.teamId===id&&actor.hp>0&&actor.x<=18);
          const already=(assault.fortifiedIds??[]).includes(id);
          return <button key={"fortify-"+id} type="button"
           disabled={blocked||already||!inPosition||assault.ap<18||assault.ownBase>=80}
           onClick={()=>commit(reinforceWarAssaultLineV135(worldRef.current,id,rules))}>
           {teamsById(id)} · protéger le bastion (18 AP){already?" · utilisé":""}
          </button>;
        })}</div>
        <p className={styles.explain}>Une équipe présente près du bastion peut sécuriser sa ligne une fois par assaut en convertissant 18 AP en protection. Aucune troupe ou ressource de campagne n&apos;est créée.</p>
        <div className={styles.cards}>{current.teamIds.filter(id=>assault.launched.includes(id)).map(id=>{
          const teamOnLine=assault.actors.some(actor=>actor.teamId===id&&actor.hp>0&&actor.x<=25);
          const already=(assault.holdIssuedIds??[]).includes(id);
          const until=assault.heldUntil?.[id]??0;
          return <button key={"hold-"+id} type="button"
            disabled={blocked||already||!teamOnLine||assault.ap<15}
            onClick={()=>commit(orderWarAssaultHoldV136(worldRef.current,id,rules))}>
            {teamsById(id)} · tenir la ligne (15 AP){until>current.tick?" · position tenue":already?" · consommé":""}
          </button>;
        })}</div>
        
        <div className={styles.cards}>{current.teamIds.filter(id=>assault.launched.includes(id)).map(id=>{
          const defender=assault.actors.find(actor=>actor.teamId===id&&actor.side==="ally"&&actor.hp>0);
          const withdrawn=(assault.extractedIds??[]).includes(id);
          return <button type="button" key={"withdraw-"+id}
           disabled={blocked||withdrawn||!defender||defender.x>18||assault.ap<10}
           onClick={()=>commit(withdrawWarAssaultSquadV137(worldRef.current,id,rules))}>
           {teamsById(id)} · évacuer vivant (10 AP){withdrawn?" · extrait":""}
          </button>;
        })}</div>
        <div className={styles.cards}>{current.teamIds.filter(id=>assault.launched.includes(id)).map(id=>{
          const actor=assault.actors.find(a=>a.teamId===id&&a.side==="ally"&&a.hp>0);
          const used=(assault.surgeIssuedIds??[]).includes(id);
          const locked=(assault.heldUntil?.[id]??0)>current.tick;
          return <button type="button" key={"surge-"+id}
           disabled={blocked||!actor||used||locked||assault.ap<12||actor.x>=93}
           onClick={()=>commit(commandWarAssaultSurgeV138(worldRef.current,id,rules))}>
           {teamsById(id)} · percée sur la ligne (12 AP){used?" · utilisée":""}
          </button>;
        })}</div>
        
        <div className={styles.cards}>{current.teamIds.filter(id=>assault.launched.includes(id)).map(id=>{
          const actor=assault.actors.find(a=>a.teamId===id&&a.side==="ally"&&a.hp>0);
          const attempts=assault.fallbackCounts?.[id]??0;
          const held=(assault.heldUntil?.[id]??0)>current.tick;
          return <button type="button" key={"fallback-"+id}
            disabled={blocked||!actor||actor.x<=5||attempts>=20||held||assault.ap<8}
            onClick={()=>commit(fallbackWarAssaultV139(worldRef.current,id,rules))}>
            {teamsById(id)} · repli contrôlé (8 AP) · {attempts}/20
          </button>;
        })}</div>
        
        <p className={styles.explain}>Un soldat déjà déployé doit revenir près du bastion pour être extrait. Son identité reste réservée et il ne peut pas être redéployé gratuitement pendant cette bataille.</p>
        
        <details className={styles.fieldDoctrine}><summary>Doctrine de combat et données source</summary>
          <p className={styles.explain}>V141 : échanges de tirs simulés simultanément au cours du même tour. Aucun combattant ne peut passer à travers un front ennemi ou se déplacer en dehors de la voie.</p>
          <p className={styles.explain}>V142 : une seule priorité de tir par équipe pendant ce combat. Le bonus ponctuel demande portée réelle et cible sans autre ennemi interposé ; aucun tir à distance infinie.</p>
          <p className={styles.explain}>Posture défensive V143 : une formation existante sur sa moitié de terrain réduit chaque dommage subi de 1 durant deux échanges, sans guérison ni nouvelle armure canonique.</p>
          <p className={styles.explain}>V144 : deux formations réelles proches se replient sans franchir les ennemis ; un seul tour normal de riposte adverse suit l&apos;ordre.</p>
          <p className={styles.explain}>Interposition V145 : un groupe arrière absorbe physiquement une blessure du groupe avancé sur une vraie attaque. Les dégâts totaux sont conservés, sans soins gratuits.</p>
          <p className={styles.explain}>Regroupement V144 : seule une équipe déjà déployée rejoint physiquement une autre formation. Aucun adversaire ni allié ne peut être traversé ; ordre unique et AP réellement dépensés.</p>
          <p className={styles.explain}>Écran V144 : protège jusqu&apos;à 6 PV d&apos;un seul choc réel au bastion, durant trois tours maximum. Aucun soin ni nouvelle arme, une fois par équipe.</p>
          <p className={styles.explain}>Renforts d&apos;opposition source V6 :
          <strong> {assault.spawnedWaves?.length??0} / {planWarAssaultWavesV140(current.targetId,rules).length} vagues budgétées</strong>.
          Chaque arrivée est rattachée aux unités W3-U et aux PC de garnison du territoire ; les générations illimitées sont interdites.</p>
          <p className={styles.explain}>Tenue V136 : une équipe présente près de sa base conserve sa position pendant trois tours, mais continue à riposter à portée. L&apos;ordre ne crée pas de renfort et n&apos;agit pas sur la campagne V85.</p>
          <p className={styles.explain}>V138 : accélération d&apos;une seule formation dans sa propre voie latérale. Elle ne peut ni traverser l&apos;ennemi ni sauter jusqu&apos;au bastion sans progression visible.</p>
          <p className={styles.explain}>V139 : retour progressif sur la même voie, sans traverser les adversaires. Une fois au bastion, l&apos;extraction vivante V137 reste possible pour 10 AP.</p>
          <p className={styles.explain}>Action coordonnée limitée à une fois par détachement survivant, uniquement si une cible adverse se trouve dans sa portée V6. Aucun nouveau projectile ou équipement n&apos;est créé.</p>
        </details>
        </details>
      </div>}

      {stealth && missionTerrain && <div data-war-field-mode="stealth">
        <div className={`${styles.grid} ${styles.keyboardMap}`} style={{gridTemplateColumns:"repeat(9,minmax(0,1fr))"}}
          role="group" tabIndex={active ? 0 : -1} aria-label="Carte et commandes d’infiltration"
          aria-describedby={`${stealthMapId}-keys ${stealthMapId}-status`}
          aria-keyshortcuts={active && !blocked && (stealth.reinforcementMode !== undefined || stealth.supportGuard)
            ? fieldShortcutAttributes(fieldShortcuts,"stealth") : undefined}>
          {Array.from({length:54},(_,index)=>{
            const x=index%9,y=Math.floor(index/9),wall=Boolean(missionTerrain?.walls.includes(x+","+y));
            const mark=stealth.x===x&&stealth.y===y?"X":secondGuardVisible&&stealth.supportGuard?.x===x&&stealth.supportGuard?.y===y?"G₂":
              guardVisible&&stealth.guardX===x&&y===(stealth.guardY??2)?"G":x===7&&y===1?"R":x===1&&y===4?"E":missionTerrain?.controlPanel.x===x&&missionTerrain.controlPanel.y===y?"⚡":missionTerrain?.poweredDoor.x===x&&missionTerrain.poweredDoor.y===y?(stealth.gridPowered===false?"▣":"◇"):wall?"▥":stealth.decoyTurns&&stealth.decoyX===x&&
              (stealth.decoyY??2)===y?"♪":
              missionTerrain?.cover.includes(x+","+y)?"▤":"·";
            return <span className={styles.cell} aria-hidden="true" data-wall={wall} data-actor={mark==="X"?"ally":mark==="G"||mark==="G₂"?"rival":""} key={index} title={"Case "+x+","+y}>{mark==="R"?<ClanWarFieldSprite id={stealth.sabotaged?"relay-disabled":"relay-active"} label={stealth.sabotaged?"Relais neutralisé":"Relais actif"} size={40}/>:mark==="E"?<ClanWarFieldSprite id="beacon-active" label="Extraction" size={40}/>:mark}</span>;
          })}
        </div>
        <p id={stealthMapId + "-keys"}>Depuis la carte, {movementKeys}. Interagir avec {shortcutText("interact")}, attendre avec {shortcutText("wait")}. Chaque pression envoie un ordre. Tab quitte la carte.</p>
        <p id={stealthMapId + "-status"} role="status" aria-atomic="true">
          {`Pisteur en (${stealth.x}, ${stealth.y}). ${describeStealthNeighbors(missionTerrain, stealth)}. `}
          {stealth.sabotaged
            ? `Extraction en (${missionTerrain.extraction.x}, ${missionTerrain.extraction.y}). `
            : `Relais à saboter en (${missionTerrain.relay.x}, ${missionTerrain.relay.y}). `}
          {`Panneau électrique en (${missionTerrain.controlPanel.x}, ${missionTerrain.controlPanel.y}). `}
          {guardVisible && `Patrouille en (${stealth.guardX}, ${stealth.guardY ?? 2}). `}
          {secondGuardVisible && stealth.supportGuard && `Renfort en (${stealth.supportGuard.x}, ${stealth.supportGuard.y}). `}
          {!guardVisible && !secondGuardVisible && "Aucune patrouille visible."}
        </p>
        <p>Rejoindre le relais (7,1), le désactiver, puis rejoindre l&apos;extraction (1,4). Alerte <strong>{stealth.alarm}/3</strong> · énergie de camouflage <strong>{stealth.energy}/5</strong> · relais <strong>{stealth.sabotaged?"neutralisé":"actif"}</strong> · diversion <strong>{stealth.decoyUsed?"épuisée": "disponible"}</strong> · leurre <strong>{stealth.decoyTurns??0} tour(s) à la position émise</strong> · couverts utilisés <strong>{(stealth.usedCoverIds??[]).length}/{missionTerrain?.cover.length??0}</strong> · écoutes <strong>{stealth.acousticUsed??0}/2</strong> · circuit <strong>{stealth.gridPowered===false?"coupé":"alimenté"}</strong> · manœuvres <strong>{stealth.gridSwitches??0}/2</strong>.</p>
        <p className={styles.explain}>Terrain régional : {missionTerrain?.title} · {missionTerrain?.ground} · obstacle : {missionTerrain?.wallLabel}.</p>
        {stealth.reinforcementMode===undefined&&!stealth.supportGuard&&<p role="alert">Cette archive ne précise pas la règle de renfort. Choisissez le comportement pour reprendre l&apos;infiltration ; son état actuel sera conservé.</p>}
        {!stealth.supportGuard?<label>Règle de renfort : <select value={stealth.reinforcementMode??""}
          disabled={blocked||(stealth.reinforcementMode!==undefined&&(stealth.alarm>0||Boolean(stealth.decoyUsed)))}
          onChange={event=>{if(event.target.value==="manual"||event.target.value==="decoy")
            commit(setStealthReinforcementMode(worldRef.current,rules,event.target.value));}}>
          <option value="" disabled>Choisir une règle</option>
          <option value="manual">Renfort manuel après alerte</option>
          <option value="decoy">Renfort automatique après diversion et alerte</option>
        </select></label>:<p>Renfort déjà présent dans cette infiltration.</p>}
        <fieldset disabled={blocked||(stealth.reinforcementMode===undefined&&!stealth.supportGuard)}>
        <button type="button" disabled={blocked||stealth.reinforcementMode==="decoy"||stealth.alarm<1||
           Boolean(stealth.reinforcementIssued)||Boolean(stealth.supportGuard)}
          onClick={()=>commit(commandWarStealthAlertReinforcementV144(worldRef.current,rules))}>
          Sécurité renforcée V144 · activer un second garde pour cette infiltration
        </button>
        {stealth.supportGuard&&<p className={styles.explain}>Deux gardes physiques patrouillent maintenant le secteur ;
          la dissimulation, l&apos;écoute et le sabotage discret tiennent compte des deux gardes. Les patrouilles ne peuvent plus occuper la même case.</p>}
        <div className={styles.stealthControls}>{(["up","left","down","right"] as const).map(dir=>{
          const dx=dir==="right"?1:dir==="left"?-1:0;
          const dy=dir==="down"?1:dir==="up"?-1:0;
          const possible=missionTerrain&&[1,2].every(n=>
            !warTerrainCellBlockedV116(missionTerrain,stealth.x+dx*n,stealth.y+dy*n));
          return <button type="button" key={"dash-"+dir}
            disabled={blocked||!possible||stealth.dashUsed||stealth.cloaked||stealth.energy<2}
            onClick={()=>commit(commandWarStealthDashV143(worldRef.current,dir,rules))}>
            Sprint {dir} · 2 cases / 2 tours / 2 énergie
          </button>;
        })}</div>
        
        {guardVisible&&stealth.guardInvestigation&&<p className={styles.explain}>La patrouille visible recherche le dernier contact observé ; elle ne connaît pas une position devenue cachée.</p>}
        <p className={styles.explain}>Patrouille : {guardVisible?"visible à portée réelle":
          soundBearing?("bruit perçu vers "+soundBearing+" · position exacte inconnue"):
          "hors du champ de perception ; aucune position exacte affichée"}.</p>
        <button type="button" disabled={blocked||
          !planWarStealthStepV142(world,stealth.sabotaged?"extraction":"relay",rules)}
          onClick={()=>commit(commandWarStealthStepV142(worldRef.current,
            stealth.sabotaged?"extraction":"relay",rules))}>
          Avancer d&apos;une case sur le chemin sûr vers {stealth.sabotaged?"l'extraction":"le relais"}
        </button>
        
        <div className={styles.stealthControls}>
         <button type="button"
          disabled={blocked||!missionTerrain||stealth.energy<1||(stealth.gridSwitches??0)>=2||
            Math.abs(stealth.x-missionTerrain.controlPanel.x)+
             Math.abs(stealth.y-missionTerrain.controlPanel.y)>1}
          onClick={()=>commit(commandStealthV115(worldRef.current,
            stealth.gridPowered===false?"restore-grid":"cut-grid",rules))}>
          {stealth.gridPowered===false?"Réarmer la porte (1 énergie)":"Couper circuit (1 énergie)"}
         </button>
        </div>
        <p className={styles.explain}>⚡ = commande physique, ◇ = porte alimentée, ▣ = porte verrouillée pendant la panne. Une coupure ferme réellement la traversée de la case motorisée ; les gardes physiques restent actifs.</p>
        <div className={styles.stealthControls}>{(["up","left","down","right","cloak","interact","quiet-sabotage","wait","decoy","hide","listen"] as const).map(action=>
          <button type="button" key={action} disabled={blocked||(action==="decoy"&&(Boolean(stealth.decoyUsed)||stealth.cloaked||stealth.energy<2))||
              (action==="quiet-sabotage"&&(stealth.sabotaged||stealth.cloaked||stealth.energy<2||
                !missionTerrain||(Math.abs(stealth.x-missionTerrain.relay.x)+
                  Math.abs(stealth.y-missionTerrain.relay.y))>1))||
              (action==="listen"&&(!missionTerrain?.cover.includes(stealth.x+","+stealth.y)||
                  stealth.cloaked||stealth.energy<1||(stealth.acousticUsed??0)>=2))||
              (action==="hide"&&(!missionTerrain?.cover.includes(stealth.x+","+stealth.y)||
                (stealth.usedCoverIds??[]).includes(stealth.x+","+stealth.y)||
                (stealth.alarm===0&&stealth.energy===5)))} onClick={()=>commit(commandStealthV115(worldRef.current,action,rules))}>
            {({up:"↑ Nord",left:"← Ouest",down:"↓ Sud",right:"→ Est",cloak:stealth.cloaked?"Désactiver camouflage":"Camouflage optique",interact:"Saboter le relais",wait:"Attendre / récupérer énergie",decoy:"Diversion sonore (2 énergie)",hide:"Se dissimuler dans le couvert",listen:"Écouter la patrouille (1 énergie)","quiet-sabotage":"Sabotage discret (2 énergie)"} as Record<string,string>)[action]}</button>)}</div>
        <div className={styles.stealthControls}>
         {(["cover-up","cover-left","cover-down","cover-right"] as const).map(action=>{
          const direction=action.slice(6);
          const x=stealth.x+(direction==="right"?1:direction==="left"?-1:0);
          const y=stealth.y+(direction==="down"?1:direction==="up"?-1:0);
          const validCover=Boolean(missionTerrain?.cover.includes(x+","+y));
          return <button type="button" key={action}
           disabled={blocked||!validCover||stealth.cloaked||stealth.energy<1||(stealth.silentStepsUsed??0)>=2}
           onClick={()=>commit(commandStealthV115(worldRef.current,action,rules))}>
           {({up:"↑",down:"↓",left:"←",right:"→"} as Record<string,string>)[direction]} Pas couvert · 1 énergie
          </button>;
         })}
        </div>
        
        <p className={styles.explain}>La patrouille réagit à la position et au sabotage. Le camouflage protège à distance mais possède une réserve finie ; aucune exécution déshonorante n&apos;est requise.</p>
        </fieldset>
        <details className={styles.fieldDoctrine}><summary>Doctrine de combat et données source</summary>
          <p className={styles.explain}>Le sprint V143 traverse deux cases réelles avec une réaction de la patrouille après chaque case. Usage unique par infiltration, aucune téléportation ni camouflage gratuit.</p>
          <p className={styles.explain}>Aide à la navigation V142 : une case à la fois par une vraie entrée du terrain ; la patrouille réagit normalement et ses positions cachées ne sont pas utilisées pour calculer le chemin.</p>
          <p className={styles.explain}>V137 : deux déplacements protégés possibles par infiltration, uniquement vers une case de couvert adjacente. Les gardes à proximité immédiate conservent leur ligne de vue. Pas de camouflage illimité.</p>
        </details>
      </div>}

      {rts && <div data-war-field-mode="rts">
        <p>{rts.scripted?
          (rts.scripted.kind==="cargo-escort"?
            "Mission W3-RTS01 : repérer le guet et escorter une charge portée jusqu'à la sortie (7,4).":
            rts.scripted.kind==="guard-relief"?
              "Mission W3-RTS02 : tenir le guet avec une équipe W3-U07 pendant trois tours complets de relève.":
              rts.scripted.kind==="filter-repair"?
                "Mission W3-RTS03 : livrer le régulateur avec W3-U19, puis faire travailler les artisans W3-U20 sur le filtre.":
                rts.scripted.kind==="circuit-defense"?
                  "Mission W3-RTS04 : conserver un circuit ouvert en protégeant le levier avec W3-U07 pendant quatre tours malgré les cycles de pression.":
                  rts.scripted.kind==="beacon-intercept"?
                    "Mission W3-RTS05 : identifier la véritable balise, distinguer le leurre, intercepter le porteur adverse et ramener l'objet jusqu'à la coque.":
                    "Mission W3-RTS06 : faire reconnaître l'arête du retour par W3-U02 puis évacuer réellement les groupes survivants à bord avec W3-U17."):
          "Escarmouche libre : sélectionnez un détachement et attaquez ou défendez la balise (7,3)."}
          {" "}En temps réel, les équipes progressent selon vos ordres ; en alterné, elles agissent à tour de rôle.</p>
        {rts.scripted?.kind==="cargo-escort"&&<p className={styles.scenarioStatus}>
          Guet : <strong>{rts.scripted.scouted?"observé":"inconnu"}</strong> ·
          Charge : <strong>{rts.scripted.cargo.carrierTeamId?
            teamsById(rts.scripted.cargo.carrierTeamId):"déposée au sol"}</strong> ·
          Position : <strong>{rts.scripted.cargo.x},{rts.scripted.cargo.y}</strong> ·
          Sortie : <strong>{rts.scripted.exit.x},{rts.scripted.exit.y}</strong>
        </p>}
        {rts.scripted?.kind==="guard-relief"&&<p className={styles.scenarioStatus}>
          Relève : <strong>{rts.scripted.reliefProgress}/{rts.scripted.requiredTurns} tours</strong> ·
          Poste : <strong>7,3</strong> · Une victoire par élimination seule ne suffit pas.
        </p>}
        {rts.scripted?.kind==="circuit-defense"&&<p className={styles.scenarioStatus}>
          Levier W3-MAP02 : <strong>{rts.scripted.heldTurns}/{rts.scripted.requiredTurns} tours</strong> ·
          Intégrité du circuit : <strong>{rts.scripted.integrity}/{rts.scripted.maxIntegrity}</strong> ·
          Vapeur : <strong>{["pression relâchée","montée de vapeur","vapeur visible"][rts.scripted.pressurePhase]}</strong>.
          Une victoire par élimination seule ne suffit pas.
        </p>}
                {rts.scripted?.kind==="filter-repair"&&<p className={styles.scenarioStatus}>
          Régulateur : <strong>{rts.scripted.delivered?"livré au filtre":"à transporter"}</strong> ·
          Porteur : <strong>{rts.scripted.cargo.carrierTeamId?
            teamsById(rts.scripted.cargo.carrierTeamId):"charge déposée"}</strong> ·
          Travail du filtre : <strong>{rts.scripted.workProgress}/{rts.scripted.requiredTurns}</strong> ·
          Emplacement : <strong>{rts.scripted.filterSite.x},{rts.scripted.filterSite.y}</strong>
        </p>}
        {rts.scripted?.kind==="beacon-intercept"&&<p className={styles.scenarioStatus}>
          Balise réelle : <strong>{rts.scripted.observed?"identifiée":"non confirmée"}</strong> ·
          Leurre : <strong>{rts.scripted.decoy.recognized?"examiné":"non vérifié"}</strong> ·
          Objet : <strong>{rts.scripted.beacon.allyCarrierTeamId?
            "récupéré par "+teamsById(rts.scripted.beacon.allyCarrierTeamId):
            rts.scripted.beacon.enemyCarrierId?"encore aux mains adverses":"sur le terrain"}</strong> ·
          Retour à la coque : <strong>{rts.scripted.extraction.x},{rts.scripted.extraction.y}</strong>
        </p>}
                {rts.scripted?.kind==="wind-extraction"&&<p className={styles.scenarioStatus}>
          Arête de retour : <strong>{rts.scripted.ridgeConfirmed?"reconnue":"à reconnaître"}</strong> ·
          Équipes évacuées : <strong>{rts.scripted.extractedTeamIds.length}/{rts.scripted.nominatedTeamIds.length}</strong> ·
          Équipes perdues : <strong>{rts.scripted.lostTeamIds.length}</strong> ·
          Vent : <strong>{["clair","rafales annoncées","rafales et visibilité réduite"][rts.scripted.windPhase]}</strong> ·
          Coque : <strong>{rts.scripted.ship.x},{rts.scripted.ship.y}</strong>.
          Les survivants doivent atteindre le retour ; éliminer les ennemis ne suffit pas.
        </p>}
                <p className={styles.explain}>Théâtre : {missionTerrain?.title} · {missionTerrain?.ground} · couverts : {missionTerrain?.coverLabel}. Les murs interrompent les trajets et les lignes de tir.</p>
        <div className={styles.cards}><button type="button" disabled={blocked}
          aria-pressed={Boolean(rts.realtime)} onClick={()=>commit(toggleWarRtsRealtimeV115(worldRef.current,!rts.realtime))}>
          {rts.realtime?"Passer en ordres alternés":"Activer la bataille en temps réel"}
        </button>
        <span className={styles.explain}>Tenue <strong>{rts.hold}/{rts.realtime?3:2}</strong> · {rts.realtime?"Simulation active toutes les secondes":"Une réponse par commande"}</span></div>
        <ClanWarRtsGroupOrders world={world} rules={rules} blocked={blocked||!active}
          onIssue={(ids,target,kind,formation)=>commit(issueWarRtsGroupOrder(worldRef.current,ids,target,kind,rules,formation))}/>
        <div className={styles.cards}>
          {rts.actors.filter(unit=>unit.side==="ally").map(unit=><button type="button" key={unit.id}
            aria-pressed={rtsTeamId===unit.teamId} disabled={blocked||unit.hp<=0}
            onClick={()=>setRtsSelectedId(unit.teamId??"")}>{teamsById(unit.teamId??"")} · PV {unit.hp}</button>)}
          <button type="button" disabled={blocked||!rtsTeamId} onClick={()=>holdRtsTeam(rtsTeamId)}>
            {rts.realtime?"Tenir la position et utiliser le couvert":"Défendre / laisser passer un tour tactique"}
          </button>
        </div>
        <div className={`${styles.grid} ${styles.keyboardMap}`} style={{gridTemplateColumns:"repeat(9,minmax(0,1fr))"}}
          role="group" tabIndex={active ? 0 : -1} aria-label="Champ de bataille tactique 9 colonnes par 6 lignes"
          aria-describedby={`${rtsMapId}-keys ${rtsMapId}-status`}
          aria-keyshortcuts={active && !blocked && rtsTeamId ? fieldShortcutAttributes(fieldShortcuts,"rts") : undefined}
          onKeyDown={event=>{
            if(event.target!==event.currentTarget)return;
            const actor=selectedRtsActor(worldRef.current.active?.rts,rtsSelectedId);
            if(!actor?.teamId)return;
            const command=fieldKeyboardAction({key:event.key,repeat:event.repeat,
              ctrlKey:event.ctrlKey,metaKey:event.metaKey,altKey:event.altKey,
              isComposing:event.nativeEvent.isComposing,mode:"rts",blocked:blocked||!active},fieldShortcuts);
            if(!command||command==="interact")return;
            event.preventDefault();event.stopPropagation();
            if(command==="wait")holdRtsTeam(actor.teamId);
            else {
              const direction=tacticalDirections.find(item=>item.action===command);
              if(direction)orderRtsCell(actor.teamId,actor.x+direction.dx,actor.y+direction.dy);
            }
          }}>
          {Array.from({length:54},(_,index)=>{
            const x=index%9,y=Math.floor(index/9),actor=rts.actors.find(item=>item.x===x&&item.y===y);
            const actorDefinition=actor?rules.units.find(unit=>unit.id===actor.unitId):undefined;
            const actorFacing=actor?.side==="rival"?"left":"right";
            const nativeActor=actor&&clanWarUnitSpriteSource(actor.unitId,actorFacing,actorDefinition?.name);
            const objective=x===7&&y===3,wall=Boolean(missionTerrain?.walls.includes(x+","+y)),
              cover=Boolean(missionTerrain?.cover.includes(x+","+y)),
              cargo=rts.scripted?.kind==="cargo-escort"||rts.scripted?.kind==="filter-repair"?rts.scripted.cargo:null,
              carrying=Boolean(actor&&cargo&&cargo.carrierTeamId===actor.teamId),
              cargoOnGround=Boolean(cargo&&!cargo.carrierTeamId&&cargo.x===x&&cargo.y===y),
              isExit=rts.scripted?.kind==="cargo-escort"&&x===7&&y===4,
              isFilter=rts.scripted?.kind==="filter-repair"&&x===7&&y===3,
              isLever=rts.scripted?.kind==="circuit-defense"&&x===7&&y===3,
              beacon=rts.scripted?.kind==="beacon-intercept"?rts.scripted.beacon:null,
              beaconKnown=rts.scripted?.kind==="beacon-intercept"&&rts.scripted.observed,
              beaconGround=Boolean(beaconKnown&&beacon&&!beacon.enemyCarrierId&&!beacon.allyCarrierTeamId&&beacon.x===x&&beacon.y===y),
              beaconOnAlly=Boolean(beaconKnown&&actor?.side==="ally"&&beacon?.allyCarrierTeamId===actor?.teamId),
              beaconOnEnemy=Boolean(beaconKnown&&actor?.side==="rival"&&beacon?.enemyCarrierId===actor?.id),
              decoy=rts.scripted?.kind==="beacon-intercept"&&rts.scripted.decoy.x===x&&rts.scripted.decoy.y===y,
              isShip=(rts.scripted?.kind==="beacon-intercept"||rts.scripted?.kind==="wind-extraction")&&x===1&&y===4,
              isRidge=rts.scripted?.kind==="wind-extraction"&&x===7&&y===1,
              mark=actor?(actor.side==="ally"?(carrying||beaconOnAlly?"Y◆":"Y"):(beaconOnEnemy?"R◆":"R")):
                cargoOnGround||beaconGround?"◆":decoy?(rts.scripted?.kind==="beacon-intercept"&&rts.scripted.decoy.recognized?"×":"?"):
                isShip?"⌂":isRidge?"▲":isExit?"⇥":isFilter?"✚":isLever?"⚙":objective?"◎":wall?"▥":cover?"▤":"·";
            return <button key={index} type="button" disabled={blocked||!rtsTeamId||wall}
              className={styles.cell} data-wall={wall} data-actor={actor?.side??""} data-objective={objective} data-cover={cover}
              title={"Position "+x+","+y+(actor?" · "+actor.unitId+" · PV "+actor.hp:"")}
              aria-label={"Case "+x+","+y+" · "+(actor?.side==="ally"?(carrying?"porteur allié":"allié"):
                actor?.side==="rival"?"adversaire":cargoOnGround||beaconGround?"objet réel au sol":decoy?"leurre":isShip?"coque de retour":isRidge?"arête à reconnaître":isExit?"sortie":isFilter?"filtre à réparer":isLever?"levier du circuit":objective?"objectif":wall?"obstacle":cover?"couvert":"libre")+(actor?" · "+(actorDefinition?.name??actor.unitId)+" · "+actor.hp+" PV":"")}
              onClick={()=>orderRtsCell(rtsTeamId,x,y)}>
                {actor&&nativeActor?<span className={styles.tileArt}>
                  <ClanWarUnitSprite unitId={actor.unitId} facing={actorFacing} bodyHeight={48}
                    expectedSourceLabel={actorDefinition?.name} decorative className={styles.tileUnit}/>
                  {(carrying||beaconOnAlly||beaconOnEnemy)&&<span className={styles.tileBadge}>◆</span>}
                </span>:cargoOnGround?<ClanWarFieldSprite id="supply-sealed" label="Charge au sol" size={40}/>:
                  beaconGround||isExit||(objective&&!isFilter&&!isLever)?<ClanWarFieldSprite
                    id="beacon-active" label={isExit?"Extraction":"Balise"} size={40}/>:mark}
              </button>;
          })}
        </div>
        <p id={rtsMapId + "-keys"}>Depuis la carte, {movementKeys}. Tenir la position avec {shortcutText("wait")}.</p>
        <p id={rtsMapId + "-status"} role="status" aria-atomic="true">{rtsActor
          ? `${teamsById(rtsTeamId)} sélectionné en (${rtsActor.x}, ${rtsActor.y}), ${rtsActor.hp} PV.`
          : "Aucun détachement apte sur la carte."}</p>
        <p className={styles.explain}>Silhouettes sur fond vert = alliés, fond rouge = opposition d&apos;exercice. Y/R restent les repères des unités sans vue correspondante ; ◎ = balise, ▤ = couvert, ▥ = obstacle, ◆ = charge, ⇥ = sortie, ✚ = filtre, ⚙ = levier, ⌂ = coque, ▲ = arête à reconnaître, ? = signal suspect.
          Ces objectifs W3 utilisent une adaptation tactique 9 × 6 : les décors narratifs et les cartes sources complètes W3-MAP01/02 restent à développer.</p>
      </div>}
    </section>}

    <section className={styles.signalDock} aria-label="Liaisons avec les détachements" data-war-outer-dock>
      <div className={styles.signalDockHeading}><div><span className={styles.overline}>LIAISON DE CLAN</span>
        <h4>Détachements en route <span>{world.outer.length} / 3</span></h4></div>
        <button type="button" onClick={()=>setCommandPanel("outer")} data-war-open-transmissions>
          {urgentOuterCount>0?urgentOuterCount+" décision(s) attendue(s)":"Ouvrir les transmissions"}
        </button>
      </div>
      {world.outer.length>0?<div className={styles.signalSlots}>{world.outer.map(order=>{
        const transit=warOuterWeightedProgressV141(order,now,rules);
        const ledger=warOuterTravelLedgerV145(order,now,rules);
        const incident=warOuterIncidentV143(order,now,rules);
        return <button type="button" key={order.id} className={styles.signalSlot}
          data-war-outer-dossier={order.id} data-attention={Boolean(incident)}
          onClick={()=>{setOuterDossierId(order.id);setCommandPanel("outer");}}>
          <span className={styles.signalSlotTop}><strong>{rules.territories.find(site=>site.id===order.targetId)?.name??order.targetId}</strong>
            <span>{formatTime(warOuterSecondsRemainingV115(order,now))}</span></span>
          <span>{focusLabels[order.focus]} · {order.teamIds.length} équipe(s)</span>
          <progress max={1} value={Math.max(0,Math.min(1,transit.legProgress))} aria-label={"Progression du trajet courant : "+order.id}/>
          <small>{incident?"DÉCISION DE PASSAGE":ledger.pauseReasons.length?"MANŒUVRE EN COURS":transit.phase==="returning"?"RETOUR AU CLAN":transit.phase==="arrived"?"RAPPORT ATTENDU":"EN ROUTE"}<span aria-hidden="true"> ↗</span></small>
        </button>;
      })}</div>:<p className={styles.signalEmpty}>Aucun détachement distant. Prépare un mandat délégué pour ouvrir une liaison.</p>}
    </section>
    <ClanWarCommandOverlay open={commandPanel==="outer"} onClose={()=>setCommandPanel(null)} title="Transmissions des détachements" eyebrow="LIAISON DE CLAN · SUIVI DE ROUTE">
      {tacticalPauseNotice}
    <section className={styles.delegated} aria-label="Outer Ops · opérations en attente">
      <ClanWarConsoleArt art="berth-console" decorative className={styles.consoleFixture}/>
      <p className={styles.explain}>Les détachements poursuivent leur route pendant la consultation. Un rappel conserve le temps nécessaire au retour.</p>
      {world.outer.length>1&&<nav className={styles.outerOrderTabs} aria-label="Choisir le détachement suivi">
        {world.outer.map(order=><button type="button" key={order.id} aria-pressed={selectedOuterDossierId===order.id}
          data-war-outer-select={order.id} onClick={()=>setOuterDossierId(order.id)}>
          <strong>{order.id}</strong><span>{focusLabels[order.focus]}</span>
        </button>)}
      </nav>}
      {world.outer.length?world.outer.map(order=>{
        const transit=warOuterWeightedProgressV141(order,now,rules);
        const travelLedger=warOuterTravelLedgerV145(order,now,rules);
        const incident=warOuterIncidentV143(order,now,rules);
        const routePc=order.teamIds.reduce((pc,id)=>pc+
          (rules.units.find(u=>u.id===world.teams.find(t=>t.id===id)?.unitId)?.commandPoints??0),0);
        const earlyOptions=warOuterRouteChoicesV142(world.baseId,order.targetId,routePc,rules)
          .filter(path=>path.passageIds.join("|")!==order.routeIds.join("|"));
        return <div className={styles.delegatedOrder} key={order.id} hidden={order.id!==selectedOuterDossierId} data-war-outer-active-dossier={order.id}>
        <header className={styles.outerDossierHeader}>
          <ClanWarFieldSprite id="supply-sealed" label="Illustration du ravitaillement du détachement" size={56}/>
          <div><span className={styles.overline}>{order.id} · {focusLabels[order.focus]}</span>
            <h4>{rules.territories.find(site=>site.id===order.targetId)?.name??order.targetId}</h4>
            <p>{order.teamIds.map(teamsById).join(", ")}</p></div>
        </header>
        {(()=>{const choice=offerRealtime?clanWarOuterRealtimeChoiceV115(order,now):null;return choice&&<button type="button" data-war-outer-lead={order.id}
          disabled={blocked||!active||!fieldSave||realtimeRun!==null} title={fieldSave?CLAN_WAR_OUTER_REALTIME_DATA_V115.text.detail:"Ouvrez la guerre des clans depuis votre partie pour mener vous-même cette sortie."}
          onClick={()=>{const ledAt=Date.now();if(!clanWarOuterRealtimeChoiceV115(worldRef.current.outer.find(item=>item.id===order.id),ledAt))return;
            setCommandPanel(null);setRealtimeRun({missionId:order.id,outerId:order.id,ledAt,request:{choice,seed:clanWarRealtimeSeedV1(order.id),
              regionName:rules.territories.find(site=>site.id===order.targetId)?.name??order.targetId,enemyClanName:"adverse",biome:"temperate",save:fieldSave}});}}>
          <strong>{CLAN_WAR_OUTER_REALTIME_DATA_V115.text.launch}</strong> <small>{CLAN_WAR_OUTER_REALTIME_DATA_V115.text.detail}</small></button>;})()}
        <div className={styles.outerPhase}>
          <span>{order.recall?"Retour au clan":"Rapport de mission"} dans <strong>{formatTime(warOuterSecondsRemainingV115(order,now))}</strong></span>
          <progress max={1} value={Math.max(0,Math.min(1,transit.legProgress))} aria-label="Progression du trajet courant"/>
          <p data-war-outer-progress>{transit.phase==="returning"?"Retour":transit.phase==="outbound"?"Aller":transit.phase==="arrived"?"Arrivé":"En attente"} · {Math.floor(transit.legProgress*100)} % du trajet courant
            {transit.currentMovementCost!==null&&<> · passage actuel : {Math.floor(transit.currentPassageProgress*100)} %</>}</p>
          <strong>{transit.currentPassageName??"Entre deux étapes"}</strong>
          {travelLedger.pauseReasons.length>0&&<p className={styles.outerPause} role="status" data-war-outer-physical-pause>
            Manœuvre : {travelLedger.pauseReasons.join(", ")}. Le convoi reste sur place pendant cette manœuvre.
          </p>}
        </div>
        {incident&&<div className={styles.outerIncident} role="status">
          <span className={styles.overline}>DÉCISION ATTENDUE</span>
          <h4>{incident.passageName}</h4><p>{incident.incident}</p>
          <div className={styles.cards}>
            <button type="button" disabled={blocked||world.rav<2}
              onClick={()=>commit(commandWarOuterIncidentV143(worldRef.current,order.id,"secure",Date.now(),rules))}>
              Sécuriser le passage · 2 RAV
            </button>
            <button type="button" disabled={blocked}
              onClick={()=>commit(commandWarOuterIncidentV143(worldRef.current,order.id,"detour",Date.now(),rules))}>
              Contourner · +10 secondes
            </button>
          </div>
        </div>}
        <details className={styles.orderConsole} open>
          <summary>Ordres de route et de soutien</summary>
          <div className={styles.outerActions}>
          {!order.recall&&!order.retask&&now>=order.startedAt&&2*(now-order.startedAt)<((order.reconHalt?.originalDueAt??order.routeIncident?.originalDueAt??order.dueAt)-order.startedAt)&&
            <div className={styles.cards}>
             {(Object.keys(focusLabels) as OuterFocusV115[]).filter(f=>f!==order.focus).map(f=>
              <button type="button" key={f} disabled={blocked}
               onClick={()=>commit(redirectWarOuterOpsV135(worldRef.current,order.id,f,Date.now(),rules))}>
               Réorienter vers {focusLabels[f]}
              </button>)}
            </div>}
          {!order.recall&&!order.forcedPace&&!order.passageCheck&&!order.routeDiversion&&!order.routeIncident&&!order.reconHalt&&
            now>=order.startedAt&&now-order.startedAt<=Math.min(5000,
              (order.dueAt-order.startedAt)*.15)&&earlyOptions.length>0&&
            <div className={styles.cards}>
             {earlyOptions.map(route=><button type="button" key={"reroute144-"+route.id}
                disabled={blocked||world.rav<1}
                onClick={()=>commit(commandWarOuterRerouteV144(worldRef.current,
                  order.id,route.passageIds,Date.now(),rules))}>
                Réviser le trajet · {route.id} · {route.cost} coût V6 (1 RAV, +5 s)
              </button>)}
            </div>}
          {!order.recall&&!order.forcedPace&&!order.reconHalt&&travelLedger.workable&&(order.focus==="recon"||order.focus==="escort")&&
            now>=order.startedAt&&2*(now-order.startedAt)<order.dueAt-order.startedAt&&
            <button type="button" disabled={blocked}
             onClick={()=>commit(orderWarOuterReconHaltV137(worldRef.current,order.id,Date.now(),rules))}>
             Halte de reconnaissance · +15 secondes, meilleure préparation
            </button>}
          {!order.recall&&!order.fieldSupport&&now>=order.startedAt&&
            2*(now-order.startedAt)<(order.reconHalt?.originalDueAt??order.dueAt)-order.startedAt&&
            <button type="button" disabled={blocked||world.rav<2}
              onClick={()=>commit(supplyWarOuterMissionV136(worldRef.current,order.id,Date.now(),rules))}>
              Envoyer des fournitures de terrain · 2 RAV
            </button>}
          {!order.recall&&!order.forcedPace&&!order.routeDiversion&&!order.routeIncident&&!order.reconHalt&&!order.fieldSignal&&
            now>=order.startedAt&&4*(now-order.startedAt)<=order.dueAt-order.startedAt&&
            <button type="button" disabled={blocked||world.rav<3}
             onClick={()=>commit(commandWarOuterPaceV144(worldRef.current,order.id,Date.now(),rules))}>
             Marche forcée · 3 RAV · retour avancé de 8 s · résistance +2
            </button>}
          {!order.passageCheck&&!order.recall&&travelLedger.workable&&transit.phase==="outbound"&&
            transit.currentPassageId&&now>order.startedAt&&now<order.dueAt&&
            <button type="button" disabled={blocked||world.rav<1}
             onClick={()=>commit(inspectWarOuterPassageV144(worldRef.current,order.id,Date.now(),rules))}>
             Inspecter le passage actuel · 1 RAV · préparation +2 au rapport
            </button>}
          </div>
        </details>
        <section className={styles.outerTransmission} aria-label="Bulletin du détachement">
          <h4>Dernière transmission</h4>
          {order.fieldSignal?<p>{order.fieldSignal.assessment} · {order.fieldSignal.passages} passage(s) connus, {order.fieldSignal.fitMembers} membre(s) aptes.</p>:<p>Aucun bulletin reçu. Les positions adverses et l&apos;issue de l&apos;opération restent inconnues.</p>}
          {!order.recall&&!order.fieldSignal&&now>=order.startedAt+
            Math.ceil(((order.reconHalt?.originalDueAt??order.routeIncident?.originalDueAt??order.dueAt)-order.startedAt)/2)&&
            now<order.dueAt&&transit.legProgress>=.5&&
            <button type="button" disabled={blocked}
             onClick={()=>commit(requestWarOuterSignalV138(worldRef.current,order.id,Date.now(),rules))}>
             Obtenir le bulletin de terrain · aucune résolution anticipée
            </button>}
        </section>
        <details className={styles.outerHistory}>
          <summary>Dossier de route et historique des ordres</summary>
          <p>{order.routeIds.length} passage(s) · {order.targetId} · {order.routeIds.join(" → ")}.</p>
          {transit.currentMovementCost!==null&&<p>Progression dans ce passage : {Math.floor(transit.currentPassageProgress*100)} % · poids de déplacement {transit.currentMovementCost}.</p>}
          {transit.sourceCondition&&<p>Condition du passage : {transit.sourceCondition}.</p>}
          <p>Aléas documentés : {planWarOuterIncidentsV140(order,rules).incidents.length} passage(s), résistance supplémentaire bornée à {planWarOuterIncidentsV140(order,rules).extraThreat}.</p>
          {order.departureContext&&<p>Renseignements au départ : {order.departureContext.intel?"confirmés":"non confirmés"} · relais {order.departureContext.weakened?"affaibli":"non confirmé"} · pression {order.departureContext.pressure}.</p>}
          {order.retask&&<p>Consigne initiale : {focusLabels[order.retask.oldFocus]}. Réorientation reçue sans nouvel entretien.</p>}
          {order.fieldSupport&&<p>Fournitures engagées : {order.fieldSupport.paidRav} RAV.</p>}
          {order.reconHalt&&<p>Halte de reconnaissance exécutée : 15 secondes supplémentaires avant le rapport.</p>}
          {order.routeDiversion&&<p>Itinéraire révisé : 1 RAV engagé, cinq secondes supplémentaires.</p>}
          {order.routeIncident&&<p>Incident traité sur {order.routeIncident.passageId} : {order.routeIncident.kind==="secure"?"sécurisation, 2 RAV":"détour, dix secondes supplémentaires"}.</p>}
          {order.forcedPace&&<p>Marche forcée : 3 RAV engagés. La résistance finale augmente de deux.</p>}
          {order.passageCheck&&<p>Passage inspecté : {order.passageCheck.passageId} · {order.passageCheck.sourceCondition||"aucune condition publiée"} · 1 RAV engagé.</p>}
          {travelLedger.pausedMs>0&&<p>Manœuvres déjà exécutées : {Math.floor(travelLedger.pausedMs/1000)} secondes. Le trajet n&apos;avance pas pendant ces pauses.</p>}
          <p>Les renseignements au départ restent figés. Seul le rapport final confirme le résultat ; les équipes restent engagées jusqu&apos;au retour.</p>
        </details>
        <div className={styles.outerRecall}>
          {order.recall?<p>Rappel transmis. Le détachement reste engagé jusqu&apos;à son arrivée.</p>:
            <button type="button" disabled={blocked||now<order.startedAt||now>=order.dueAt}
              onClick={()=>commit(recallWarOuterMissionV116(worldRef.current,order.id,Date.now(),rules))}>Rappeler l&apos;équipe</button>}
        </div>
      </div>;}):<div className={styles.signalEmpty}><p>Aucune équipe actuellement déléguée. Les détachements revenus ont remis leur compte rendu au registre.</p>
        <button type="button" onClick={()=>setCommandPanel("reports")}>Consulter les comptes rendus</button></div>}
      <button type="button" disabled={blocked||!world.outer.some(order=>now>=order.dueAt)}
        onClick={()=>commit(settleWarOuterOpsV115(worldRef.current,Date.now(),rules))}>Recevoir les rapports arrivés</button>
    </section>
    </ClanWarCommandOverlay>
    <ClanWarCommandOverlay open={commandPanel==="briefing"} onClose={()=>setCommandPanel(null)} title="Préparer un mandat" eyebrow="TRANSMISSION DU CONSEIL · DÉPLOIEMENT">
      {tacticalPauseNotice}
      <ClanWarConsoleArt art="council-table" decorative className={styles.consoleFixture}/>
      <nav className={styles.briefingSteps} aria-label="Étapes de préparation du mandat">
        {([["mode","01","Mode"],["target","02","Théâtre"],["teams","03","Détachement"]] as const).map(([id,index,label])=><button type="button" key={id} aria-pressed={briefingStep===id} onClick={()=>setBriefingStep(id)} data-war-briefing-step-button={id}><span>{index}</span>{label}</button>)}
      </nav>
    <div className={styles.selector} data-war-briefing-step={briefingStep}>
      <fieldset disabled={blocked} hidden={briefingStep!=="mode"} data-war-briefing-panel="mode">
        <legend>1. Choisir un mode</legend>
        <div className={styles.modes}>{(Object.keys(modeLabels) as WarMissionModeV115[]).map(key=>
          <button key={key} type="button" aria-pressed={mode===key} onClick={()=>{
            if(key==="rts"&&!initialScenarioId){setCommandPanel(null);setModernRtsOpen(true);return;}setMode(key);
          }}>{key==="rts"&&!initialScenarioId?"Bataille tactique · RTS 2,5D":modeLabels[key]}</button>)}</div>
        {mode==="stealth"&&<fieldset>
          <legend>Approche du chasseur</legend>
          <label><input type="radio" name="war-stealth-view-v116" data-war-hero-choice="grid"
            checked={!nativeAction} onChange={()=>setNativeAction(false)}/> Grille tactique</label>
          <label><input type="radio" name="war-stealth-view-v116" data-war-hero-choice="native"
            checked={nativeAction} disabled={!heroHunter} onChange={()=>{
              setNativeAction(true);
              if(rules.territories.find(site=>site.id===targetId)?.region!=="W3-KR05")
                setTargetId(rules.territories.find(site=>site.region==="W3-KR05"&&site.id!==world.baseId)?.id??targetId);
            }}/> Action classique en 2D · raid de forge</label>
          <p>Le raid emploie le moteur de chasse, un combattant réel et l’équipement importé.
            Ses points de reprise et son résultat restent dans la partie de guerre.</p>
          {!heroHunter&&<p>Entre depuis ton Yautja de campagne pour importer son apparence et son équipement en lecture seule.</p>}
        </fieldset>}
      </fieldset>
      <fieldset disabled={blocked} hidden={briefingStep!=="target"} data-war-briefing-panel="target">
        <legend>2. Mandat territorial et renseignements</legend>
        <label>Territoire de la Bible V6
          <select value={targetId} onChange={event=>setTargetId(event.target.value)}>
            {rules.territories.filter(site=>site.id!==world.baseId&&(!(mode==="stealth"&&nativeAction)||site.region==="W3-KR05")).map(site=><option key={site.id} value={site.id}>{site.id} · {site.name}</option>)}
          </select>
        </label>
        {mode==="assault"&&<div className={styles.sourceScenario} data-testid="clan-assault-scenario-v238">
          <label>Contrat et terrain latéral
            <select value={assaultScenario} onChange={event=>setAssaultScenario(event.target.value)}>
              {WAR_ASSAULT_SCENARIOS_V238.map(id=><option key={id} value={id}>{id} · {warAssaultScenarioV238(id)?.operation.missionType}</option>)}
              <option value="legacy">Exercice linéaire historique · bastion et anciens blessés</option>
            </select>
          </label>
          {assaultScenarioBrief&&<><strong>{assaultScenarioBrief.operation.missionType}</strong><p>{assaultScenarioBrief.operation.primaryObjective}</p>
            <p>{assaultScenario==="CW120-A-OR-019"?"Retrouvez les personnes et les charges à leur emplacement sauvegardé, reprenez contact avec les formations isolées, puis ramenez-les à la brèche. Le terrain et les couverts conservent leur état.":"Les destinations, pentes, gabarits PC et lignes de vue sont physiques. Intervenez sur les postes, puis revenez à la brèche ; un objectif accompli sans retour ne clôture pas le contrat."}</p>
            {warAssaultLayoutV238(assaultScenario)?.briefing&&<p>{warAssaultLayoutV238(assaultScenario)!.briefing}</p>}
            <small>Douze terrains construits depuis les descriptions V120, treize contrats raccordés. Distances, durée, cadences et coûts AP sont l’équilibrage de cet exercice.</small></>}
          {assaultScenario==="CW120-A-OR-019"&&<label>Terrain enregistré
            <select value={recoveryLayout??""} onChange={event=>setAssaultRecoveryLayout(event.target.value)}><option value="" disabled>Aucun terrain V238 à récupérer</option>
              {(world.strandedAssaultSitesV238??[]).filter(site=>site.territoryId===targetId).map(site=><option key={site.layoutId} value={site.layoutId}>{warAssaultLayoutV238(site.layoutId)?.name}{site.cargoV241?.lots.some(lot=>lot.phase==="waiting"||lot.phase==="carried")?" · charges à récupérer":""}</option>)}
            </select>
          </label>}
        </div>}
        {target && <><p className={styles.explain}><strong>{target.name}</strong> · {target.region} · défense de terrain {target.terrainDefense} · renseignement {world.intelIds.includes(target.id)?"obtenu":"non confirmé"} · pression d&apos;exercice {world.pressure[target.id]??0}.</p>
          <details className={styles.brief}><summary>Ordre territorial · Bible V6</summary>
            <p><strong>Mission :</strong> {target.objective}</p><p><strong>Reconnaissance :</strong> {target.reconnaissance}</p>
            <p><strong>Contrôle :</strong> {target.control}</p><p><strong>Vie locale :</strong> {target.life}</p><p><strong>Repli :</strong> {target.retreat}</p>
          </details></>}
        {mode==="outer" && <label>Consigne du détachement
          <select value={focus} onChange={event=>setFocus(event.target.value as OuterFocusV115)}>
            {(Object.keys(focusLabels) as OuterFocusV115[]).map(key=><option value={key} key={key}>{focusLabels[key]}</option>)}
          </select>
        </label>}
        {mode==="outer"&&routeOptions.length>0&&<label>Itinéraire de convoi V6 autorisé
          <select value={selectedOuterRoute?.id??""} onChange={event=>setOuterRouteChoice(event.target.value)}>
           {routeOptions.map(path=><option value={path.id} key={path.id}>
             {path.isPrimary?"Trajet optimal":"Alternative légale"} · {path.cost} coût V6 · {path.passageIds.length} passages
           </option>)}
          </select>
          <small className={styles.path}>Trajet réellement prévu : {selectedOuterRoute?.passageIds.join(" → ")}.
           Conditions publiques : {selectedOuterRoute?.conditionLabels.join(" / ")}.
           Les équipes doivent pouvoir traverser chaque passage selon leur PC.</small>
        </label>}
        {mode==="rts"&&<div className={styles.sourceScenario}>
          <label>Objectif RTS
            <select value={rtsScenarioId} onChange={event=>setRtsScenarioId(event.target.value as "free"|WarSourceRtsScenarioIdV119)}>
              <option value="free">Escarmouche libre · balise</option>
              {(["W3-RTS01","W3-RTS02","W3-RTS03","W3-RTS04","W3-RTS05","W3-RTS06"] as const).map(id=>{
                const source=warSourceRtsScenarioV119(id,rules);
                return source?<option value={id} key={id}>{id} · {source.title}</option>:null;
              })}
            </select>
          </label>
          {scenarioBrief&&<div className={styles.brief}><strong>{scenarioBrief.id} · {scenarioBrief.title}</strong>
            <p>{scenarioBrief.situation}</p><p><strong>Objectif :</strong> {scenarioBrief.completion}</p>
            <p><strong>Riposte attendue :</strong> {scenarioBrief.enemyPlan}</p>
            <small>Épreuve fonctionnelle 9 × 6 uniquement ; la carte {scenarioBrief.sourceMapId} complète et son scénario cinématique restent à réaliser.</small>
          </div>}
        </div>}
      </fieldset>
      <fieldset disabled={blocked} hidden={briefingStep!=="teams"} data-war-briefing-panel="teams">
        <legend>{mode==="stealth"&&nativeAction?"3. Affecter un combattant identifié":<>3. Affecter jusqu&apos;à {mode==="stealth"?"deux":"quatre"} équipes existantes</>}</legend>
        {mode==="assault"&&assaultScenario==="CW120-A-OR-019"&&<section aria-label="Lot de récupération" data-testid="clan-assault-recovery-batch-v238">
          <strong>Choisir les formations à récupérer pendant cette sortie</strong><p>Le secours et ce lot comptent ensemble dans les quatre groupes et {rules.parameters.pc_cap_1} PC. Les groupes hors lot et leurs patients portés restent enregistrés sur le terrain pour une autre sortie.</p>
          <div className={styles.roster}>{recoveryCandidates.map(record=>{const unit=rules.units.find(unit=>unit.id===record.actor.unitId)!;return <label key={record.id}>
            <input type="checkbox" checked={selectedRecoveryIds.includes(record.actor.teamId!)} onChange={event=>setAssaultRecoveryTeamIds(ids=>event.target.checked?[...ids,record.actor.teamId!]:ids.filter(id=>id!==record.actor.teamId))}/>
            <span><strong>{unit.name} · {record.actor.hp} PV</strong><small>{unit.commandPoints} PC · {record.actor.assaultPositionV238?.edgeId}{record.carriedPatientId?` · patient ${record.carriedPatientId}`:""}</small></span>
          </label>;})}</div>
          <p>Cette sortie : {selectedIds.length+selectedRecoveryIds.length}/4 formations · {missionPc+recoveryPc}/{rules.parameters.pc_cap_1} PC. Hors lot : {recoveryCandidates.filter(record=>!selectedRecoveryIds.includes(record.actor.teamId!)).map(record=>record.actor.teamId).join(", ")||"aucune formation"}.</p>
          <p>Les blessés au sol du terrain restent à récupérer par deux porteurs U17 aptes. Les formations sélectionnées gardent leurs PV et leur équipement jusqu’au rendez-vous physique.</p>
          {recoveryCargo.length>0&&<div data-testid="clan-assault-recovery-cargo-v241"><strong>{recoveryCargo.length} charge(s) encore sur le terrain</strong>
            <p>Affectez une formation U19 apte pour reprendre les lots déposés. Une formation porte une seule charge à la fois et doit la ramener à la brèche.</p>
            <ul>{recoveryCargo.map(lot=><li key={lot.id}>{lot.id} · {lot.phase==="carried"?`portée par ${lot.carrierTeamId}`:"déposée"} · {lot.checkedAtElapsed===null?"contrôle à effectuer":"contrôle conservé"}</li>)}</ul>
          </div>}
        </section>}
        <div className={styles.roster}>
          {world.teams.map(team=>{
            const unit=rules.units.find(item=>item.id===team.unitId);
            const engaged=world.assignments[team.id],chosen=selectedIds.includes(team.id);
            const fit=team.members.filter(member=>member.status==="fit").length;
            const readiness=mode==="assault"?warAssaultReadinessV237(team,rules):null;
            return <label key={team.id} className={styles.team} data-engaged={Boolean(engaged)}>
              <span><input type="checkbox" checked={chosen} disabled={(!chosen&&Boolean(engaged))||(!chosen&&fit===0)||(!chosen&&mode==="stealth"&&nativeAction&&(unit?.fullMembers!==1||team.members.length!==1||selectedIds.length>=1))} onChange={event=>setSelectedIds(list=>event.target.checked?[...list,team.id]:list.filter(id=>id!==team.id))}/>
                <strong>{unit?.name??team.unitId}</strong><small>{team.id} · {unit?.commandPoints} PC · {unit?.upkeepRav} RAV</small></span>
              <small>{unit?.role} · ATQ {unit?.attack} · DEF {unit?.defense} · MOB {unit?.mobility}</small>
              <small>{fit}/{team.members.length} aptes · fatigue {team.fatigue} · {engaged?"engagé "+engaged:"disponible"}</small>
              {readiness&&<small>Départ réel : {readiness.maxHp} PV · {readiness.damage} dégâts par frappe · {readiness.xp} XP. Effectif et fatigue pris en compte.</small>}
            </label>;
          })}
        </div>
      </fieldset>
    </div>

      <div className={styles.briefingNavigation} hidden={briefingStep==="teams"}>
        {briefingStep!=="mode"&&<button type="button" onClick={()=>setBriefingStep(briefingStep==="teams"?"target":"mode")}>Étape précédente</button>}
        {briefingStep!=="teams"&&<button type="button" className={styles.primaryCommand} onClick={()=>setBriefingStep(briefingStep==="mode"?"target":"teams")}>Continuer : {briefingStep==="mode"?"choisir le théâtre":"affecter le détachement"} <span aria-hidden="true">→</span></button>}
      </div>
    {mode==="outer"&&briefingStep==="teams"&&<ClanWarOuterBriefingV115
      state={world} rules={rules} targetId={targetId} teamIds={selectedIds}
      selectedPassageIds={selectedOuterRoute?.passageIds} focus={focus}
      onFocusChange={setFocus} disabled={blocked}
      issue={requestIssue??(world.outer.length>=3?"Trois mandats sont déjà engagés. Attendez un retour avant ce départ.":null)}/>}
    <div className={styles.launch} hidden={briefingStep!=="teams"}>
      <p>{requestIssue ?? "Ordre admissible : RAV débités une seule fois, détachements immobilisés jusqu'au rapport."}
        {routePreview && <small className={styles.path}>Passages V6 : {routePreview.passageIds.join(" → ")||"sur place"} · coût de mouvement {routePreview.cost} · {missionPc} PC</small>}</p>
      <button type="button" disabled={blocked||Boolean(requestIssue)||((mode!=="outer")&&Boolean(current))||(mode==="outer"&&world.outer.length>=3)||(mode==="stealth"&&selectedIds.length>2)} onClick={()=>{void start(Date.now()).then(accepted=>{if(accepted){setCommandPanel(null);window.requestAnimationFrame(()=>fieldRoot.current?.focus({preventScroll:true}));}});}}>Lancer : {mode==="stealth"&&nativeAction?"Action classique · raid de forge":modeLabels[mode]}</button>
    </div>

    </ClanWarCommandOverlay>
    <ClanWarCommandOverlay open={commandPanel==="recruitment"} onClose={()=>setCommandPanel(null)} title="Renforts de clan" eyebrow="REGISTRE DES FORMATIONS">
      {tacticalPauseNotice}
    <section className={styles.reinforcements} aria-label="Registre de recrutement V6">
      <ClanWarConsoleArt art="armory-rack" decorative className={styles.consoleFixture}/>
      <div><h4>Renforts de clan · catalogue V6 complet</h4>
        <p>Trente formations sont disponibles depuis les fiches W3-U. Les volontaires arrivent seulement après leur délai de recrutement et avec de nouvelles identités, jamais avec l&apos;expérience d&apos;un vétéran.</p></div>
      <div className={styles.recruitControls}>
        <label>Former un nouveau détachement
          <select value={recruitUnitId} disabled={blocked} onChange={event=>setRecruitUnitId(event.target.value)}>
            {rules.units.map(unit=><option key={unit.id} value={unit.id}>{unit.id} · {unit.name} · {unit.recruitmentRav} RAV</option>)}
          </select>
        </label>
        <button type="button" disabled={blocked||!recruitUnit||world.rav<recruitUnit.recruitmentRav||
          world.teams.length+(world.pendingRecruits?.length??0)>=16||(world.pendingRecruits?.length??0)>=4}
          onClick={()=>commit(queueWarRecruitmentV115(worldRef.current,recruitUnitId,Date.now(),rules))}>
          Recruter · {recruitUnit?.recruitmentRav??"?"} RAV
        </button>
      </div>
      {recruitUnit&&<p className={styles.explain}>{recruitUnit.name} · {recruitUnit.fullMembers} membre(s) · {recruitUnit.commandPoints} PC ·
        {recruitUnit.upkeepRav} RAV d&apos;entretien par opération · arrivée après {recruitUnit.delayTurns} tour(s) source
        ({Math.max(1,recruitUnit.delayTurns)*15} secondes d&apos;exercice).</p>}
      {(world.pendingRecruits??[]).map(order=><p className={styles.recruitOrder} key={order.id}>
        {order.id} · {rules.units.find(unit=>unit.id===order.unitId)?.name??order.unitId} · arrivée dans
        {formatTime(Math.max(0,Math.ceil((order.dueAt-now)/1000)))}
      </p>)}
      <p className={styles.explain}>Équipes formées en renfort : {(world.recruitedTeamIds??[]).length}. Coût et délai de base issus de la Bible V6 ; conversion des tours en secondes propre à ce prototype.</p>
    </section>

    </ClanWarCommandOverlay>
    <ClanWarCommandOverlay open={commandPanel==="medical"} onClose={()=>setCommandPanel(null)} title="Triage du clan" eyebrow="POSTE DE SOINS · RELÈVE">
      {tacticalPauseNotice}
    <section className={styles.medicalPanel} aria-label="Relève et récupération des blessés V6">
      <ClanWarConsoleArt art="medical-bed" decorative className={styles.consoleFixture}/>
      <h4>Triage du clan · récupération des blessures légères</h4>
      <ClanWarFieldSprite id={(world.pendingTreatments??[]).length?"medical-stocked":"medical-empty"} label="Illustration du poste médical ; aucun soin automatique" size={56}/>
      <p>Les participants blessés restent identifiés, avec leur expérience antérieure. Leur retour exige une équipe de soigneur de terrain W3-U18 réellement recrutée, disponible, des RAV et 45 secondes de traitement. Ce délai est propre à l&apos;exercice ; aucune blessure majeure ne guérit automatiquement.</p>
      <div className={styles.medicalControls}>
        <label>Personne blessée à relever
          <select value={careMemberId} disabled={blocked} onChange={event=>setCareMemberId(event.target.value)}>
            <option value="">Choisir un blessé disponible</option>
            {woundedMembers.map(({member,team})=><option key={member.id} value={member.id} disabled={world.strandedPatientsV237?.some(patient=>patient.memberId===member.id)}>{team.id} · {member.id} · XP {member.xp}{world.strandedPatientsV237?.some(patient=>patient.memberId===member.id)?" · récupération sur le terrain requise":""}</option>)}
          </select>
        </label>
        <label>Soigneur de terrain recruté
          <select value={careMedicTeamId} disabled={blocked} onChange={event=>setCareMedicTeamId(event.target.value)}>
            <option value="">Choisir un soigneur W3-U18 libre</option>
            {freeMedics.map(team=><option key={team.id} value={team.id}>{team.id} · {team.members.filter(member=>member.status==="fit").length} apte(s)</option>)}
          </select>
        </label>
        <button type="button" disabled={blocked||!carePatient||!careMedic||world.strandedPatientsV237?.some(patient=>patient.memberId===careMemberId)||
          carePatient.team.id===careMedic.id||world.rav<careFee||(world.pendingTreatments?.length??0)>=2}
          onClick={()=>commit(queueWarTreatmentV116(worldRef.current,carePatient?.team.id??"",
            careMemberId,careMedicTeamId,Date.now(),rules))}>Engager les soins · {careFee} RAV</button>
      </div>
      <p className={styles.explain}>Un traitement immobilise les deux équipes, bloque les doubles missions et conserve les identités. La guérison exige une échéance réelle et un membre soigneur encore apte.</p>
      {!!world.strandedPatientsV237?.length&&<section aria-label="Blessés encore présents sur le terrain" data-testid="clan-assault-stranded-v237">
        <h4>Récupérations à organiser</h4>
        <p>Ces membres restent blessés à leur dernier emplacement connu. Affectez W3-U17 à un assaut sur le même territoire, rejoignez le patient et ramenez-le avant de le traiter ici.</p>
        {world.strandedPatientsV237.map(patient=><div key={patient.id} className={styles.treatmentOrder}>
          <span><strong>{patient.memberId}</strong> · {rules.territories.find(site=>site.id===patient.territoryId)?.name??patient.territoryId} · position {Math.round(patient.x)} · {patient.originMissionId}</span>
          <button type="button" disabled={blocked||!!current} onClick={()=>{setMode("assault");setTargetId(patient.territoryId);setAssaultScenario(patient.layoutIdV238?"CW120-A-OR-019":"legacy");setAssaultRecoveryLayout(patient.layoutIdV238??"");setAssaultRecoveryTeamIds(patient.strandedCarrierTeamIdV238?[patient.strandedCarrierTeamIdV238]:[]);setSelectedIds([]);setBriefingStep("teams");setCommandPanel("briefing");}}>Préparer la récupération</button>
        </div>)}
      </section>}
      {(world.pendingTreatments??[]).map(order=><div className={styles.treatmentOrder} key={order.id}>
        <span><strong>{order.id}</strong> · {order.memberId} pris en charge par {order.medicTeamId} ·
          {formatTime(Math.max(0,Math.ceil((order.dueAt-now)/1000)))} restant</span>
        <button type="button" disabled={blocked} onClick={()=>commit(cancelWarTreatmentV116(worldRef.current,order.id))}>Interrompre sans remboursement</button>
      </div>)}
      {!world.teams.some(team=>team.members.some(member=>member.status==="wounded"))&&<p className={styles.explain}>Aucune blessure légère actuellement enregistrée.</p>}
      {(world.treatmentReceipts??[]).length>0&&<p className={styles.explain}>{world.treatmentReceipts?.length} traitement(s) validé(s), chacun clôturé une seule fois.</p>}
    </section>

    </ClanWarCommandOverlay>
    <ClanWarCommandOverlay open={commandPanel==="reports"} onClose={()=>setCommandPanel(null)} title="Comptes rendus" eyebrow="CHRONIQUE DE GUERRE">
      {tacticalPauseNotice}
    <section className={styles.reports}>
      <h4>Chronique de guerre et conséquences enregistrées</h4>
      <p>Renseignements : {world.intelIds.length} · relais sabotés : {world.weakenedIds.length} · itinéraires escortés : {world.escortedIds.length}. La pression n&apos;est pas une annexion : il faut encore les ordres de conquête et une garnison dans le moteur stratégique.</p>
      <details className={styles.debriefDetails}>
        <summary>Conseil des clans V146 — dossiers de fin de mission · {councilAudit.total}</summary>
        <p>Ces dossiers sont des preuves d&apos;exercice et non des ordres d&apos;annexion V85.
          Les quatre modes utilisent le même format de compte rendu, avec les lacunes explicitées.</p>
        {councilAudit.issues.map((issue,i)=><p key={i} role="alert">{issue}</p>)}
        <ol>{councilAudit.dossiers.slice(-24).reverse().map(d=><li key={d.id}>
          <strong>{d.mode} · {d.outcome} · {d.operationId}</strong>
          <p>{d.territoryName} · équipe(s) {d.teamIds.length} · blessé(s) {d.woundedCount}.
            Référence source : {d.sourceType}. Aucune mutation V85.</p>
          <details><summary>Preuves et éléments restant à produire</summary>
            <p>Confirmé : {d.provenFacts.join(" · ")}</p>
            <p>Non démontré : {d.missingEvidence.join(" · ")}</p>
          </details>
        </li>)}</ol>
      </details>
      <p className={styles.explain}>V144 — bilans vérifiables et candidats territoriaux V85 en lecture seule. La victoire dans cet exercice ne déclenche aucune conquête de campagne.</p>
      <ol>{world.reports.slice(-16).reverse().map(report=><li key={report.id}>
        <strong>{report.id} · {report.outcome==="victory"?"Succès":report.outcome==="retreat"?"Repli":"Échec"}</strong>
        <span>{report.mode==="outer"?focusLabels[report.focus??"recon"]:modeLabels[report.mode]} · {report.targetId} · vacation {report.clock}</span>
        <p>{report.summary}</p>
        {report.engagementLog?.length ? <details className={styles.debriefDetails}><summary>Journal opérationnel · {report.engagementLog.length} phases</summary>
          <ol>{report.engagementLog.map((item,index)=><li key={report.id+"-"+index}>{item}</li>)}</ol></details>:null}
        <small>Équipes : {report.teamIds.join(", ")} · Blessés : {report.woundedIds.length?report.woundedIds.join(", "):"aucun déclaré"} · Source : {report.sourceIds.join(", ")}</small>
        {councilV147.dossiers.filter(d=>d.id==="V115:"+report.id).map(d=>
          <details key={d.id} className={styles.debriefDetails}>
            <summary>Conseil V147 · {report.mode} · {d.status==="source-checked"?"source cohérente":"preuves partielles"}</summary>
            <p>Unités source : {d.unitIds.join(", ")||"à confirmer"}.
              Informations confirmées : {d.provenFacts.length}.
              {d.campaignMutation===false?" Aucune mutation V85 autorisée.":""}
            </p>
            <ul>{d.missingEvidence.map((e,i)=><li key={i}>{e}</li>)}</ul>
          </details>)}
        {auditWarOperationsDebriefsV144(world,rules).debriefs.filter(d=>d.missionId===report.id).map(d=>
         <small key={d.receiptKey}>Contrat V144 : {d.receiptKey} · secteur source {d.territoryName??"inconnu"}
          · cible V85 {d.campaignCandidateTerritoryId??"non appariée"}
          · preuves {d.proofCount} · campagne NON modifiée, liaison sécurisée à développer.
         </small>)}
      </li>)}</ol>
      {!world.reports.length && <p>Aucun résultat pour cet exercice.</p>}
    </section>
    </ClanWarCommandOverlay>
    <ClanWarCommandOverlay open={commandPanel==="archive"} onClose={()=>setCommandPanel(null)} title="Archives et règles" eyebrow="PROTOCOLE LOCAL · EXERCICE V115" kind="dialog">
      {tacticalPauseNotice}
      <ClanWarConsoleArt art="archive-terminal" decorative className={styles.consoleFixture}/>
      <p>Une même équipe identifiable peut être envoyée en assaut latéral, en opération déléguée, en infiltration ou en bataille tactique. Les blessures, l&apos;expérience, les renseignements et les rapports suivent la même archive d&apos;exercice.</p>
      <p className={styles.disclaimer}>Les unités, passages, coûts RAV et gains d&apos;expérience proviennent de la Bible V6. Les chronomètres, jauges AP, déplacements et IA de ces minijeux sont des paramètres de prototype, sans identité canonique ajoutée. Les victoires n&apos;annexent aucun site V85, ne délivrent aucun trophée et ne modifient pas la chasse principale.</p>
      <div className={styles.archiveActions}>
        <button type="button" className={styles.reset} disabled={blocked||!hydrated||!active} onClick={reset}>Réinitialiser V115 uniquement</button>
        {persist&&<button type="button" disabled={!active} onClick={()=>{void exportLegacyArchive();}}>Exporter l’ancienne archive conservée</button>}
      </div>
    </ClanWarCommandOverlay>
  </section>;
}
