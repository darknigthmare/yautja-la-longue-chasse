import type { SaveGame } from "../types";
import { galacticChronologyV1, galacticChronologyFromRoutesV1,
  HISTORICAL_FILM_FATES_V1 } from "./galacticChronologyV1";
import { inspectCompanionResidence } from "./companionResidence";
import { inspectExpeditionRoster } from "./planetInsertion";
import type { SpaceRoutesStateV159 } from "./spaceRoutesV159";

/**
 * Atomic projection for the SAME successful interstellar arrival transaction.
 * It never decides a film death from the browser clock or a memory simulation,
 * and never erases contact histories or the six personal loyalty receipts.
 *
 * The pre-2004 personalities depart to the film's Bouvetøya rite, not to a
 * game-authored fatality. The later historical destiny is outside the party.
 */
export type HistoricalDeparturePatchV1 = {
  accepted:boolean;
  reason:string;
  patch:Partial<Pick<SaveGame,"companionResidence"|"expeditionRoster">>;
  departedIds:readonly string[];
};

export function historicalDepartureOnArrivalV1(save:SaveGame,nextRoutes:SpaceRoutesStateV159):
  HistoricalDeparturePatchV1 {
  const none=(reason:string,accepted=true):HistoricalDeparturePatchV1=>
    ({accepted,reason,patch:{},departedIds:[]});
  const nextYear=galacticChronologyFromRoutesV1(nextRoutes,save.createdAt).year;
  const firstYear=Math.min(...HISTORICAL_FILM_FATES_V1.map(item=>item.fateYear));
  if(nextYear===null || nextYear<firstYear)
    return none("Le premier départ connu d'un personnage de film n'est pas encore atteint.");
  const residence=inspectCompanionResidence(save.companionResidence,save.createdAt);
  const roster=inspectExpeditionRoster(save.expeditionRoster,save.createdAt);
  if(residence.status==="invalid-save" || residence.status==="future-version" ||
     roster.status==="invalid-save" || roster.status==="future-version")
    return none("Registre des compagnons ou triade incompatible : aucune transition temporelle écrite.",false);
  const members=residence.state?.members??[];
  // A native V4 casualty remains a death in this campaign. The later film
  // calendar cannot send that person away again or erase the terminal receipt.
  const deceased=new Set<string>(roster.state?.members.filter(member=>member.availability==="dead")
    .map(member=>member.id)??[]);
  const toLeave=HISTORICAL_FILM_FATES_V1.filter(person=>
    person.fateYear<=nextYear&&!deceased.has(person.id));
  const historical=new Set<string>(toLeave.map(person=>person.id));
  const affected=members.filter(member=>historical.has(member.id) &&
    (member.relation!=="suspended" || member.installation!==null ||
     member.assignment!==null || member.refit!==null));
  const pendingContacts=residence.state?.contacts.filter(contact=>
    historical.has(contact.id) && contact.stage==="accepted")??[];
  if(!affected.length && !pendingContacts.length &&
     !roster.state?.members.some(member=>historical.has(member.id)))
    return none("Aucun compagnon historique à faire partir.");
  if(affected.some(member=>member.deployment!==null))
    return none("Termine la mission encore engagée avec un Young Blood avant son départ dans le film.",false);
  if(affected.some(member=>member.refit?.stage==="funded"))
    return none("Clôture ou annule les travaux de quartier financés avant le départ du Young Blood.",false);
  if(roster.state?.members.some(member=>historical.has(member.id)&&member.availability!=="ready"))
    return none("Un chasseur historique est porté disparu ou encore en récupération. Résous cette situation avant d'achever le saut temporel.",false);
  const patch:HistoricalDeparturePatchV1["patch"]={};
  if((affected.length || pendingContacts.length) && residence.state){
    if(residence.state.revision>=Number.MAX_SAFE_INTEGER-1)
      return none("Révision de quartier arrivée à sa limite ; aucune perte de compagnon.",false);
    patch.companionResidence={
      ...residence.state,revision:residence.state.revision+1,
      members:residence.state.members.map(member=>historical.has(member.id)
        ? {...member,relation:"suspended" as const,assignment:null,installation:null,refit:null,deployment:null}
        : member),
      contacts:residence.state.contacts.map(contact=>
        historical.has(contact.id) && contact.stage==="accepted"
          ? {...contact,stage:"discovered" as const,encounterRun:null}
          : contact),
    };
  }
  if(roster.state?.members.some(member=>historical.has(member.id)))
    patch.expeditionRoster={...roster.state,
      members:roster.state.members.filter(member=>!historical.has(member.id))};
  return {
    accepted:true,reason:"Les chasseurs historiques dont l'échéance filmique est atteinte quittent le navire pour leur propre mission. Leurs accords et archives sont conservés, leurs alcôves libérées et leurs équipements non transférés.",
    patch,departedIds:[...new Set([
      ...affected.map(member=>member.id),
      ...(roster.state?.members.filter(member=>historical.has(member.id)).map(member=>member.id)??[]),
    ])],
  };
}

/** Existing saves created before the timeline remains readable. Their
 * historical members are gated by the derived year even before the next
 * arrival can release a cabin; a transaction is never triggered on load. */
export function historicalDeparturePendingV1(save:SaveGame):boolean {
  const year=galacticChronologyV1(save).year;
  const roster=inspectExpeditionRoster(save.expeditionRoster,save.createdAt);
  const deceased=new Set<string>(roster.state?.members.filter(member=>member.availability==="dead")
    .map(member=>member.id)??[]);
  return year!==null &&
    !!save.companionResidence?.members.some(member=>
      !deceased.has(member.id) &&
      HISTORICAL_FILM_FATES_V1.some(person=>person.id===member.id&&person.fateYear<=year) &&
      (member.relation!=="suspended"||!!member.installation));
}
