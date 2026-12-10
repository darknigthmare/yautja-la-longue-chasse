import type { SaveGame } from "../types";
import { galacticChronologyV1, GALACTIC_CHRONOLOGY_STAGES_V1,
  HISTORICAL_FILM_FATES_V1 } from "./galacticChronologyV1";
import { inspectCompanionResidence } from "./companionResidence";
import { inspectExpeditionRoster } from "./planetInsertion";
import { companionLoyaltyContractV1, LOYALTY_CHAPTERS_COUNT_V1 } from "./companionLoyaltyContractsV1";
import { historicalFarewellScriptV1 } from "./historicalFarewellsV1";

/** No rank is intrinsically a time jump. Check the real old/new dates; this
 * helper also works for a future rank or mission action whose SAVE projection
 * actually advances the campaign year. */
export const galacticYearAfterArrivalsV1=(completedSequence:number):number|null=>{
  if(!Number.isSafeInteger(completedSequence)||completedSequence<0)return null;
  let current:number=GALACTIC_CHRONOLOGY_STAGES_V1[0].year;
  for(const stage of GALACTIC_CHRONOLOGY_STAGES_V1)
    if(completedSequence>=stage.minArrivalSequence)current=stage.year;
    else break;
  return current;
};

/** Prevent launching a fatal era crossing with an unreadable or future save.
 * Even without an inspectable list of companions, refusing is safer than
 * accepting a journey which would only fail irreversibly at arrival. */
export function temporalHistoricalSaveIntegrityV1(save:Pick<SaveGame,
  "createdAt"|"spaceRoutesV159"|"companionResidence"|"expeditionRoster">,
  targetYear:number|null):string|null {
  const firstFilm=Math.min(...HISTORICAL_FILM_FATES_V1.map(item=>item.fateYear));
  if(targetYear===null||!Number.isSafeInteger(targetYear)||targetYear<firstFilm)return null;
  const residence=inspectCompanionResidence(save.companionResidence,save.createdAt);
  const roster=inspectExpeditionRoster(save.expeditionRoster,save.createdAt);
  if(residence.status==="future-version"||roster.status==="future-version")
    return "Les registres de compagnons utilisent une version plus récente. Ce voyage historique est suspendu jusqu'à lecture compatible, sans effacer la sauvegarde.";
  if(residence.status==="invalid-save"||roster.status==="invalid-save")
    return "Les registres de compagnons ne sont pas lisibles. Répare ou restaure la sauvegarde avant un changement d'époque susceptible de provoquer un départ.";
  return null;
}

export interface TemporalCompanionLossV1 {
  id:string; name:string; film:string; fateYear:number;
  stage:"companion"|"accepted-contact";
  cabinLost:boolean; expeditionLost:boolean; loyaltyArchived:boolean;
  /** Read-only personal quest preview, never a grant of XP or a quest receipt. */
  loyaltyCompleted:number; loyaltyTotal:number; loyaltyPendingDebrief:boolean;
  loyaltyNextMission:string|null;
  farewellCompleted:number; farewellTotal:number;
}
export interface TemporalDepartureWarningV1 {
  owner:string; beforeYear:number; afterYear:number;
  /** The user sees who really leaves; a never-met film character is not loss. */
  companions:TemporalCompanionLossV1[];
  contacts:TemporalCompanionLossV1[];
  films:string[];
  irreversible:true;
}
export interface TemporalConsentV1 {
  version:1; ownerCreatedAt:string; tripId:string;
  beforeYear:number; afterYear:number; affectedIds:string[];
}

/** Only discovered/recruited persons matter; an empty inventory never causes
 * a scary warning merely because a historical film year is crossed. */
export function temporalDepartureWarningV1(save:Pick<SaveGame,
  "createdAt"|"spaceRoutesV159"|"companionResidence"|"expeditionRoster">,
  targetYear:number|null):TemporalDepartureWarningV1|null {
  const before=galacticChronologyV1(save).year;
  if(before===null||targetYear===null||!Number.isSafeInteger(targetYear)||targetYear<before)return null;
  const residence=inspectCompanionResidence(save.companionResidence,save.createdAt);
  const roster=inspectExpeditionRoster(save.expeditionRoster,save.createdAt);
  if(["invalid-save","future-version"].includes(residence.status)||
     ["invalid-save","future-version"].includes(roster.status))return null;
  const affected:TemporalCompanionLossV1[]=[];
  const contacts:TemporalCompanionLossV1[]=[];
  for(const fate of HISTORICAL_FILM_FATES_V1) {
    if(fate.fateYear>targetYear)continue;
    const member=residence.state?.members.find(m=>m.id===fate.id);
    const deployed=roster.state?.members.find(m=>m.id===fate.id);
    // Only the validated native roster can establish this earlier casualty.
    // It is already irreversible; a later arrival must not offer a second loss.
    if(deployed?.availability==="dead")continue;
    const contact=residence.state?.contacts.find(m=>m.id===fate.id);
    const current=member&&(
      member.relation!=="suspended"||member.installation!==null||member.assignment!==null||
      member.refit!==null||member.deployment!==null);
    const alreadyLeft=member?.relation==="suspended"&&!member.assignment&&!member.installation&&!deployed;
    const arc=residence.state?.loyalty?.find(entry=>entry.id===fate.id);
    const farewell=residence.state?.historicalFarewellsV1?.find(entry=>entry.id===fate.id);
    const farewellScript=historicalFarewellScriptV1(fate.id);
    const quest=companionLoyaltyContractV1(fate.id);
    const nextChapter=quest?.chapters[arc?.chapterIndex??0];
    const personal={
      id:fate.id,name:fate.sourceCharacter,film:fate.film,fateYear:fate.fateYear,
      cabinLost:!!member?.installation||!!member?.refit,
      expeditionLost:!!deployed,
      loyaltyArchived:!!arc,
      loyaltyCompleted:arc?.chapterIndex??0,
      loyaltyTotal:quest?LOYALTY_CHAPTERS_COUNT_V1:0,
      loyaltyPendingDebrief:arc?.status==="awaiting-debrief",
      loyaltyNextMission:nextChapter?.missionId??null,
      farewellCompleted:farewell?.choiceIds.length??0,
      farewellTotal:farewellScript?.steps.length??0,
    };
    if((current||deployed)&&!alreadyLeft)affected.push({...personal,stage:"companion"});
    else if(contact?.stage==="accepted")contacts.push({...personal,stage:"accepted-contact"});
  }
  if(!affected.length&&!contacts.length)return null;
  return {owner:save.createdAt,beforeYear:before,afterYear:targetYear,
    companions:affected,contacts,films:[...new Set([...affected,...contacts].map(item=>item.film))],
    irreversible:true};
}

/** Never start a trip that is GUARANTEED to erase a paid construction or
 * a companion currently on a mission at the film threshold. This is checked
 * before offering "confirm" and again by the arrival reducer. */
export function temporalDeparturePreflightBlockV1(save:Pick<SaveGame,
  "createdAt"|"companionResidence"|"expeditionRoster"|"spaceRoutesV159">,
  warning:TemporalDepartureWarningV1):string|null {
  const residence=inspectCompanionResidence(save.companionResidence,save.createdAt);
  const roster=inspectExpeditionRoster(save.expeditionRoster,save.createdAt);
  if(residence.status==="invalid-save"||residence.status==="future-version" ||
     roster.status==="invalid-save"||roster.status==="future-version")
    return "Registre des compagnons ou de triade incompatible : répare la sauvegarde avant un saut d'époque.";
  for(const person of warning.companions) {
    const field=roster.state?.members.find(member=>member.id===person.id);
    if(field?.availability==="missing") return person.name+
      " est encore porté disparu dans les archives de mission. Résous son sort avant de déclencher sa mission historique.";
    if(field?.availability==="recovering") return person.name+
      " se trouve encore en récupération. Termine les soins ou le suivi prévu avant le saut temporel.";
    const member=residence.state?.members.find(m=>m.id===person.id);
    if(member?.deployment) return person.name+
      " est encore engagé dans une chasse. Termine cette mission avant de lancer le voyage historique.";
    if(member?.refit?.stage==="funded") return person.name+
      " dispose d'un quartier en travaux déjà payé. Termine ou annule ces travaux avant le départ.";
  }
  return null;
}

export function temporalConsentForTripV1(warning:TemporalDepartureWarningV1,tripId:string):TemporalConsentV1 {
  return {version:1,ownerCreatedAt:warning.owner,tripId,
    beforeYear:warning.beforeYear,afterYear:warning.afterYear,
    affectedIds:[...warning.companions,...warning.contacts].map(x=>x.id).sort()};
}

/** Prevent a previous "yes" from agreeing to a DIFFERENT crew, later era,
 * owner or trip. This token is an acknowledgement only, not proof of rank.
 */
export function temporalConsentMatchesV1(raw:unknown,warning:TemporalDepartureWarningV1,
  tripId:string):raw is TemporalConsentV1 {
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return false;
  const r=raw as Record<string,unknown>,expected=temporalConsentForTripV1(warning,tripId);
  return Object.keys(r).length===6&&r.version===1&&r.ownerCreatedAt===expected.ownerCreatedAt&&
    r.tripId===tripId&&r.beforeYear===expected.beforeYear&&r.afterYear===expected.afterYear&&
    Array.isArray(r.affectedIds)&&r.affectedIds.length===expected.affectedIds.length&&
    r.affectedIds.every((id,i)=>id===expected.affectedIds[i]);
}

/** Safe UI snapshot: do not keep a stale warning after another save, rank,
 * mission or roster change. No side effects or expensive hashing. */
export function temporalWarningFingerprintV1(save:SaveGame):string {
  return JSON.stringify({
    owner:save.createdAt,spaceRoutesV159:save.spaceRoutesV159??null,
    companionResidence:save.companionResidence??null,expeditionRoster:save.expeditionRoster??null,
    missionProgress:save.missionProgress,
    // Exclude the live play-time counter and UI settings: a reading player
    // must not invalidate their own consent merely by waiting on the dialog.
    chronicle:save.prologue?.chronicle??null,
    rank:save.profile.rankId,earnedRank:save.profile.acquiredRankIdV166,
    honor:save.profile.honor,marks:save.profile.clanMarks,
  });
}
