import type { SaveGame } from "../types";
import { GALACTIC_CHRONOLOGY_STAGES_V1, HISTORICAL_FILM_FATES_V1,
  galacticChronologyV1 } from "./galacticChronologyV1";
import { inspectCompanionResidence } from "./companionResidence";
import { inspectExpeditionRoster } from "./planetInsertion";
import { companionLoyaltyContractV1, LOYALTY_CHAPTERS_COUNT_V1 } from "./companionLoyaltyContractsV1";

/** Pure, read-only planning projection: warn players BEFORE the mission or
 * journey that would end a personal storyline. Does not confer any XP,
 * withdraw any ally or change the source movie's events. */
export interface TemporalCompanionCountdownV1 {
  id:string;
  name:string;
  film:string;
  departureYear:number;
  lastSafeYear:number;
  arrivalsRemaining:number;
  priority:"imminent"|"nearby"|"later"|"past-due";
  relationship:"recruited"|"accepted-contact";
  inFieldRoster:boolean;
  paidBerth:boolean;
  loyaltyChapter:number;
  loyaltyTotal:number;
  loyaltyStatus:"not-started"|"active"|"awaiting-debrief"|"pledged"|"independent";
  nextAction:string;
  originalMemorySuccessorId:string;
}

export function temporalCompanionCountdownV1(save:Pick<SaveGame,
  "createdAt"|"spaceRoutesV159"|"companionResidence"|"expeditionRoster">):
  readonly TemporalCompanionCountdownV1[] {
  const timeline=galacticChronologyV1(save);
  if(timeline.status!=="mainline"||timeline.year===null)return [];
  const resident=inspectCompanionResidence(save.companionResidence,save.createdAt);
  const deployed=inspectExpeditionRoster(save.expeditionRoster,save.createdAt);
  if(resident.status==="invalid-save"||resident.status==="future-version"||
     deployed.status==="invalid-save"||deployed.status==="future-version")return [];
  const state=resident.state;
  const field=new Set(deployed.state?.members.map(member=>member.id)??[]);
  const results:TemporalCompanionCountdownV1[]=[];
  for(const person of HISTORICAL_FILM_FATES_V1){
    const quarters=state?.members.find(member=>member.id===person.id);
    const contact=state?.contacts.find(member=>member.id===person.id);
    const stillActive=quarters && (quarters.relation!=="suspended"||
      !!quarters.installation||!!quarters.assignment||!!quarters.refit||!!quarters.deployment);
    const assigned=field.has(person.id);
    const pendingContact=!stillActive&&!assigned&&contact?.stage==="accepted";
    if(!stillActive&&!assigned&&!pendingContact)continue;
    const stage=GALACTIC_CHRONOLOGY_STAGES_V1.find(item=>item.year>=person.fateYear);
    if(!stage)continue;
    const arrivalsRemaining=Math.max(0,stage.minArrivalSequence-timeline.completedVoyageSequence);
    const arc=state?.loyalty?.find(item=>item.id===person.id);
    const chapter=companionLoyaltyContractV1(person.id)?.chapters[arc?.chapterIndex??0];
    const status=arc?.status??"not-started";
    const priority:TemporalCompanionCountdownV1["priority"]=arrivalsRemaining===0?"past-due":
      arrivalsRemaining===1?"imminent":arrivalsRemaining<=3?"nearby":"later";
    const nextAction=pendingContact
      ? "Achever la reconnaissance et les trois décisions personnelles avant la mission historique"
      : status==="awaiting-debrief"
        ? "Revenir aux archives pour conclure le chapitre déjà accompli"
      : status==="active"||status==="not-started"
        ? chapter ? "Quête personnelle suivante : "+chapter.title+" — "+chapter.missionId
          : "Commencer la chaîne personnelle depuis les archives du clan"
      : status==="pledged"?"Serment conclu : préparer les adieux à bord"
      : "Alliance indépendante : respecter son départ et conserver son dossier";
    results.push({
      id:person.id,name:person.sourceCharacter,film:person.film,
      departureYear:person.fateYear,lastSafeYear:person.fateYear-1,
      arrivalsRemaining,priority,relationship:pendingContact?"accepted-contact":"recruited",
      inFieldRoster:assigned,paidBerth:!!quarters?.installation||quarters?.refit?.stage==="funded",
      loyaltyChapter:arc?.chapterIndex??0,
      loyaltyTotal:companionLoyaltyContractV1(person.id)?LOYALTY_CHAPTERS_COUNT_V1:0,
      loyaltyStatus:status,nextAction,originalMemorySuccessorId:person.successorId,
    });
  }
  return results.sort((a,b)=>a.arrivalsRemaining-b.arrivalsRemaining||
    a.departureYear-b.departureYear||a.name.localeCompare(b.name));
}

export function urgentTemporalCompanionsV1(save:Parameters<typeof temporalCompanionCountdownV1>[0]){
  return temporalCompanionCountdownV1(save).filter(entry=>
    entry.priority==="imminent"||entry.priority==="nearby"||entry.priority==="past-due");
}
