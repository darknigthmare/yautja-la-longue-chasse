import { MISSION_BY_ID } from "../data";
import type { MissionDefinition, MissionResult } from "../types";
import type { HuntPersistencePayload } from "../HuntCanvas";
import { applyWarResultV6, type WarRulesV6 } from "./clanWarBibleV6";
import { beginWarOperationV115, recordWarOperationOutcomeV116,
  type WarOperationsStateV115, type WarOperationsUpdateV115 } from "./clanWarOperationsV115";
import { ACTIVE_HUNT_RUNTIME_REVISION, normalizeActiveHuntSave } from "./activeHuntSave";
import { WAR_HERO_SCHEMA_V116,WAR_HERO_TEMPLATE_V116,WAR_HERO_FORGE_REGION_V116,
  normalizeWarHeroHunterV116,readWarHeroRunV116,warHeroCheckpointConfigurationV116,warHeroSnapshotBoundV116,
  type WarHeroRunV116,type WarHeroCheckpointConfigurationV116 } from "./clanWarHeroContractV116";

/** An authored original exercise using the existing volcanic action terrain.
 * This template binding does not claim Cinder-12 is a Korthas territory,
 * does not complete a W3-N/W5 dossier and never awards campaign progression. */
export function warHeroActionMissionV116(targetName:string):MissionDefinition {
  const template=MISSION_BY_ID[WAR_HERO_TEMPLATE_V116];
  return {
    ...template,title:"Raid du relais de forge",subtitle:"Mandat d’action de la session de guerre",
    planetName:"Théâtre d’exercice · "+targetName,prerequisiteMissionId:null,
    briefing:"Projection d’action sur un secteur de forge. Relève les trois traces, récupère les trois balises, neutralise le poste armé et regagne l’extraction. Le terrain et les systèmes du Dernier Rite servent à cette adaptation originale ; ce n’est pas sa bataille de campagne.",
    debrief:{success:"Le relais neutralisé et le retour sont consignés dans la seule session de guerre.",
      failureHint:"Reconnais les accès, récupère les balises et préserve un chemin d’extraction. Une défaite conserve le blessé dans la session.",
      nextLead:null},
    targetName:"Garde renégat du relais · exercice",baseRewards:{honor:0,clanMarks:0},codexUnlockIds:[],
    boss:{...template.boss,name:"Garde renégat du relais",title:"Défense de la forge"},
    objectives:template.objectives.map(objective=>({...objective,honorBonus:0,
      ...(objective.id==="scan-fallen-hunters"?{label:"Lire les trois traces du poste",description:"Relever physiquement les trois marques du terrain."}:{}),
      ...(objective.id==="recover-stolen-beacons"?{label:"Récupérer les trois balises",description:"Neutraliser les trois appareils du relais militaire."}:{}),
      ...(objective.id==="defeat-bad-blood"?{label:"Neutraliser la garde du relais",description:"Survivre à la défense du poste et au duel rapproché."}:{}),
      ...(objective.kind==="extract"?{label:"Empêcher la purge et rejoindre l’extraction",description:"Couper les consoles de purge puis franchir la sortie physique."}:{})})),
    honorRules:template.honorRules.map(rule=>({...rule,bonus:0,violationPenalty:0})),
    trophy:{...template.trophy,name:"Masque du garde renégat · exercice",targetName:"Garde renégat du relais"},
  };
}
const reject=(state:WarOperationsStateV115,message:string):WarOperationsUpdateV115=>({state,accepted:false,message});
function currentRun(state:WarOperationsStateV115,rules:WarRulesV6):WarHeroRunV116|null {
  const active=state.active;
  if(!active||active.mode!=="stealth"||!active.hero)return null;
  const run=readWarHeroRunV116(active.hero,{
    operationId:active.id,targetId:active.targetId,sourceSha:rules.metadata.sha256,teamIds:active.teamIds,
  });
  const team=run&&state.teams.find(item=>item.id===run.teamId);
  return run&&team?.members.length===1&&team.members[0].id===run.participantId&&
    team.members[0].status==="fit"&&state.assignments[run.teamId]===run.operationId?run:null;
}
export function warHeroActionIssueV116(
  state:WarOperationsStateV115,rules:WarRulesV6,targetId:string,teamIds:readonly string[],hunter:unknown,
):string|null {
  if(!normalizeWarHeroHunterV116(hunter))return "Importe un chasseur et son équipement valides dans la partie dédiée.";
  if(rules.territories.find(item=>item.id===targetId)?.region!==WAR_HERO_FORGE_REGION_V116)
    return "Ce premier raid d’action emploie uniquement les six secteurs de forge W3-KR05.";
  if(teamIds.length!==1)return "Le mandat d’action demande un seul combattant réellement identifié.";
  const team=state.teams.find(item=>item.id===teamIds[0]);
  const unit=team&&rules.units.find(item=>item.id===team.unitId);
  if(!team||unit?.fullMembers!==1||team.members.length!==1||team.members[0].status!=="fit")
    return "Affecte une formation d’une seule personne apte ; aucun équipier invisible ne reçoit d’expérience.";
  return null;
}
export function beginWarHeroActionV116(
  state:WarOperationsStateV115,rules:WarRulesV6,targetId:string,teamIds:string[],hunterInput:unknown,now:number,
):WarOperationsUpdateV115 {
  if(!Number.isSafeInteger(now)||now<0||now>8640000000000000)return reject(state,"Date de départ invalide.");
  const issue=warHeroActionIssueV116(state,rules,targetId,teamIds,hunterInput);
  if(issue)return reject(state,issue);
  const hunter=normalizeWarHeroHunterV116(hunterInput)!;
  const started=beginWarOperationV115(state,"stealth",targetId,teamIds,rules,now);
  if(!started.accepted||!started.state.active)return started;
  const active=started.state.active,team=started.state.teams.find(item=>item.id===teamIds[0])!;
  const hero:WarHeroRunV116={
    version:1,schema:WAR_HERO_SCHEMA_V116,operationId:active.id,targetId,sourceSha:rules.metadata.sha256,
    templateMissionId:WAR_HERO_TEMPLATE_V116,teamId:team.id,participantId:team.members[0].id,
    runId:active.id+":hero:"+now,encounterRun:started.state.serial,startedAt:now,sequence:0,elapsed:0,
    suspended:false,hunter,checkpoint:null,
  };
  return {...started,state:{...started.state,active:{...active,hero}},
    message:"Raid d’action réservé. Le chasseur, l’équipement et les résultats restent dans la session de guerre."};
}
interface WarHeroCommandIdentityV116 { operationId:string;runId:string;expectedSequence:number }
export type WarHeroActionCommandV116 =
  | (WarHeroCommandIdentityV116&{type:"checkpoint";payload:HuntPersistencePayload;now:number;suspended:boolean})
  | (WarHeroCommandIdentityV116&{type:"resume"})
  | (WarHeroCommandIdentityV116&{type:"finish";result:MissionResult})
  | (WarHeroCommandIdentityV116&{type:"death"})
  | (WarHeroCommandIdentityV116&{type:"withdraw"});
function validResult(run:WarHeroRunV116,result:MissionResult):boolean {
  const mission=warHeroActionMissionV116("");
  return !!result&&result.missionId===WAR_HERO_TEMPLATE_V116&&result.difficultyId===run.hunter.difficulty&&
    ["success","failed","abandoned"].includes(result.outcome)&&Number.isSafeInteger(result.elapsedSeconds)&&
    result.elapsedSeconds>=Math.floor(run.elapsed)&&result.elapsedSeconds<=1000000&&
    Number.isInteger(result.kills)&&result.kills>=0&&result.kills<=100000&&
    Number.isInteger(result.scans)&&result.scans>=0&&result.scans<=100000&&
    typeof result.completedAt==="string"&&Number.isFinite(Date.parse(result.completedAt))&&
    Date.parse(result.completedAt)>=run.startedAt&&Array.isArray(result.completedObjectiveIds)&&
    result.completedObjectiveIds.length<=mission.objectives.length&&
    new Set(result.completedObjectiveIds).size===result.completedObjectiveIds.length&&
    result.completedObjectiveIds.every(id=>mission.objectives.some(item=>item.id===id))&&
    (result.outcome!=="success"||mission.objectives.filter(item=>item.required)
      .every(item=>result.completedObjectiveIds.includes(item.id)));
}
/** The UI must evaluate this function from its current archive inside the existing V115 fence/lock. */
export function commandWarHeroActionV116(
  state:WarOperationsStateV115,command:WarHeroActionCommandV116,rules:WarRulesV6,
):WarOperationsUpdateV115 {
  const run=currentRun(state,rules),active=state.active;
  if(!run||!active||command.operationId!==run.operationId||command.runId!==run.runId||
    command.expectedSequence!==run.sequence)return reject(state,"Le raid ou son dernier point sauvegardé a changé ; relis la session.");
  if(command.type==="checkpoint"){
    if(!Number.isSafeInteger(command.now)||command.now<run.startedAt||command.now>8640000000000000||!command.payload||
      !Number.isFinite(command.payload.elapsed)||command.payload.elapsed<run.elapsed||
      command.payload.elapsed>1000000||typeof command.suspended!=="boolean")return reject(state,"Point d’action incohérent, état conservé.");
    const checkpoint=normalizeActiveHuntSave<WarHeroCheckpointConfigurationV116>({
      version:1,runtimeRevision:ACTIVE_HUNT_RUNTIME_REVISION,ownerSaveCreatedAt:run.hunter.ownerCreatedAt,
      missionId:WAR_HERO_TEMPLATE_V116,difficultyId:run.hunter.difficulty,encounterRun:run.encounterRun,
      runId:run.runId,sequence:run.sequence+1,startedAt:new Date(run.startedAt).toISOString(),
      savedAt:new Date(command.now).toISOString(),configuration:warHeroCheckpointConfigurationV116(run),
      snapshot:command.payload.snapshot,retryCheckpoint:command.payload.retryCheckpoint,
    },ACTIVE_HUNT_RUNTIME_REVISION);
    if(!checkpoint||!warHeroSnapshotBoundV116(checkpoint.snapshot,run,command.payload.elapsed)||
      (checkpoint.retryCheckpoint!==null&&!warHeroSnapshotBoundV116(checkpoint.retryCheckpoint,run)))return reject(state,"Le point de reprise dépasse le contrat natif ; état conservé.");
    const hero={...run,sequence:run.sequence+1,elapsed:command.payload.elapsed,suspended:command.suspended,checkpoint};
    return {accepted:true,message:command.suspended?"Raid suspendu après confirmation de la sauvegarde.":"Point de reprise du raid enregistré.",
      state:{...state,active:{...active,tick:hero.elapsed>0?Math.max(active.tick,1):active.tick,hero}}};
  }
  if(command.type==="resume"){
    if(!run.suspended||!run.checkpoint)return reject(state,"Aucun raid suspendu à reprendre.");
    return {accepted:true,message:"Reprise du même raid, sans nouveau débit ni combattant recréé.",
      state:{...state,active:{...active,hero:{...run,suspended:false}}}};
  }
  if(command.type==="finish"&&!validResult(run,command.result))return reject(state,"Le résultat ne correspond pas au raid ni à son extraction.");
  const outcome=command.type==="death"?"defeat":command.type==="withdraw"?"retreat":
    command.type==="finish"&&command.result.outcome==="success"?"victory":
      command.type==="finish"&&command.result.outcome==="failed"?"defeat":"retreat";
  const played=run.elapsed>0||(command.type==="finish"&&command.result.elapsedSeconds>0)||command.type==="death";
  let prepared={...state,active:{...active,tick:played?Math.max(1,active.tick):active.tick}};
  // Only the one physical avatar receives the source's hero objective once.
  if(outcome==="victory"){
    prepared={...prepared,teams:prepared.teams.map(team=>team.id!==run.teamId?team:applyWarResultV6(team,{
      operationId:run.operationId,resultId:run.operationId+"-final",mode:"hero",objective:"hero",
      participantIds:[run.participantId],final:true,
    },rules).state)};
  }
  const summary=outcome==="victory"?"Raid d’action terminé : traces, balises, garde et extraction physiques validées.":
    outcome==="defeat"?"Le chasseur a été mis hors de combat dans le raid ; un blessé est conservé dans la session.":
      "Le détachement a interrompu le raid ; aucune neutralisation de relais n’est attribuée.";
  const next=recordWarOperationOutcomeV116(prepared,run.operationId,"stealth",null,run.targetId,[run.teamId],
    outcome,outcome==="defeat"?[run.teamId]:[],rules,summary,[
      "NATIVE-HUNT:"+WAR_HERO_TEMPLATE_V116,"SESSION-ONLY:"+run.hunter.ownerCreatedAt,
      "PHYSICAL-PARTICIPANT:"+run.participantId,
      ...(command.type==="finish"?["OBJECTIVES:"+command.result.completedObjectiveIds.join(","),
        "ELAPSED:"+command.result.elapsedSeconds]:["TERMINAL:"+command.type]),
    ]);
  return {accepted:true,message:summary,state:{...next,reports:next.reports.map(report=>report.id!==run.operationId?report:{
    ...report,sourceIds:[...report.sourceIds,"V116-NATIVE-HERO",WAR_HERO_TEMPLATE_V116],
  })}};
}
