import type {SaveGame} from '../types';
import {inspectClanShipOperations} from './clanShipOperations';
import {availableClanResidenceCrew,clanResidenceCrewPostRooms} from './companionResidence';
import {
  RESCUE_CLAN_CREW_R1E,RESCUE_CLAN_POSTS_R1E,
  type RescueCrewProofR1E,
} from './spaceRescueHomingR1E';

/**
 * Read-only availability from the REAL clan service roster. No catalogued
 * NPC is automatically recruited, no extra vessel is created, and no
 * passenger is relocated: only a RADIO acknowledgement is authorized.
 */
export function spaceRescueCrewProofR1E(save:SaveGame):RescueCrewProofR1E|null {
  const inspected=inspectClanShipOperations(save.clanShipOperations,save.createdAt);
  const state=inspected.state;
  if(!state||!state.mandateAccepted||state.spaceEncounter?.status==='active')return null;
  const active=availableClanResidenceCrew(save);
  const posts=clanResidenceCrewPostRooms(save);
  if(!RESCUE_CLAN_CREW_R1E.every((id,i)=>
    state.recruitedNpcIds.includes(id)&&active.includes(id)&&posts[id]===RESCUE_CLAN_POSTS_R1E[i]))return null;
  return {ownerCreatedAt:save.createdAt,rosterRevision:state.revision,
    crewIds:[...RESCUE_CLAN_CREW_R1E],postIds:[...RESCUE_CLAN_POSTS_R1E]};
}
