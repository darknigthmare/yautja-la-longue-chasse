import { companionResidencePresence, type CompanionCampaign } from "./companionResidence";
import { expeditionMember, inspectExpeditionRoster, type ExpeditionMemberId } from "./planetInsertion";
import type { ShipId } from "../shipCatalogue";

/** A presence at the actual personal ship is necessary to offer embarkation.
 * The catalogue, a reserve invitation and a non-ready recruit prove nothing.
 * Campaign chronology/recruitment and the installed berth are checked by the
 * existing companionResidencePresence registry. This grants no new members. */
export function eligibleShipBoardingCrewV6(
  save: CompanionCampaign, shipId: ShipId | null,
): readonly ExpeditionMemberId[] {
  if (!shipId) return [];
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state;
  if (!roster) return [];
  return companionResidencePresence(save, { kind: "personal", shipId })
    .flatMap(presence => {
      const member = expeditionMember(presence.id);
      if (!member || !presence.serviceAvailable || presence.location !== "aboard" ||
          !presence.definition.fieldReady || !roster.members.some(recruited =>
            recruited.id === member.id && recruited.assignedShipId === shipId &&
            recruited.availability === "ready")) return [];
      return [member.id];
    }).slice(0, 5);
}
